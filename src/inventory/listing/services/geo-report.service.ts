import { AppLogger } from '@/app.logger';
import { BaseService } from '@/core';
import { Injectable } from '@nestjs/common';
import { Listing, ListingDocument } from '../listing.schema';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { getPaginationPipeline } from '@/core/utils';
import { FilterGeoReportDto } from '../../dto/find-listings.dto';
import * as csv from '@fast-csv/format';
import { PassThrough } from 'stream';
import { LicenseStatus } from '@/license/license.schema';
import { SUBSCRIPTION_TYPE } from '@/payment/payment.constants';

/**
 * Service class for generating geographical reports on listings.
 * Extends the BaseService to provide specialized functionality
 * for analyzing and reporting on property locations, market
 * distributions, and geographical trends. Supports geospatial
 * queries and location-based analytics for business insights.
 */
@Injectable()
export class GeoReportService extends BaseService<Listing> {
	readonly logger = new AppLogger(GeoReportService.name);

	constructor(
		@InjectModel(Listing.name)
		model: Model<ListingDocument>,
	) {
		super(model, Listing);
	}

	private buildReportPipeline(filter: FilterGeoReportDto): mongoose.PipelineStage[] {
		const pipeline: mongoose.PipelineStage[] = [{ $match: { deleted: false } }];

		if (filter.where?.city) {
			pipeline.push({ $match: { 'content.location.address.city': filter.where.city } });
		}

		if (filter.where?.province) {
			pipeline.push({ $match: { 'content.location.address.province': filter.where.province } });
		}

		if (filter.where?.country) {
			pipeline.push({ $match: { 'content.location.address.country': filter.where.country } });
		}

		pipeline.push(
			...[
				{
					$lookup: {
						from: 'licenses',
						localField: '_id',
						foreignField: 'listing',
						as: 'license',
						pipeline: [
							{
								$match: {
									status: LicenseStatus.ACTIVE,
								},
							},
							{
								$limit: 1,
							},
							{
								$project: {
									currentSubscriptionType: 1,
									subscriptionCancelled: 1,
								},
							},
						],
					},
				},
				{
					$unwind: {
						path: '$license',
						preserveNullAndEmptyArrays: true,
					},
				},
				{
					$addFields: {
						status: {
							$cond: {
								if: { $and: ['$status.open', '$status.published', '$status.bookable'] },
								then: 1,
								else: 0,
							},
						},
					},
				},
				{
					$group: {
						_id: {
							city: '$content.location.address.city',
							province: '$content.location.address.province',
							country: '$content.location.address.country',
						},
						total: { $sum: 1 },
						active: { $sum: '$status' },
						hostIds: {
							$addToSet: {
								$cond: {
									if: '$status',
									then: '$host',
									else: '$$REMOVE',
								},
							},
						},
						freeTrials: {
							$sum: {
								$cond: {
									if: {
										$and: [
											'$status',
											{
												$eq: [{ $type: '$license.currentSubscriptionType' }, 'missing'],
											},
										],
									},
									then: 1,
									else: 0,
								},
							},
						},
						// autoRenew: {
						// 	$sum: {
						// 		$cond: {
						// 			if: { $eq: ['$license.subscriptionCancelled', false] },
						// 			then: 1,
						// 			else: 0,
						// 		},
						// 	},
						// },
						...Object.fromEntries(
							Object.values(SUBSCRIPTION_TYPE).map((type) => [
								type,
								{
									$sum: {
										$cond: {
											if: { $eq: ['$license.currentSubscriptionType', type] },
											then: 1,
											else: 0,
										},
									},
								},
							]),
						),
					},
				},
				{
					$addFields: {
						hosts: { $size: '$hostIds' },
					},
				},
				{
					$unset: ['hostIds'],
				},
			],
		);

		return pipeline;
	}

