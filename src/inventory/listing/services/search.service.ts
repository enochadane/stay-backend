import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import mongoose, { FilterQuery, PipelineStage } from 'mongoose';
import { ListingDocument } from '../listing.schema';
import {
	BoxSearchFilterDto,
	FilterListingDto,
	IdsSearchFilterDto,
	OldListingIdsSearchFilterDto,
	PointSearchFilterDto,
	PointSearchWhereDto,
} from '../../dto/search.dto';
import { ListingService } from './listing.service';
import dayjs from '@/core/dayjs';
import { BusinessError } from '@/common/business-error';
import { _uniq } from '@/core/utils';
import { UserService } from '@/user/user.service';
import { MongoId } from '@/core/types';

/**
 * Service class for handling property listing search operations.
 * Provides advanced search functionality with support for
 * filters, sorting, and pagination. Implements efficient search
 * algorithms and query optimization for property listings,
 * including geospatial queries and availability filtering.
 */
@Injectable()
export class SearchService {
	readonly logger = new AppLogger(SearchService.name);
	constructor(
		private readonly listingService: ListingService,
		private readonly userService: UserService,
	) {}

	/**
	 * @param filter FilterListingDto
	 * @param onlyPublished boolean
	 * @returns FilterQuery<ListingDocument>
	 */
	createDBFilter(filter: FilterListingDto, onlyPublished = true) {
		const where = filter.where || {};
		const dbFilter: FilterQuery<ListingDocument> = onlyPublished
			? {
					'status.open': true,
					'status.published': true,
					'status.bookable': true,
					deleted: false,
					// _id: new mongoose.Types.ObjectId('65b0ea74e48f9dcabe875742'),
				}
			: {};
		if (where.ids?.length) {
			dbFilter['_id'] = { $in: where.ids.map((id) => new mongoose.Types.ObjectId(id)) };
		}
		if (where.providers?.length) {
			dbFilter['provider'] = { $in: where.providers };
		}
		if (where.providerType) {
			dbFilter['providerType'] = where.providerType;
		}
		if (where.city) {
			dbFilter['content.location.address.city'] = where.city;
		}
		if (where.region) {
			dbFilter['content.location.address.region'] = where.region;
		}
		if (where.hostId) {
			dbFilter.hostId = where.hostId;
		}
		if (where.guest) {
			dbFilter.guest = where.guest;
		}
		if (where.user) {
			dbFilter.user = where.user;
		}
		if (where.scottStay) {
			dbFilter.scottStay = true;
		}
		if (where.propertyTypes?.length) {
			dbFilter['content.propertyType'] = { $in: where.propertyTypes };
		}
		if (where.roomTypes?.length) {
			dbFilter['roomType'] = { $in: where.roomTypes };
		}
		if (where.tags?.length) {
			dbFilter['tags'] = { $in: where.tags };
		}
		if (where.minimumBeds) {
			dbFilter['content.bedrooms'] = {
				$gte: where.minimumBeds,
			};
		}
		const guests = where.adults + where.children;
		if (guests) {
			dbFilter['content.sleepMax'] = {
				$gte: guests,
			};
		}
		if (where.children) {
			dbFilter['content.childrenOk'] = true;
		}
		if (where.pets) {
			dbFilter['content.petsAllowed'] = true;
		}

		this.addPriceFilter(dbFilter, filter);
		this.addAvailabilityFilter(dbFilter, filter);
		this.addMinMaxStayFilter(dbFilter, filter);
		this.addCicoFilter(dbFilter, filter);

		return dbFilter;
	}

	/**
	 * @param dbFilter FilterQuery<ListingDocument>
	 * @param filter FilterListingDto
	 * @returns FilterQuery<ListingDocument>
	 */
	addAvailabilityFilter(dbFilter: FilterQuery<ListingDocument>, filter: FilterListingDto) {
		if (!filter.where?.checkIn || !filter.where?.checkOut) {
			return dbFilter;
		}
		const checkIn = filter.where.checkIn;
		const checkOut = filter.where.checkOut;
		dbFilter['$nor'] = dbFilter['$nor'] || [];
		dbFilter['$nor'].push({
			calendar: {
				$elemMatch: {
					blocked: true,
					date: {
						$lt: checkOut,
						$gte: checkIn,
					},
				},
			},
		});

		return dbFilter;
	}

