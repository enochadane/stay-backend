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
	 * Calculate location facets for listings based on the filter.
	 * @param filter FilterAdminListingDto
	 * @returns Promise<{city: any[], province: any[], country: any[]}>
	 */
	private async getListingLocationFacets(
		filter: FilterAdminListingDto,
	): Promise<{ city: any[]; province: any[]; country: any[] }> {
		const facetPipeline: mongoose.PipelineStage[] = [
			...(this.buildBaseMatchPipeline(filter) as mongoose.PipelineStage[]),
			...(this.buildFilterDependentLookupStages(filter) as mongoose.PipelineStage[]),
			{
				$facet: {
					cityFacets: [
						{ $group: { _id: '$content.location.address.city', count: { $sum: 1 } } },
						{ $sort: { count: -1 } },
					],
					provinceFacets: [
						{ $group: { _id: '$content.location.address.province', count: { $sum: 1 } } },
						{ $sort: { count: -1 } },
					],
					countryFacets: [
						{ $group: { _id: '$content.location.address.country', count: { $sum: 1 } } },
						{ $sort: { count: -1 } },
					],
				} as mongoose.PipelineStage.Facet['$facet'],
			},
		];

		this.logger.log({ facetPipeline: JSON.stringify(facetPipeline, null, 2) }, 'facetPipeline');
		const [facetResult] = (await this.aggregate(facetPipeline)) as any;

		return {
			city: facetResult.cityFacets || [],
			province: facetResult.provinceFacets || [],
			country: facetResult.countryFacets || [],
		};
	}

	/**
	 * Enhanced version of findListings with improved performance and fuzzy search
	 * @param filter FilterAdminListingDto
	 * @returns Promise<{total: number, results: Listing[], facets: {city: any[], province: any[], country: any[]}}>
	 */
	async optimizedFindListings(filter: FilterAdminListingDto) {
		// Step 1: Get paginated IDs and total count
		const matchPipeline: mongoose.PipelineStage[] = [
			...(this.buildBaseMatchPipeline(filter) as mongoose.PipelineStage[]),
			...(this.buildFilterDependentLookupStages(filter) as mongoose.PipelineStage[]),
		];

		// Apply text search if a search query exists
		if (filter.where?.searchQuery) {
			const searchQuery = filter.where.searchQuery.trim();

			// Use the $text operator for high-performance full-text search
			// This uses the text index we created on multiple fields
			matchPipeline.push({
				$match: {
					$or: [
						// Text search for indexed fields
						{ $text: { $search: searchQuery, $caseSensitive: false } },

						// Fuzzy match for listing title (with each character optionally followed by any characters)
						{ 'content.title': { $regex: searchQuery.split('').join('.*'), $options: 'i' } },

						// Direct regex matches on key fields
						{ listingId: { $regex: searchQuery, $options: 'i' } },
						{ oldListingId: { $regex: searchQuery, $options: 'i' } },
						{ 'content.location.address.postalCode': { $regex: searchQuery, $options: 'i' } },
					],
				},
			});

			// Add a sort by text score when using text search
			matchPipeline.push({
				$addFields: {
					textScore: { $meta: 'textScore' },
				},
			});
		}

		// Handle host email search - uses a lookup to find hosts by email
		if (filter.where?.hostEmail) {
			const hostEmailFilter = filter.where.hostEmail.trim();

			// Add lookup for host email
			matchPipeline.push(
				{
					$lookup: {
						from: 'users',
						localField: 'host',
						foreignField: '_id',
						as: 'hostUser',
						pipeline: [
							{
								$match: {
									email: { $regex: hostEmailFilter, $options: 'i' },
								},
							},
							{ $project: { _id: 1 } },
						],
					},
				},
				{
					$match: {
						hostUser: { $ne: [] },
					},
				},
			);
		}

		const paginationStagesFromUtil: any[] = getPaginationPipeline(filter);
		const sortStage = paginationStagesFromUtil.find(
			(stage): stage is mongoose.PipelineStage.Sort => stage && typeof stage === 'object' && '$sort' in stage,
		) as mongoose.PipelineStage.Sort | undefined;

		// Add a text score sort if using text search and no explicit sort is provided
		let finalSortStage = sortStage;
		if (filter.where?.searchQuery && !sortStage) {
			finalSortStage = { $sort: { textScore: -1, createdAt: -1 } };
		} else if (!sortStage) {
			finalSortStage = { $sort: { createdAt: -1 } };
		}

		const skipStage: mongoose.PipelineStage.Skip = { $skip: filter.skip || 0 };
		const limitStage: mongoose.PipelineStage.Limit = { $limit: filter.limit || 10 };
		const projectIdsStage: mongoose.PipelineStage.Project = { $project: { _id: 1 } };

		const paginatedIdsPipeline: mongoose.PipelineStage[] = [];
		if (finalSortStage) {
			paginatedIdsPipeline.push(finalSortStage);
		}
		paginatedIdsPipeline.push(skipStage, limitStage, projectIdsStage);

		matchPipeline.push({
			$facet: {
				count: [{ $count: 'total' } as mongoose.PipelineStage.Count],
				paginatedIds: paginatedIdsPipeline,
			} as mongoose.PipelineStage.Facet['$facet'],
		});

		this.logger.log({ idAndCountPipeline: JSON.stringify(matchPipeline, null, 2) }, 'idAndCountPipeline');

		// Execute pipeline using hint for index optimization when appropriate
		const [idAndCountResult, locationFacets] = await Promise.all([
			this.aggregate(matchPipeline) as Promise<any[]>,
			this.getListingLocationFacets(filter),
		]);

		const idAndCountData = idAndCountResult[0];

		const total = idAndCountData.count[0]?.total || 0;
		const listingIds = (idAndCountData.paginatedIds as { _id: mongoose.Types.ObjectId }[]).map((doc) => doc._id);

		if (listingIds.length === 0) {
			return {
				total: 0,
				results: [],
				facets: locationFacets,
			};
		}

		// Step 2: Fetch full documents for the paginated IDs
		// Use $in query with sorted _id for better performance
		const detailsPipeline: mongoose.PipelineStage[] = [
			{ $match: { _id: { $in: listingIds } } } as mongoose.PipelineStage.Match,
		];

		// Use the same sort stage
		if (finalSortStage) {
			detailsPipeline.push(finalSortStage);
		}

		// Add lookup for related collection data
		detailsPipeline.push(...(this.buildDetailedLookupAndProjectPipeline(filter) as mongoose.PipelineStage[]));

		this.logger.log({ detailsPipeline: JSON.stringify(detailsPipeline, null, 2) }, 'detailsPipeline');

		// Execute the final query with proper projection
		const detailedResults = await this.aggregate(detailsPipeline);

		return {
			total,
			results: detailedResults.map((listing) => new Listing(listing)),
			facets: locationFacets,
		};
	}

	/**
	 * @param filter FilterAdminListingDto
	 * @returns Promise<{total: number, results: Listing[], facets: {city: any[], province: any[], country: any[]}}>
	 */
	async findListings(filter: FilterAdminListingDto) {
		// Use the optimized implementation
		return this.optimizedFindListings(filter);
	}

	/**
	 * Build the MongoDB pipeline for initial matching on the Listing collection
	 * @param filter FilterAdminListingDto
	 * @returns mongoose.PipelineStage[]
	 */
	private buildBaseMatchPipeline(filter: FilterAdminListingDto): mongoose.PipelineStage[] {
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

		// Match for host ID, if provided directly
		if (filter.where?.host && isValidObjectId(filter.where.host)) {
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

		// Handle bookingType filter
		if (filter.where?.bookingType) {
			if (filter.where.bookingType === 'direct') {
				pipeline.push({ $match: { bookingType: 'Direct' } });
			} else if (filter.where.bookingType === 'byrequest') {
				pipeline.push({ $match: { bookingType: 'ByRequest' } });
			} else if (filter.where.bookingType === 'inquiry') {
				pipeline.push({ $match: { bookingType: 'Inquiry' } });
			}
		}

		// Handle scottStay filter
		if (_.isBoolean(filter.where?.scottStay)) {
			pipeline.push({ $match: { scottStay: filter.where.scottStay } });
		}

		return pipeline;
	}

	/**
	 * Build lookup stages that are necessary for filtering criteria.
	 * These are run before pagination if the filter depends on related collection fields.
	 * @param filter FilterAdminListingDto
	 * @returns mongoose.PipelineStage[]
	 */
	private buildFilterDependentLookupStages(filter: FilterAdminListingDto): mongoose.PipelineStage[] {
		const pipeline: mongoose.PipelineStage[] = [];

		// Handle license-based filters
		if (
			filter.where?.excludeLicenses ||
			filter.where?.currentSubscriptionType ||
			filter.where?.currentSubscriptionId
		) {
			pipeline.push(
				{
					$lookup: {
						from: 'licenses',
						localField: '_id',
						foreignField: 'listing',
						as: 'filteredLicense', // Use a different name to avoid collision if license is also in include
						pipeline: [
							{
								$match: {
									status: LicenseStatus.ACTIVE,
									...(filter.where.currentSubscriptionType && {
										currentSubscriptionType: filter.where.currentSubscriptionType,
									}),
									...(filter.where.currentSubscriptionId && {
										currentSubscriptionId: filter.where.currentSubscriptionId,
									}),
								},
							},
							{ $limit: 1 }, // We only need to know if such a license exists for filtering
							{ $project: { _id: 1 } }, // Only need existence
						],
					},
				},
				{
					$unwind: {
						path: '$filteredLicense',
						preserveNullAndEmptyArrays: !(filter.where?.excludeLicenses === true),
					},
				},
			);
			// If excludeLicenses is true, we want listings *without* an active license.
			// If currentSubscriptionType/Id is set, we want listings *with* such a license.
			// This logic seems inverted with preserveNullAndEmptyArrays. Let's adjust:
			// If excludeLicenses = true, we require filteredLicense to be null.
			// If currentSubscriptionType/Id, we require filteredLicense to be non-null.

			if (filter.where?.excludeLicenses === true) {
				// This $match ensures that only documents where filteredLicense IS null proceed.
				// This means no active license was found.
				pipeline.push({ $match: { filteredLicense: { $exists: false } } });
			} else if (filter.where?.currentSubscriptionType || filter.where?.currentSubscriptionId) {
				// This $match ensures that only documents where filteredLicense IS NOT null proceed.
				// This means an active license matching the criteria was found.
				pipeline.push({ $match: { filteredLicense: { $exists: true } } });
			}
		}

		// Handle host email filter
		if (filter.where?.hostEmail) {
			pipeline.push(
				{
					$lookup: {
						from: 'users',
						localField: 'host', // Assuming 'host' field in Listing is ObjectId of user
						foreignField: '_id',
						as: 'filteredHost',
						pipeline: [
							{ $match: { email: filter.where.hostEmail } },
							{ $project: { _id: 1 } }, // Only need existence for filtering
						],
					},
				},
				{
					$unwind: {
						path: '$filteredHost',
						preserveNullAndEmptyArrays: false, // We need a match, so don't preserve if no host found
					},
				},
				// We already ensured filteredHost exists by preserveNullAndEmptyArrays: false
			);
		}
		return pipeline;
	}

	/**
	 * Build lookup and project stages for fetching detailed information for a list of listing IDs.
	 * @param filter FilterAdminListingDto
	 * @returns mongoose.PipelineStage[]
	 */
	private buildDetailedLookupAndProjectPipeline(filter: FilterAdminListingDto): mongoose.PipelineStage[] {
		const pipeline: mongoose.PipelineStage[] = [];

		// Add license lookup if requested or needed for CSV
		const lookupLicense =
			filter.include?.license ||
			filter.where?.excludeLicenses ||
			filter.where?.currentSubscriptionType ||
			filter.where?.currentSubscriptionId;
		if (lookupLicense) {
			// The original logic from addLicenses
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
								? [] // Include full license if requested
								: [{ $project: { _id: 1 } }]), // Otherwise just ID for potential internal checks
						],
					},
				},
				{
					$unwind: {
						path: '$license',
						preserveNullAndEmptyArrays: true, // Preserve listings even if they have no active license
					},
				},
			);
		}
		// Redundant match conditions based on license.currentSubscriptionType/Id
		// were handled in buildFilterDependentLookupStages if they were filter criteria.
		// If they are not filter criteria but are used for other logic, they might need to be re-evaluated here.
		// For now, assuming they were primarily for filtering.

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
			// The hostEmail match was for filtering, handled in buildFilterDependentLookupStages
		}

		// Final Projection
		pipeline.push({
			$project: {
				_id: 1,
				listingId: 1,
				oldListingId: 1,
				provider: 1,
				host: 1, // This will be the looked-up host object if include.host, or host ID
				createdAt: 1,
				license: 1, // This will be the looked-up license object if include.license
				futureBookingsCount: { $ifNull: ['$futureBookingsCount.count', 0] },
				status: 1,
				bookingType: 1, // Include booking type field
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
				// Ensure fields used by getPropertyStatus are projected if needed
				// 'status.open', 'status.published', 'status.bookable' are part of 'status:1'
				ownerEmail: 1, // For CSV generation, ensure this is available if host is not populated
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

		// Get total count of listings matching the filter - THIS NEEDS TO BE OPTIMIZED
		// const countPipeline: mongoose.PipelineStage[] = this.buildListingPipeline(baseFilter);
		// countPipeline.push({ $count: 'total' });
		// const [countResult] = await this.aggregate(countPipeline);
		// const total = countResult?.total || 0;

		// New way to get total count (more optimized, avoids full lookup for count)
		const countPipelineForCsv: mongoose.PipelineStage[] = [
			...this.buildBaseMatchPipeline(baseFilter),
			...this.buildFilterDependentLookupStages(baseFilter),
			{ $count: 'total' },
		];
		const [countResult] = await this.aggregate(countPipelineForCsv);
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
					const hostEmail =
						listing.host && typeof listing.host === 'object' && 'email' in listing.host
							? listing.host.email
							: listing.ownerEmail || '';
					const row = {
						'Property ID': listing.listingId || listing._id.toString(),
						'Owner email': hostEmail,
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
}
