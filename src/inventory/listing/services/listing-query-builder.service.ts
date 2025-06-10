import { Injectable } from '@nestjs/common';
import { AppLogger } from '@/app.logger';
import mongoose, { isValidObjectId } from 'mongoose';
import { FilterAdminListingDto } from '../../dto/find-listings.dto';
import dayjs from '@/core/dayjs';
import { LicenseStatus } from '@/license/license.schema';
import { BookingStatus } from '@/booking/booking.schema';
import { getPaginationPipeline } from '@/core/utils';
import _ from 'lodash';

/**
 * Service responsible for building optimized MongoDB queries for listing reports
 * Uses MongoDB aggregation pipeline for efficient querying and projections
 */
@Injectable()
export class ListingQueryBuilderService {
	private readonly logger = new AppLogger(ListingQueryBuilderService.name);

	/**
	 * Builds a complete pipeline for finding listings with pagination and all needed relationships
	 * @param filter The filter criteria to apply
	 * @returns A MongoDB aggregation pipeline
	 */
	buildListingsPipeline(filter: FilterAdminListingDto): mongoose.PipelineStage[] {
		// Get the base match stages to filter the listings collection
		const matchStages = this.buildBaseMatchStages(filter);

		// Get the lookup stages that are needed for filtering based on related collections
		const lookupForFilterStages = this.buildFilterDependentLookupStages(filter);

		// Combine match and lookup stages to create the initial pipeline
		const initialPipeline: mongoose.PipelineStage[] = [...matchStages, ...lookupForFilterStages];

		// Apply text search if a search query exists
		if (filter.where?.searchQuery) {
			initialPipeline.push(...this.buildFuzzySearchStages(filter.where.searchQuery));
		}

		// Build pagination, lookup, and projection pipeline
		const finalPipeline = this.buildPaginationAndDetailStages(filter, initialPipeline);

		return finalPipeline;
	}

	/**
	 * Builds the stages that form the base match criteria for listing documents
	 * @param filter The filter criteria to apply
	 * @returns MongoDB pipeline stages for base matching
	 */
	private buildBaseMatchStages(filter: FilterAdminListingDto): mongoose.PipelineStage[] {
		const stages: mongoose.PipelineStage[] = [
			// Only include non-deleted listings
			{ $match: { deleted: false } },
		];

		// Add ID filtering
		if (filter.where?.id) {
			const id = filter.where.id;
			if (isValidObjectId(id)) {
				stages.push({ $match: { _id: new mongoose.Types.ObjectId(id) } });
			} else {
				stages.push({
					$match: {
						$or: [{ listingId: id }, { oldListingId: id }],
					},
				});
			}
		}

		// Filter by provider
		if (filter.where?.provider) {
			stages.push({ $match: { provider: filter.where.provider } });
		}

		// Filter by host ID
		if (filter.where?.host && isValidObjectId(filter.where.host)) {
			stages.push({ $match: { host: new mongoose.Types.ObjectId(filter.where.host) } });
		}

		// Filter by published status
		if (_.isBoolean(filter.where?.published)) {
			stages.push({
				$match: {
					'status.open': filter.where.published,
					'status.published': filter.where.published,
					'status.bookable': filter.where.published,
				},
			});
		}

		// Filter by location: city, province, country
		if (filter.where?.city) {
			stages.push({ $match: { 'content.location.address.city': filter.where.city } });
		}

		if (filter.where?.province) {
			stages.push({ $match: { 'content.location.address.province': filter.where.province } });
		}

		if (filter.where?.country) {
			stages.push({ $match: { 'content.location.address.country': filter.where.country } });
		}

		// Filter by date range
		if (filter.where?.createdAt?.start) {
			stages.push({
				$match: {
					createdAt: {
						$gte: dayjs(filter.where.createdAt.start).startOf('day').toDate(),
					},
				},
			});
		}

		if (filter.where?.createdAt?.end) {
			stages.push({
				$match: {
					createdAt: {
						$lte: dayjs(filter.where.createdAt.end).endOf('day').toDate(),
					},
				},
			});
		}

		return stages;
	}

	/**
	 * Builds stages that perform lookups needed for filtering on related collections
	 * @param filter The filter criteria to apply
	 * @returns MongoDB pipeline stages for related document filtering
	 */
	private buildFilterDependentLookupStages(filter: FilterAdminListingDto): mongoose.PipelineStage[] {
		const stages: mongoose.PipelineStage[] = [];

		// Handle license-based filters
		if (
			filter.where?.excludeLicenses ||
			filter.where?.currentSubscriptionType ||
			filter.where?.currentSubscriptionId
		) {
			stages.push({
				$lookup: {
					from: 'licenses',
					localField: '_id',
					foreignField: 'listing',
					as: 'filteredLicense',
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
						{ $limit: 1 },
						{ $project: { _id: 1 } },
					],
				},
			});

			// Apply the filter based on license existence
			if (filter.where?.excludeLicenses === true) {
				stages.push({
					$match: {
						filteredLicense: { $size: 0 },
					},
				});
			} else if (filter.where?.currentSubscriptionType || filter.where?.currentSubscriptionId) {
				stages.push({
					$match: {
						filteredLicense: { $size: 1 },
					},
				});
			}
		}