	/**
	 * @param dbFilter FilterQuery<ListingDocument>
	 * @param filter FilterListingDto
	 * @returns FilterQuery<ListingDocument>
	 */
	addCicoFilter(dbFilter: FilterQuery<ListingDocument>, filter: FilterListingDto) {
		if (!filter.where?.checkIn && !filter.where?.checkOut) {
			return dbFilter;
		}

		dbFilter['$nor'] = dbFilter['$nor'] || [];
		if (filter.where?.checkIn) {
			const checkIn = filter.where.checkIn;
			if (dayjs(checkIn).isBefore(dayjs().subtract(1, 'day'))) {
				throw new BusinessError('INVALID_CHECKIN_DATE', 'Check in date must be in the future');
			}
			dbFilter['$nor'].push({
				calendar: {
					$elemMatch: {
						date: checkIn,
						checkInAllowed: false,
					},
				},
			});

			const leadTime = dayjs(checkIn).diff(dayjs(), 'hours');

			if (leadTime < 1) {
				dbFilter['defaultCalendarDate.bookingLeadHours'] = 0;
			} else {
				dbFilter['defaultCalendarDate.bookingLeadHours'] = {
					$lte: leadTime,
				};
			}
		}

		if (!filter.where?.checkOut) {
			const checkOut = filter.where.checkOut;

			dbFilter['$nor'].push({
				calendar: {
					$elemMatch: {
						date: checkOut,
						checkOutAllowed: false,
					},
				},
			});
		}

		return dbFilter;
	}

	/**
	 * @param dbFilter FilterQuery<ListingDocument>
	 * @param filter FilterListingDto
	 * @returns FilterQuery<ListingDocument>
	 */
	addMinMaxStayFilter(dbFilter: FilterQuery<ListingDocument>, filter: FilterListingDto) {
		if (!filter.where?.checkIn || !filter.where?.checkOut) {
			return dbFilter;
		}
		const checkIn = filter.where.checkIn;
		const checkOut = filter.where.checkOut;
		const days =
			Math.ceil(dayjs(checkOut).toDate().getTime() - dayjs(checkIn).toDate().getTime()) / (1000 * 3600 * 24);

		dbFilter['$nor'] = dbFilter['$nor'] || [];
		dbFilter['$nor'].push(
			...[
				{
					'defaultCalendarDate.minStay': {
						$gt: days,
					},
					calendar: {
						$not: {
							$elemMatch: {
								date: checkIn,
								minStay: {
									$lte: days,
								},
							},
						},
					},
				},
				{
					calendar: {
						$elemMatch: {
							date: checkIn,
							minStay: {
								$gt: days,
							},
						},
					},
				},
			],
		);
		dbFilter['$nor'].push(
			...[
				{
					'defaultCalendarDate.maxStay': {
						$lt: days,
					},
					calendar: {
						$not: {
							$elemMatch: {
								date: checkIn,
								maxStay: {
									$gte: days,
								},
							},
						},
					},
				},
				{
					calendar: {
						$elemMatch: {
							date: checkIn,
							maxStay: {
								$lt: days,
							},
						},
					},
				},
			],
		);

		return dbFilter;
	}

	/**
	 * @param dbFilter FilterQuery<ListingDocument>
	 * @param filter FilterListingDto
	 * @returns FilterQuery<ListingDocument>
	 */
	addPriceFilter(dbFilter: FilterQuery<ListingDocument>, filter: FilterListingDto) {
		const minimum = filter.where?.price?.minimum;
		const maximum = filter.where?.price?.maximum;
		if (!minimum && !maximum) {
			return dbFilter;
		}

		dbFilter.$and = dbFilter.$and || [];
		if (minimum) {
			dbFilter.$and.push({
				fromPrice: {
					$gte: minimum,
				},
			});
		}
		if (maximum) {
			dbFilter.$and.push({
				fromPrice: {
					$lte: maximum,
				},
			});
		}

		return dbFilter;
	}

