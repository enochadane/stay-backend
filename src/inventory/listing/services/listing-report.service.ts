import { AppLogger } from '@/app.logger';
import { BaseService } from '@/core';
import { Injectable } from '@nestjs/common';
import { Listing, ListingDocument } from '../listing.schema';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { isValidObjectId, Model } from 'mongoose';
import dayjs from '@/core/dayjs';
import { getPaginationPipeline } from '@/core/utils';
import { FilterAdminListingDto } from '../../dto/find-listings.dto';
import { LicenseStatus } from '@/license/license.schema';
import { BookingStatus } from '@/booking/booking.schema';
import * as csv from '@fast-csv/format';
import { PassThrough } from 'stream';
import _ from 'lodash';

@Injectable()
export class ListingReportService extends BaseService<Listing> {
	readonly logger = new AppLogger(ListingReportService.name);

	constructor(
		@InjectModel(Listing.name)
		model: Model<ListingDocument>,
	) {
		super(model, Listing);
	}

	/**
	 * @param filter FilterAdminListingDto
	 * @returns Promise<{total: number, results: Listing[], facets: {city: any[], province: any[], country: any[]}}>
	 */
	async findListings(filter: FilterAdminListingDto) {
		const pipeline: mongoose.PipelineStage[] = this.buildListingPipeline(filter);

		// Create a single pipeline with $facet to optimize database calls
		this.addFacets(pipeline, filter);

		this.logger.log({ pipeline }, 'pipeline');

		// Execute single aggregation query
		const [result] = await this.aggregate(pipeline);

		return {
			total: result.count[0]?.count || 0,
			results: result.results.map((listing) => new Listing(listing)),
			facets: {
				city: result.cityFacets,
				province: result.provinceFacets,
				country: result.countryFacets,
			},
		};
	}