	private addFacets(pipeline: mongoose.PipelineStage[], filter: FilterGeoReportDto) {
		pipeline.push({
			$facet: {
				// Count total documents
				count: [{ $count: 'count' }],
				// Get paginated results
				results: getPaginationPipeline({ ...filter, sort: { field: 'active', order: -1 } }) as any[],

				// City facets
				cityFacets: [{ $group: { _id: '$_id.city', count: { $sum: '$active' } } }, { $sort: { count: -1 } }],

				// Province facets
				provinceFacets: [
					{ $group: { _id: '$_id.province', count: { $sum: '$active' } } },
					{ $sort: { count: -1 } },
				],

				// Country facets
				countryFacets: [
					{ $group: { _id: '$_id.country', count: { $sum: '$active' } } },
					{ $sort: { count: -1 } },
				],
			},
		});
	}

	/**
	 * Generates a geographical report based on the provided filter criteria.
	 * @param filter - The filter criteria for generating the report.
	 * @returns A promise that resolves to the generated geographical report.
	 */
	async report(filter: FilterGeoReportDto) {
		const pipeline: mongoose.PipelineStage[] = this.buildReportPipeline(filter);

		// Create a single pipeline with $facet to optimize database calls
		this.addFacets(pipeline, filter);

		this.logger.log({ pipeline }, 'pipeline');

		// Execute single aggregation query
		const [result] = await this.aggregate(pipeline);

		return {
			total: result.count[0]?.count || 0,
			results: result.results,
			facets: {
				city: result.cityFacets,
				province: result.provinceFacets,
				country: result.countryFacets,
			},
		};
	}

	/**
	 * Downloads a geographical report as a CSV file based on filter criteria.
	 * @param filter - The filter criteria for the report.
	 * @returns A promise that resolves when the CSV is generated.
	 */
	async downloadGeoReportCsv(filter: FilterGeoReportDto): Promise<PassThrough> {
		// Create a base filter without pagination for counting
		const baseFilter = { ...filter };
		delete baseFilter.limit;
		delete baseFilter.skip;

		// Get total count of listings matching the filter
		const pipeline: mongoose.PipelineStage[] = this.buildReportPipeline(baseFilter);
		const [countResult] = await this.aggregate([...pipeline, { $count: 'total' }]);
		const total = countResult?.total || 0;

		this.logger.log(`Total listings to export: ${total}`);

		// Create CSV formatter stream
		const csvStream = csv.format({
			headers: [
				'City',
				'State',
				'Country',
				'Active Owner',
				'Active Properties',
				'Free Trials',
				...Object.values(SUBSCRIPTION_TYPE).map((type) => `Subscription [${type}] Properties`),
				// 'Auto-Renew',
				'Total Properties',
			],
		});

		// Create a PassThrough stream to pipe the CSV data
		const passThrough = new PassThrough();

		// Pipe the CSV formatter to the PassThrough stream
		csvStream.pipe(passThrough);

		// Process in batches of 200
		const batchSize = 500;
		let processed = 0;

		// Function to process batches
		const processBatch = async () => {
			if (processed >= total) {
				// All batches processed, end the stream
				csvStream.end();
				return;
			}

			// Create batch filter with pagination

			try {
				// Get batch of listings

				const results = await this.aggregate([
					...pipeline,
					...getPaginationPipeline({
						...filter,
						limit: batchSize,
						skip: processed,
						sort: { field: 'active', order: -1 },
					}),
				]);

				this.logger.log(`Processing batch: ${processed + 1} to ${processed + results.length} of ${total}`);

				// Process each listing and write to CSV
				for (const result of results) {
					const row = {
						City: result._id.city,
						State: result._id.province,
						Country: result._id.country,
						'Active Owner': result.hosts,
						'Active Properties': result.active,
						'Free Trials': result.freeTrials,
						...Object.fromEntries(
							Object.values(SUBSCRIPTION_TYPE).map((type) => [
								`Subscription [${type}] Properties`,
								result[type],
							]),
						),
						// 'Auto-Renew': result.autoRenew,
						'Total Properties': result.total,
					};
					csvStream.write(row);
				}

				// Update processed count
				processed += results.length;

				// Process next batch
				setImmediate(processBatch);
			} catch (error) {
				this.logger.error(`Error processing batch: ${error.message}`, error.stack);
				csvStream.end();
			}
		};

		// Start processing batches
		processBatch();

		return passThrough;
	}
}