	/**
	 * @param filter FilterListingDto
	 * @returns PipelineStage[]
	 */
	getPaginationPipelineStage(filter: FilterListingDto): PipelineStage[] {
		return [
			{
				$addFields: {
					bucketScore: {
						$switch: {
							branches: [
								{
									case: {
										$and: [
											{
												$ne: ['$provider', 'redawning'],
											},
											{
												$eq: ['$currentSubscriptionType', 'best'],
											},
										],
									},
									then: 10000,
								},
								{
									case: {
										$and: [
											{
												$ne: ['$provider', 'redawning'],
											},
											{
												$eq: ['$currentSubscriptionType', 'better'],
											},
										],
									},
									then: 8000,
								},
								{
									case: {
										$and: [
											{
												$ne: ['$provider', 'redawning'],
											},
											{
												$eq: ['$currentSubscriptionType', 'good'],
											},
										],
									},
									then: 6000,
								},
								{
									case: {
										$and: [
											{
												$ne: ['$provider', 'redawning'],
											},
											{
												$eq: ['$currentSubscriptionType', null],
											},
										],
									},
									then: 4000,
								},
							],
							default: 0, // Default to 0 if none of the conditions match
						},
					},
					reviewScore: {
						$multiply: [
							{
								$log10: {
									$max: ['$reviewsSummary.numReviews', 1],
								},
							},
							{
								$max: ['$reviewsSummary.avgRating', 1],
							},
							10,
						],
					},
					distanceScore: {
						$pow: [
							100,
							{
								$subtract: [1, { $divide: ['$distance', 20000] }],
							},
						],
					},
				},
			},
			{
				$addFields: {
					searchScore: {
						$add: ['$bucketScore', '$reviewScore', '$distanceScore', '$adminScore'],
					},
				},
			},
			...this.getSortPipelineStage(filter),
			{
				$skip: filter.skip || 0,
			},
			{
				$limit: filter.limit || 10,
			},
		];
	}

	/**
	 * @param userId MongoId
	 * @returns PipelineStage[]
	 */
	getIsFavoritePipelineStage(userId?: MongoId) {
		if (!userId) {
			return [];
		}
		return [
			{
				$lookup: {
					from: 'wishlists',
					localField: '_id',
					foreignField: 'listing',
					as: 'favorite',
					pipeline: [
						{
							$match: {
								user: new mongoose.Types.ObjectId(userId),
								listName: 'Favorite',
							},
						},
						{
							$limit: 1,
						},
						{
							$count: 'count',
						},
					],
				},
			},
			{
				$addFields: {
					isFavorite: {
						$eq: [{ $first: '$favorite.count' }, 1],
					},
				},
			},
		];
	}

	/**
	 * @returns PipelineStage[]
	 */
	getProjection() {
		return [
			{
				$project: {
					_id: 1,
					status: 1,
					oldListingId: 1,
					location: 1,
					hostId: 1,
					createdAt: 1,
					roomType: 1,
					provider: 1,
					providerType: 1,
					isFavorite: 1,
					bookingType: 1,
					content: {
						location: {
							address: {
								city: 1,
								country: 1,
								province: 1,
								postalCode: 1,
								streetAddress: 1,
								streetAddress2: 1,
								description: 1,
							},
						},
						sleepMax: 1,
						bathrooms: 1,
						bedrooms: 1,
						photos: {
							$slice: ['$content.photos.url', 3],
						},
						propertyType: 1,
						title: 1,
					},
					currentSubscriptionType: 1,
					distance: 1,
					searchScore: 1,
					bucketScore: 1,
					reviewScore: 1,
					distanceScore: 1,
					adminScore: 1,
					reviewsSummary: 1,
					fromPrice: 1,
					scottStay: 1,
					reviewsCount: 1,
					images: {
						$slice: ['$images', 3],
					},
				},
			},
		];
	}

	/**
	 * @param filter FilterListingDto
	 * @returns PipelineStage[]
	 */
	getSortPipelineStage(filter: FilterListingDto): PipelineStage[] {
		switch (filter?.sort?.field) {
			case 'price':
				return [{ $sort: { fromPrice: filter.sort.order || 1 } }];
			case 'rating':
				return [{ $sort: { 'reviewsSummary.avgRating': filter.sort.order || -1 } }];
			case 'reviewsCount':
				return [{ $sort: { 'reviewsSummary.numReviews': filter.sort.order || -1 } }];
			default:
				return [
					{
						$sort: {
							searchScore: -1,
							_id: -1,
						},
					},
				];
		}
	}