	/**
	 * @param filter FilterAdminListingDto
	 * @param pipeline mongoose.PipelineStage[]
	 * @returns void
	 */
	private addLicenses(filter: FilterAdminListingDto, pipeline: mongoose.PipelineStage[]) {
		const lookupLicense =
			filter.include?.license ||
			filter.where?.excludeLicenses ||
			filter.where?.currentSubscriptionType ||
			filter.where?.currentSubscriptionId;
		if (lookupLicense) {
			pipeline.push(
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
							...(filter.include?.license
								? []
								: [
										{
											$project: {
												_id: 1,
											},
										},
									]),
						],
					},
				},
				{
					$unwind: {
						path: '$license',
						preserveNullAndEmptyArrays: !(filter.where?.excludeLicenses === true),
					},
				},
			);
		}

		if (filter.where?.currentSubscriptionType) {
			pipeline.push({ $match: { 'license.currentSubscriptionType': filter.where.currentSubscriptionType } });
		}

		if (filter.where?.currentSubscriptionId) {
			pipeline.push({ $match: { 'license.currentSubscriptionId': filter.where.currentSubscriptionId } });
		}
	}

	/**
	 * @param pipeline mongoose.PipelineStage[]
	 * @param filter FilterAdminListingDto
	 * @returns void
	 */
	private addFacets(pipeline: mongoose.PipelineStage[], filter: FilterAdminListingDto) {
		pipeline.push({
			$facet: {
				// Count total documents
				count: [{ $count: 'count' }],
				// Get paginated results
				results: getPaginationPipeline(filter) as any[],

				// City facets
				cityFacets: [
					{ $group: { _id: '$content.location.address.city', count: { $sum: 1 } } },
					{ $sort: { count: -1 } },
				],

				// Province facets
				provinceFacets: [
					{ $group: { _id: '$content.location.address.province', count: { $sum: 1 } } },
					{ $sort: { count: -1 } },
				],

				// Country facets
				countryFacets: [
					{ $group: { _id: '$content.location.address.country', count: { $sum: 1 } } },
					{ $sort: { count: -1 } },
				],
			},
		});
	}

	/**
	 * Generate a CSV stream of listings based on the provided filter
	 * @param filter Filter criteria for listings
	 * @returns PassThrough stream containing CSV data
	 */
	async downloadListingsCsv(filter: FilterAdminListingDto): Promise<PassThrough> {
		// Ensure we include license data for the CSV
		if (!filter.include) {
			filter.include = { license: true, host: true };
		} else {
			filter.include.license = true;
			filter.include.host = true;
		}

		// Create a base filter without pagination for counting
		const baseFilter = { ...filter };
		delete baseFilter.limit;
		delete baseFilter.skip;

		// Get total count of listings matching the filter
		const countPipeline: mongoose.PipelineStage[] = this.buildListingPipeline(baseFilter);
		countPipeline.push({ $count: 'total' });
		const [countResult] = await this.aggregate(countPipeline);
		const total = countResult?.total || 0;

		this.logger.log(`Total listings to export: ${total}`);

		// Create CSV formatter stream
		const csvStream = csv.format({
			headers: [
				'Property ID',
				'Owner email',
				'Property URL',
				'Listing Title',
				'Property Status',
				'Integration (Provider)',
				'City',
				'State',
				'Country',
				'Date Created (YYYY-MM-DD)',
				'Auto-renew',
				'Subscription ID',
				'Subscription Plan',
			],
		});

		// Create a PassThrough stream to pipe the CSV data
		const passThrough = new PassThrough();

		// Pipe the CSV formatter to the PassThrough stream
		csvStream.pipe(passThrough);

		// Process in batches of 50
		const batchSize = 50;
		let processed = 0;

		// Function to process batches
		const processBatch = async () => {
			if (processed >= total) {
				// All batches processed, end the stream
				csvStream.end();
				return;
			}

			// Create batch filter with pagination
			const batchFilter = { ...baseFilter, limit: batchSize, skip: processed };

			try {
				// Get batch of listings
				const { results } = await this.findListings(batchFilter);
				this.logger.log(`Processing batch: ${processed + 1} to ${processed + results.length} of ${total}`);

				// Process each listing and write to CSV
				for (const listing of results) {
					const row = {
						'Property ID': listing.listingId || listing._id.toString(),
						'Owner email': listing.host?.email || listing.ownerEmail || '',
						'Property URL': `${process.env.CLIENT_URL}/property/${listing._id.toString()}`,
						'Listing Title': listing.content?.title || '',
						'Property Status': this.getPropertyStatus(listing),
						'Integration (Provider)': listing.provider || '',
						City: listing.content?.location?.address?.city || '',
						State: listing.content?.location?.address?.province || '',
						Country: listing.content?.location?.address?.country || '',
						'Date Created (YYYY-MM-DD)': listing.createdAt
							? dayjs(listing.createdAt).format('YYYY-MM-DD')
							: '',
						'Auto-renew': listing.license?.subscriptionCancelled === false ? 'Yes' : 'No',
						'Subscription ID': listing.license?.currentSubscriptionId || '',
						'Subscription Plan': listing.license?.currentSubscriptionType || '',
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

	/**
	 * Build the MongoDB pipeline for listing queries
	 * This is extracted from findListings to avoid code duplication
	 */
	/**
	 * @param filter FilterAdminListingDto
	 * @returns mongoose.PipelineStage[]
	 */
	private buildListingPipeline(filter: FilterAdminListingDto): mongoose.PipelineStage[] {
		const pipeline: mongoose.PipelineStage[] = [{ $match: { deleted: false } }];

		if (filter.where?.id) {
			const id = filter.where?.id;
			if (isValidObjectId(id)) {
				pipeline.push({ $match: { _id: new mongoose.Types.ObjectId(id) } });
			} else {
				pipeline.push({
					$match: {
						$or: [{ listingId: id }, { oldListingId: id }],
					},
				});
			}
		}

		if (filter.where?.provider) {
			pipeline.push({ $match: { provider: filter.where.provider } });
		}

		if (filter.where?.host) {
			pipeline.push({ $match: { host: new mongoose.Types.ObjectId(filter.where.host) } });
		}

		if (_.isBoolean(filter.where?.published)) {
			pipeline.push({
				$match: {
					'status.open': filter.where.published,
					'status.published': filter.where.published,
					'status.bookable': filter.where.published,
				},
			});
		}

		if (filter.where?.city) {
			pipeline.push({ $match: { 'content.location.address.city': filter.where.city } });
		}

		if (filter.where?.province) {
			pipeline.push({ $match: { 'content.location.address.province': filter.where.province } });
		}

		if (filter.where?.country) {
			pipeline.push({ $match: { 'content.location.address.country': filter.where.country } });
		}

		if (filter.where?.createdAt?.start) {
			pipeline.push({
				$match: { createdAt: { $gte: dayjs(filter.where.createdAt.start).startOf('day').toDate() } },
			});
		}

		if (filter.where?.createdAt?.end) {
			pipeline.push({
				$match: { createdAt: { $lte: dayjs(filter.where.createdAt.end).endOf('day').toDate() } },
			});
		}

		this.addLicenses(filter, pipeline);

		if (filter.include?.futureBookingsCount) {
			pipeline.push(
				{
					$lookup: {
						from: 'bookings',
						localField: '_id',
						foreignField: 'listing',
						as: 'futureBookingsCount',
						pipeline: [
							{
								$match: {
									status: BookingStatus.PAID,
									checkIn: { $gte: new Date().toISOString().split('T')[0] },
								},
							},
							{
								$group: {
									_id: '$listing',
									count: { $sum: 1 },
								},
							},
						],
					},
				},
				{ $unwind: { path: '$futureBookingsCount', preserveNullAndEmptyArrays: true } },
			);
		}

		if (filter.include?.host) {
			pipeline.push(
				{
					$lookup: {
						from: 'users',
						localField: 'host',
						foreignField: '_id',
						as: 'host',
						pipeline: [
							{
								$project: {
									_id: 1,
									firstName: 1,
									lastName: 1,
									email: 1,
									phone: 1,
									profilePicture: 1,
								},
							},
						],
					},
				},
				{ $unwind: { path: '$host', preserveNullAndEmptyArrays: true } },
			);
			if (filter.where?.hostEmail) {
				pipeline.push({ $match: { 'host.email': filter.where.hostEmail } });
			}
		}

		pipeline.push({
			$project: {
				_id: 1,
				listingId: 1,
				oldListingId: 1,
				provider: 1,
				host: 1,
				createdAt: 1,
				license: 1,
				futureBookingsCount: 1,
				status: 1,
				fromPrice: 1,
				content: {
					title: 1,
					location: 1,
					photos: {
						$slice: ['$content.photos', 3],
					},
				},
				images: {
					$slice: ['$images', 3],
				},
			},
		});

		return pipeline;
	}

	/**
	 * Helper method to get a human-readable property status
	 */
	/**
	 * @param listing Listing
	 * @returns string
	 */
	private getPropertyStatus(listing: Listing): string {
		if (!listing.status) return 'Unknown';

		if (listing.status.published && listing.status.open && listing.status.bookable) {
			return 'Published';
		} else if (!listing.status.published && listing.status.open) {
			return 'Unpublished';
		} else if (!listing.status.open) {
			return 'Unpublished';
		} else {
			return 'Unpublished';
		}
	}
}
