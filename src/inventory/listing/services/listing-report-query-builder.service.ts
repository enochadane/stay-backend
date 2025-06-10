import { Injectable } from '@nestjs/common';
import { PipelineStage, Types } from 'mongoose';
import { FilterAdminListingDto, WhereAdminListingDto } from '../../dto/find-listings.dto';

// Helper function to escape special characters for regex
function escapeRegExp(string: string) {
	return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); // $& means the whole matched string
}

interface PipelineContext {
	filter: FilterAdminListingDto;
	whereConditions: WhereAdminListingDto;
	postLicenseLookupMatchStage: PipelineStage.Match | null;
}

// Centralized field lists for DRYness
const BASE_SEARCH_FIELDS = [
	{ path: 'content.title' },
	{ path: 'listingId' },
	{ path: 'oldListingId' },
	{ path: 'ownerEmail' },
];
const JOINED_SEARCH_FIELDS = [{ path: 'host.email' }, { path: 'license.currentSubscriptionId' }];

// Centralized common projection fields
const COMMON_LISTING_PROJECTION = {
	_id: 1,
	host: 1,
	listingId: 1,
	oldListingId: 1,
	provider: 1,
	createdAt: 1,
	'status.published': 1,
	'status.bookable': 1,
	'status.open': 1,
	bookingType: 1,
	fromPrice: 1,
	scottStay: 1,
	images: 1,
	'content.title': 1,
	'content.sleepMax': 1,
	'content.bedrooms': 1,
	'content.bathrooms': 1,
	'content.photos': 1,
	'content.location.address.streetAddress': 1,
	'content.location.address.city': 1,
	'content.location.address.province': 1,
	'content.location.address.postalCode': 1,
	'content.location.address.country': 1,
	'content.location.geoCode': 1,
	ownerEmail: 1,
	license: 1,
};

// Centralized default sort
const DEFAULT_SORT = { createdAt: -1 };

function buildOrConditions(fields: { path: string }[], searchQuery: string) {
	const sanitized = escapeRegExp(searchQuery);
	return fields.map((f) => ({ [f.path]: { $regex: sanitized, $options: 'i' } }));
}

function buildObjectIdCondition(searchQuery: string) {
	if (Types.ObjectId.isValid(searchQuery)) {
		return [{ _id: new Types.ObjectId(searchQuery) }];
	}
	return [];
}

// DRY up host lookup
function addHostLookup(pipeline: PipelineStage[], fullProjection = true) {
	pipeline.push({
		$lookup: {
			from: 'users',
			localField: 'host',
			foreignField: '_id',
			as: 'host',
			pipeline: [
				{
					$project: fullProjection
						? {
								_id: 1,
								firstName: 1,
								lastName: 1,
								email: 1,
								phone: 1,
								profilePicture: 1,
							}
						: { _id: 1, email: 1 },
				},
				{ $limit: 1 },
			],
		},
	});
	pipeline.push({
		$unwind: {
			path: '$host',
			preserveNullAndEmptyArrays: true,
		},
	});
}

// DRY up license lookup
function addLicenseLookup(pipeline: PipelineStage[], fullProjection = true) {
	pipeline.push({
		$lookup: {
			from: 'licenses',
			let: { listingId: '$_id' },
			as: 'license',
			pipeline: [
				{
					$match: {
						$expr: {
							$and: [{ $eq: ['$listing', '$$listingId'] }, { $eq: ['$status', 'active'] }],
						},
					},
				},
				{
					$project: fullProjection
						? {
								_id: 1,
								currentSubscriptionType: 1,
								currentSubscriptionId: 1,
								subscriptionCancelled: 1,
								user: 1,
								listing: 1,
								statusHistory: 1,
								paymentFailed: 1,
								status: 1,
								createdAt: 1,
								updatedAt: 1,
							}
						: {
								_id: 1,
								currentSubscriptionType: 1,
								currentSubscriptionId: 1,
								subscriptionCancelled: 1,
							},
				},
				{ $limit: 1 },
			],
		},
	});
	pipeline.push({
		$unwind: {
			path: '$license',
			preserveNullAndEmptyArrays: true,
		},
	});
}

// DRY up location facet stages
function buildLocationFacetStages(fieldPath: string): PipelineStage.FacetPipelineStage[] {
	return [
		{ $match: { [fieldPath]: { $ne: null, $not: { $eq: '' } } } },
		{ $group: { _id: `$${fieldPath}`, count: { $sum: 1 } } },
		{ $sort: { count: -1 } },
		{ $limit: 50 },
	];
}

@Injectable()
export class ListingReportQueryBuilderService {
	constructor() {}