		// Handle host email filter
		if (filter.where?.hostEmail) {
			const hostEmailFilter = filter.where.hostEmail.trim();

			stages.push(
				{
					$lookup: {
						from: 'users',
						localField: 'host',
						foreignField: '_id',
						as: 'filteredHost',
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
						filteredHost: { $size: 1 },
					},
				},
			);
		}

		return stages;
	}

	/**
	 * Builds stages for fuzzy text searching with MongoDB's full-text search capability
	 * @param searchQuery The search query string
	 * @returns MongoDB pipeline stages for text search
	 */
	private buildFuzzySearchStages(searchQuery: string): mongoose.PipelineStage[] {
		const stages: mongoose.PipelineStage[] = [];

		if (!searchQuery || !searchQuery.trim()) {
			return stages;
		}

		const trimmedQuery = searchQuery.trim();

		// Build fuzzy search patterns
		const fuzzyPattern = trimmedQuery
			.split('')
			.map((char) => char.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) // Escape regex special chars
			.join('.*');

		// Add fuzzy search match stage
		stages.push({
			$match: {
				$or: [
					// Text index search (requires text index to be created on relevant fields)
					{ $text: { $search: trimmedQuery, $caseSensitive: false } },

					// Fuzzy match on title - allowing characters to be separated by anything
					{ 'content.title': { $regex: fuzzyPattern, $options: 'i' } },

					// Direct matches on key identifiers
					{ listingId: { $regex: trimmedQuery, $options: 'i' } },
					{ oldListingId: { $regex: trimmedQuery, $options: 'i' } },
					{ 'content.location.address.postalCode': { $regex: trimmedQuery, $options: 'i' } },
				],
			},
		});

		// Add textScore field for sorting by relevance
		stages.push({
			$addFields: {
				searchScore: {
					$cond: [{ $meta: 'textScore' }, { $meta: 'textScore' }, 0],
				},
			},
		});

		return stages;
	}

	/**
	 * Builds stages for pagination, detailed lookups, and final projection
	 * @param filter The filter criteria to apply
	 * @param initialPipeline The initial pipeline to extend
	 * @returns Complete MongoDB pipeline with pagination and details
	 */
	private buildPaginationAndDetailStages(
		filter: FilterAdminListingDto,
		initialPipeline: mongoose.PipelineStage[],
	): mongoose.PipelineStage[] {
		const pipeline = [...initialPipeline];

		// Get pagination stages from utility
		const paginationStages: any[] = getPaginationPipeline(filter);

		// Extract sort stage if present
		const sortStage = paginationStages.find(
			(stage): stage is mongoose.PipelineStage.Sort => stage && typeof stage === 'object' && '$sort' in stage,
		) as mongoose.PipelineStage.Sort | undefined;

		// Build final sort stage
		let finalSortStage = sortStage;
		if (filter.where?.searchQuery && !sortStage) {
			// If searching and no specific sort requested, sort by search relevance
			finalSortStage = { $sort: { searchScore: -1, createdAt: -1 } };
		} else if (!sortStage) {
			// Default sort by creation date
			finalSortStage = { $sort: { createdAt: -1 } };
		}

		// Apply the sort stage
		if (finalSortStage) {
			pipeline.push(finalSortStage);
		}

		// Apply skip and limit for pagination
		const skipStage: mongoose.PipelineStage.Skip = {
			$skip: filter.skip || 0,
		};

		const limitStage: mongoose.PipelineStage.Limit = {
			$limit: filter.limit || 10,
		};

		pipeline.push(skipStage, limitStage);

		// Add lookup stages for detailed data based on include options
		pipeline.push(...this.buildDetailedLookupStages(filter));

		// Add final projection stage
		pipeline.push(this.buildFinalProjection(filter));

		return pipeline;
	}

	/**
	 * Builds lookup stages for related collections based on include options
	 * @param filter The filter criteria with include options
	 * @returns MongoDB pipeline stages for detailed lookups
	 */
	private buildDetailedLookupStages(filter: FilterAdminListingDto): mongoose.PipelineStage[] {
		const stages: mongoose.PipelineStage[] = [];

		// Add license lookup if requested
		if (filter.include?.license) {
			stages.push(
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
							{ $limit: 1 },
						],
					},
				},
				{
					$unwind: {
						path: '$license',
						preserveNullAndEmptyArrays: true,
					},
				},
			);
		}

		// Add future bookings count lookup if requested
		if (filter.include?.futureBookingsCount) {
			stages.push(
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
				{
					$unwind: {
						path: '$futureBookingsCount',
						preserveNullAndEmptyArrays: true,
					},
				},
			);
		}

		// Add host lookup if requested
		if (filter.include?.host) {
			stages.push(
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
				{
					$unwind: {
						path: '$host',
						preserveNullAndEmptyArrays: true,
					},
				},
			);
		}

		return stages;
	}

	/**
	 * Builds the final projection stage to shape the output documents
	 * @param filter The filter criteria with include options
	 * @returns MongoDB projection stage
	 */
	private buildFinalProjection(filter: FilterAdminListingDto): mongoose.PipelineStage {
		return {
			$project: {
				_id: 1,
				listingId: 1,
				oldListingId: 1,
				provider: 1,
				host: 1,
				createdAt: 1,
				license: filter.include?.license ? 1 : 0,
				futureBookingsCount: {
					$ifNull: ['$futureBookingsCount.count', 0],
				},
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
				ownerEmail: 1,
				// Include search score if it exists
				searchScore: {
					$ifNull: ['$searchScore', 0],
				},
			},
		};
	}
}