	/**
	 * @param filter PointSearchFilterDto
	 * @param onlyPublished boolean
	 * @param includeHosts boolean
	 * @param userId MongoId
	 * @returns Promise<{paginatedResults: any[], totalCount: number, priceScore: number}>
	 */
	async pointSearch(filter: PointSearchFilterDto, onlyPublished = true, includeHosts = false, userId?: MongoId) {
		const where = filter.where || ({} as PointSearchWhereDto);

		const addPointFilter = Boolean(where.latitude && where.longitude);

		const pointFilterStages = addPointFilter
			? [
					{
						$geoNear: {
							near: {
								type: 'Point',
								coordinates: [where.longitude, where.latitude],
							},
							maxDistance: (filter.where.distanceInKm || 5) * 1000,
							minDistance: 0,
							distanceField: 'distance',
						},
					},
				]
			: [];

		const pipeline: PipelineStage[] = [
			...pointFilterStages,
			{ $match: this.createDBFilter(filter, onlyPublished) },
			...this.getPaginationPipelineStage(filter),
			...this.getIsFavoritePipelineStage(userId),
			...this.getProjection(),
		] as PipelineStage[];

		this.logger.debug({ pipeline }, 'pipeline');

		const countPipeline: PipelineStage[] = [
			...pointFilterStages,
			{ $match: this.createDBFilter(filter, onlyPublished) },
			{ $count: 'count' },
		] as PipelineStage[];

		this.logger.debug({ countPipeline }, 'countPipeline');

		const priceScorePipeline: PipelineStage[] = [
			...pointFilterStages,
			{ $match: this.createDBFilter(filter, onlyPublished) },
			{
				$group: {
					_id: null,
					totalScore: {
						$sum: {
							$switch: {
								branches: [
									{ case: { $ne: ['$bookingType', 'Inquiry'] }, then: 0 },
									{ case: { $lte: ['$fromPrice', 99] }, then: 1 },
									{ case: { $lte: ['$fromPrice', 150] }, then: 2 },
									{ case: { $lte: ['$fromPrice', 200] }, then: 3 },
									{ case: { $lte: ['$fromPrice', 250] }, then: 4 },
									{ case: { $lte: ['$fromPrice', 300] }, then: 5 },
									{ case: { $lte: ['$fromPrice', 350] }, then: 6 },
									{ case: { $lte: ['$fromPrice', 400] }, then: 7 },
									{ case: { $lte: ['$fromPrice', 450] }, then: 8 },
									{ case: { $lte: ['$fromPrice', 500] }, then: 9 },
									{ case: { $lte: ['$fromPrice', 550] }, then: 10 },
									{ case: { $lte: ['$fromPrice', 600] }, then: 11 },
									{ case: { $lte: ['$fromPrice', 650] }, then: 12 },
									{ case: { $lte: ['$fromPrice', 700] }, then: 13 },
									{ case: { $lte: ['$fromPrice', 800] }, then: 14 },
									{ case: { $lte: ['$fromPrice', 900] }, then: 15 },
									{ case: { $lte: ['$fromPrice', 1000] }, then: 16 },
									{ case: { $lte: ['$fromPrice', 1250] }, then: 17 },
									{ case: { $lte: ['$fromPrice', 1500] }, then: 18 },
									{ case: { $lte: ['$fromPrice', 2000] }, then: 19 },
									{ case: { $gt: ['$fromPrice', 2000] }, then: 20 },
								],
								default: 0,
							},
						},
					},
					countInquiry: {
						$sum: {
							$cond: {
								if: { $eq: ['$bookingType', 'Inquiry'] },
								then: 1,
								else: 0,
							},
						},
					},
				},
			},
			{
				$project: {
					priceScore: { $sum: [{ $divide: ['$totalScore', { $max: ['$countInquiry', 1] }] }, 5] }, // Add 5%
				},
			},
		] as PipelineStage[];

		this.logger.debug({ priceScorePipeline }, 'priceScorePipeline');

		const [results, [countRow], [priceScoreRow]] = await Promise.all([
			this.listingService.aggregate(pipeline),
			this.listingService.aggregate(countPipeline),
			this.listingService.aggregate(priceScorePipeline),
		]);

		const count = countRow?.count || 0;
		const priceScore = priceScoreRow?.priceScore || 0;
		for (const listing of results) {
			if (listing.content?.photos?.length > 0) {
				listing.content.photos = listing.content.photos.map((url) => ({
					url,
				}));
			}
			if (listing.images?.length > 0) {
				listing.images = listing.images.map((image) => ({
					url: image.url,
					thumbnailUrl: image.thumbnailUrl,
				}));
			}
			listing.id = listing._id?.toString();
			delete listing._id;
		}

		if (includeHosts) {
			const hostIds = _uniq(results.map((listing) => listing.hostId).filter(Boolean));
			const hosts = await this.userService.find({ oldAccountId: { $in: hostIds } });
			results.forEach((listing) => {
				listing.host = hosts.find((host) => host.oldAccountId === listing.hostId);
			});
		}

		return { paginatedResults: results, totalCount: count, priceScore: Math.round(priceScore * 100) / 100 };
	}