	/**
	 * Builds a match stage for MongoDB query optimization.
	 * Uses $text search when possible for better performance.
	 */
	private buildAllFiltersMatch(
		where?: WhereAdminListingDto,
		searchContext?: 'pre-lookup' | 'post-lookup',
	): Record<string, any> {
		const match: Record<string, any> = {};
		if (!where) return { deleted: false };

		// Always include deleted: false
		match.deleted = false;

		if (typeof where.scottStay === 'boolean') match.scottStay = where.scottStay;
		if (typeof where.published === 'boolean') match['status.published'] = where.published;

		// Handle bookingType filter - 'direct', 'byrequest', or 'inquiry'
		if (where.bookingType) {
			if (where.bookingType === 'direct') {
				match['bookingType'] = 'Direct';
			} else if (where.bookingType === 'byrequest') {
				match['bookingType'] = 'ByRequest';
			} else if (where.bookingType === 'inquiry') {
				match['bookingType'] = 'Inquiry';
			}
		}

		if (where.city) {
			const sanitizedCity = escapeRegExp(where.city);
			match['content.location.address.city'] = { $regex: sanitizedCity, $options: 'i' };
		}
		if (where.province) {
			const sanitizedProvince = escapeRegExp(where.province);
			match['content.location.address.province'] = { $regex: sanitizedProvince, $options: 'i' };
		}
		if (where.country) match['content.location.address.country'] = where.country;
		if (where.postalCode) match['content.location.address.postalCode'] = where.postalCode;
		if (where.host) match['host'] = new Types.ObjectId(where.host);
		if (where.provider) {
			const sanitizedProvider = escapeRegExp(where.provider);
			match['provider'] = { $regex: sanitizedProvider, $options: 'i' };
		}
		if (where.createdAt) {
			const createdAtCondition: Record<string, Date> = {};
			if (where.createdAt.start) createdAtCondition['$gte'] = new Date(where.createdAt.start);
			if (where.createdAt.end) {
				const endDate = new Date(where.createdAt.end);
				endDate.setUTCHours(23, 59, 59, 999);
				createdAtCondition['$lte'] = endDate;
			}
			if (Object.keys(createdAtCondition).length > 0) match['createdAt'] = createdAtCondition;
		}

		// Only add base search fields here
		if (where.searchQuery && searchContext !== 'post-lookup') {
			const orConditions = [
				...buildOrConditions(BASE_SEARCH_FIELDS, where.searchQuery),
				...buildObjectIdCondition(where.searchQuery),
			];
			match['$or'] = orConditions;
		}

		// Only add joined search fields after lookup
		if (where.searchQuery && searchContext === 'post-lookup') {
			const orConditions = buildOrConditions(JOINED_SEARCH_FIELDS, where.searchQuery);
			match['$or'] = orConditions;
		}

		if (where.hostEmail && searchContext === 'post-lookup') {
			const sanitizedHostEmail = escapeRegExp(where.hostEmail);
			match['$or'] = [
				{ 'host.email': where.hostEmail },
				{ 'host.email': where.hostEmail.toLowerCase() },
				{ 'host.email': { $regex: `^${sanitizedHostEmail}$`, $options: 'i' } },
				{ 'host.email': { $regex: sanitizedHostEmail, $options: 'i' } },
			];
		}

		return match;
	}

	private buildSortStage(filter: FilterAdminListingDto): Record<string, any> {
		if (filter.sort && filter.sort.field) {
			return { [filter.sort.field]: filter.sort.order };
		}
		return { ...DEFAULT_SORT };
	}

	/**
	 * Creates the initial pipeline context, extracting any subscription type filters
	 * that need to be applied after license lookup
	 */
	private initializePipelineContext(filter: FilterAdminListingDto): PipelineContext {
		const whereConditions = { ...(filter.where || {}) };
		let postLicenseLookupMatchStage: PipelineStage.Match | null = null;
		const subscriptionTypeValue = whereConditions.currentSubscriptionType || whereConditions.subscriptionPlan;
		if (subscriptionTypeValue) {
			postLicenseLookupMatchStage = {
				$match: { 'license.currentSubscriptionType': subscriptionTypeValue },
			};
			delete whereConditions.currentSubscriptionType;
			delete whereConditions.subscriptionPlan;
		}
		return {
			filter,
			whereConditions,
			postLicenseLookupMatchStage,
		};
	}

	/**
	 * Determines if host lookup is needed and adds the host lookup stages if necessary
	 */
	private addHostLookupIfNeeded(
		pipeline: PipelineStage[],
		context: PipelineContext,
		options: {
			fullProjection?: boolean;
			applyPostLookupFilter?: boolean;
		} = {},
	): void {
		const { whereConditions, filter, postLicenseLookupMatchStage } = context;
		const { fullProjection = true, applyPostLookupFilter = true } = options;

		// Host lookup must happen before we can filter by hostEmail or search host email
		const needsHostLookup =
			filter.include?.host ||
			whereConditions.hostEmail ||
			(whereConditions.searchQuery && whereConditions.searchQuery?.includes('@') && !postLicenseLookupMatchStage);

		if (needsHostLookup) {
			addHostLookup(pipeline, fullProjection);

			if (
				applyPostLookupFilter &&
				(whereConditions.hostEmail ||
					(whereConditions.searchQuery && whereConditions.searchQuery.includes('@')))
			) {
				const postHostLookupMatchStage = this.buildAllFiltersMatch(whereConditions, 'post-lookup');
				if (Object.keys(postHostLookupMatchStage).length > 0) {
					pipeline.push({ $match: postHostLookupMatchStage });
				}
			}
		}
	}

	/**
	 * Adds license lookup stages to the pipeline if needed
	 */
	private addLicenseLookupIfNeeded(pipeline: PipelineStage[], context: PipelineContext): void {
		const { filter, postLicenseLookupMatchStage } = context;

		if (filter.include?.license || postLicenseLookupMatchStage) {
			addLicenseLookup(pipeline, true);

			// Apply subscription type filter after license lookup if needed
			if (postLicenseLookupMatchStage) {
				pipeline.push(postLicenseLookupMatchStage);
			}
		}
	}

	/**
	 * Add common projection fields with score if applicable
	 */
	private addStandardProjection(pipeline: PipelineStage[]): void {
		pipeline.push({ $project: { ...COMMON_LISTING_PROJECTION } });
	}

	public buildResultsPipeline(filter: FilterAdminListingDto): PipelineStage[] {
		const pipeline: PipelineStage[] = [];
		const context = this.initializePipelineContext(filter);
		const matchStage = this.buildAllFiltersMatch(context.whereConditions, 'pre-lookup');
		pipeline.push({ $match: matchStage });
		pipeline.push({ $project: { ...COMMON_LISTING_PROJECTION } });
		const sortStage = this.buildSortStage(filter);
		pipeline.push({ $sort: sortStage });
		pipeline.push({ $skip: filter.skip || 0 });
		pipeline.push({ $limit: filter.limit || 20 });
		const needsHostLookup =
			filter.include?.host ||
			context.whereConditions.hostEmail ||
			(context.whereConditions.searchQuery && context.whereConditions.searchQuery.includes('@'));
		if (needsHostLookup) {
			this.addHostLookupIfNeeded(pipeline, context, { fullProjection: true });
		}
		if (filter.include?.license || context.postLicenseLookupMatchStage) {
			this.addLicenseLookupIfNeeded(pipeline, context);
		}
		this.addStandardProjection(pipeline);
		// Add joined field search after lookups
		if (filter.where?.searchQuery) {
			const joinedMatch = this.buildAllFiltersMatch(context.whereConditions, 'post-lookup');
			if (joinedMatch.$or) {
				pipeline.push({ $match: joinedMatch });
			}
		}
		return pipeline;
	}

	public buildCountPipeline(filter: FilterAdminListingDto): PipelineStage[] {
		const pipeline: PipelineStage[] = [];
		const context = this.initializePipelineContext(filter);
		const matchStage = this.buildAllFiltersMatch(context.whereConditions, 'pre-lookup');
		pipeline.push({ $match: matchStage });
		pipeline.push({ $project: { _id: 1 } });
		if (
			context.whereConditions.hostEmail ||
			(context.whereConditions.searchQuery && context.whereConditions.searchQuery.includes('@'))
		) {
			this.addHostLookupIfNeeded(pipeline, context, { fullProjection: false });
		}
		if (context.postLicenseLookupMatchStage) {
			this.addLicenseLookupIfNeeded(pipeline, context);
		}
		pipeline.push({ $count: 'total' });
		return pipeline;
	}

	public buildLocationFacetPipeline(filter: FilterAdminListingDto): PipelineStage[] {
		const pipeline: PipelineStage[] = [];
		const context = this.initializePipelineContext(filter);
		const matchStage = this.buildAllFiltersMatch(context.whereConditions, 'pre-lookup');
		pipeline.push({ $match: matchStage });
		if (
			context.whereConditions.hostEmail ||
			(context.whereConditions.searchQuery && context.whereConditions.searchQuery.includes('@'))
		) {
			this.addHostLookupIfNeeded(pipeline, context, { fullProjection: false });
		}
		if (context.postLicenseLookupMatchStage) {
			this.addLicenseLookupIfNeeded(pipeline, context);
		}
		pipeline.push({
			$facet: {
				cityFacets: buildLocationFacetStages('content.location.address.city'),
				provinceFacets: buildLocationFacetStages('content.location.address.province'),
				countryFacets: buildLocationFacetStages('content.location.address.country'),
			},
		});
		return pipeline;
	}
}