	/**
	 * @param filter BoxSearchFilterDto
	 * @returns Promise<{paginatedResults: any[], totalCount: number}>
	 */
	async boxSearch(filter: BoxSearchFilterDto) {
		if (!filter.forMap && filter.limit > 100) {
			throw new BusinessError('INVALID_FIELD', 'Limit must be less than 100 for non map searches', {
				field: 'limit',
				value: filter.limit,
			});
		}

		if (filter.limit > 300) {
			throw new BusinessError('INVALID_FIELD', 'Limit must be less than 300 for map searches', {
				field: 'limit',
				value: filter.limit,
			});
		}

		const where = filter.where;
		const dbFilter = this.createDBFilter(filter);
		dbFilter.location = {
			$geoWithin: {
				$box: [
					[where.bottomLeftLongitude, where.bottomLeftLatitude],
					[where.topRightLongitude, where.topRightLatitude],
				],
			},
		};
		let pipeline: PipelineStage[];

		if (filter.forMap) {
			pipeline = [
				{ $match: dbFilter },
				{
					$project: {
						oldListingId: 1,
						location: 1,
						provider: 1,
						providerType: 1,
						currentSubscriptionType: 1,
						reviewsSummary: 1,
						distance: 1,
						bucketScore: 1,
						reviewScore: 1,
						distanceScore: 1,
						adminScore: 1,
						searchScore: 1,
						scottStay: 1,
						reviewsCount: 1,
					},
				},
				...this.getPaginationPipelineStage(filter),
			];
		} else {
			pipeline = [{ $match: dbFilter }, ...this.getPaginationPipelineStage(filter), ...this.getProjection()];
		}

		this.logger.debug({ pipeline }, 'pipeline');
		const response = await this.listingService.aggregate(pipeline);
		const paginatedResults = response[0]?.paginatedResults || [];
		const count = response[0]?.count || [];

		for (const listing of paginatedResults) {
			if (listing.content?.photos?.length > 0) {
				listing.content.photos = listing.content.photos.map((url) => ({
					url,
				}));
			}
			listing.id = listing._id?.toString();
			delete listing._id;
		}

		return { paginatedResults, totalCount: count?.[0]?.totalCount || 0 };
	}

	/**
	 * @param filter IdsSearchFilterDto
	 * @returns Promise<any[]>
	 */
	async idsSearch(filter: IdsSearchFilterDto) {
		const listings = await this.listingService.find(
			{
				_id: { $in: filter.ids },
				'status.open': true,
				'status.published': true,
				'status.bookable': true,
			},
			{
				fields: {
					_id: 1,
					'content.title': 1,
					'content.location': 1,
					'content.bedrooms': 1,
					fromPrice: 1,
					'defaultCalendarDate.currency': 1,
					reviewsSummary: 1,
					photosUrls: {
						$slice: ['$content.photos.url', 3],
					},
					images: {
						$slice: ['$images', 3],
					},
					scottStay: 1,
				},
			},
		);

		return listings.map((listing) => {
			listing.content.photos = (listing as any).photosUrls.map((url) => ({
				url,
			}));
			delete (listing as any).photosUrls;
			return listing;
		});
	}

	/**
	 * @param filter OldListingIdsSearchFilterDto
	 * @returns Promise<any[]>
	 */
	async oldListingIdsSearch(filter: OldListingIdsSearchFilterDto) {
		const listings = await this.listingService.find(
			{
				oldListingId: { $in: filter.oldListingIds },
				// 'status.open': true,
			},
			{
				populate: ['_id', 'id', 'oldListingId'],
			},
		);

		return listings;
	}
}
