import { Base, BaseSchema, BaseSchemaFactory } from '@/core/base/base.schema';
import { Ref } from '@/core/decorators/ref.decorator';
import { User } from '@/user/user.schema';
import { Prop } from '@nestjs/mongoose';
import mongoose, { HydratedDocument } from 'mongoose';
import { MongoId } from '@/core/types';
import { Transform } from 'class-transformer';
import { PictureSchema } from '@/picture/picture.schema';
import { Picture } from '@/picture/picture.schema';
import { SUBSCRIPTION_TYPE } from '@/payment/payment.constants';
import { License } from '@/license/license.schema';

export type ListingDocument = HydratedDocument<Listing>;

export const DayMap = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export const CustomRateTypes = [
	'host_defined',
	'mat',
	'monthly_discount',
	'security_deposit',
	'weekly_discount',
	'extra_guest_fee',
	'cleaning_fee',
] as const;

export type ListingStatus = {
	bookable: boolean;
	open: boolean;
	published: boolean;
};

export type CiCoAllowedDays = {
	friday: boolean;
	monday: boolean;
	saturday: boolean;
	sunday: boolean;
	thursday: boolean;
	tuesday: boolean;
	wednesday: boolean;
};

export interface DefaultCalendarDate {
	price?: number;
	weekendPrice?: number;
	weeklyPrice?: number;
	monthlyPrice?: number;
	minStay?: number;
	maxStay?: number;
	checkInAllowed?: boolean;
	checkOutAllowed?: boolean;
	notes?: string[];
	bookingLeadHours?: number;
	currency?: string;
}

export interface CalendarDate extends DefaultCalendarDate {
	date: string;
	blocked: boolean;
	source?: string;
	sourceId?: mongoose.Types.ObjectId;
	sourceEventId?: string;
}

export enum ListingBookingType {
	Inquiry = 'Inquiry',
	ByRequest = 'ByRequest',
	Direct = 'Direct',
}

/**
 * Class representing an amenity in a property listing.
 * Extends the Base class to manage property amenities and features,
 * including their types, access levels, and associated metadata.
 * Supports both public and private amenities with optional pricing
 * information.
 */
@BaseSchema()
export class Amenity extends Base {
	@Prop()
	type: string;

	@Prop()
	slug?: string;

	@Prop()
	name?: string;

	@Prop()
	description?: string;

	@Prop()
	access?: 'public' | 'private' | 'shared';

	@Prop()
	paid?: boolean;

	@Prop()
	source?: string;

	@Prop()
	sourceId?: string;

	constructor(data?: Partial<Amenity>) {
		super(data);
		Object.assign(this, data || {});
	}
}

/**
 * Class representing additional links associated with a listing.
 * Extends the Base class to manage external URLs and resources
 * related to a property listing, providing structured storage
 * for supplementary links and their descriptions.
 */
@BaseSchema()
export class AdditionalLink extends Base {
	@Prop()
	name: string;

	@Prop()
	url: string;

	constructor(data?: Partial<AdditionalLink>) {
		super(data);
		Object.assign(this, data || {});
	}
}

/**
 * Class representing bed information in a listing.
 * Extends the Base class to track bed types and quantities
 * within property listings. Used for detailed room and
 * sleeping arrangement descriptions.
 */
@BaseSchema()
export class Bed extends Base {
	@Prop()
	type?: string;

	@Prop()
	count?: number;

	constructor(data?: Partial<Bed>) {
		super(data);
		Object.assign(this, data || {});
	}
}

/**
 * Class representing bedroom information in a listing.
 * Extends the Base class to manage bedroom details including
 * bed configurations, amenities, and room specifications.
 * Supports comprehensive room documentation with bed counts
 * and associated features.
 */
@BaseSchema()
export class Bedroom extends Base {
	@Prop()
	type: string;

	@Prop()
	name?: string;

	@Prop()
	note?: string;

	@Prop({ type: [Bed] })
	beds?: Bed[];

	@Prop()
	bedCount?: number;

	@Prop()
	count?: number;

	@Prop()
	oldRecId?: string;

	@Prop({ type: [Amenity] })
	@Transform(({ value }) => (value?.length ? value.map((v: Partial<Amenity>) => new Amenity(v)) : []))
	amenities?: Amenity[];

	constructor(data?: Partial<Bedroom>) {
		super(data);
		Object.assign(this, data || {});
	}
}

/**
 * Class representing bathroom information in a listing.
 * Extends the Base class to manage bathroom details including
 * type, count, amenities, and additional notes. Supports
 * comprehensive bathroom facility documentation.
 */
@BaseSchema()
export class Bathroom extends Base {
	@Prop()
	type: string;

	@Prop()
	name?: string;

	@Prop()
	note?: string;

	@Prop()
	count?: number;

	@Prop()
	oldRecId?: string;

	@Prop({ type: [Amenity] })
	@Transform(({ value }) => (value?.length ? value.map((v: Partial<Amenity>) => new Amenity(v)) : []))
	amenities?: Amenity[];

	constructor(data?: Partial<Bathroom>) {
		super(data);
		Object.assign(this, data || {});
	}
}

/**
 * Class representing event and party information for a listing.
 * Extends the Base class to manage event-related specifications
 * including type and maximum attendees. Used for tracking
 * event hosting capabilities of properties.
 */
@BaseSchema()
export class EventAndParty extends Base {
	@Prop()
	type?: string;

	@Prop()
	attendees?: number;

	@Prop()
	oldRecId?: string;

	constructor(data?: Partial<EventAndParty>) {
		super(data);
		Object.assign(this, data || {});
	}
}

/**
 * Class representing discount information for a listing.
 * Extends the Base class to manage various types of discounts,
 * including duration-based and seasonal offers. Supports both
 * percentage and flat-rate discount calculations.
 */
@BaseSchema()
export class Discount extends Base {
	@Prop({ default: 'flat' })
	type: 'flat' | 'percentage';

	@Prop({ default: 'default' })
	lookupKey: string;

	@Prop({ default: 'default' })
	group: string;

	@Prop({ default: 0 })
	orderInGroup: number;

	@Prop()
	name: string;

	@Prop()
	value: number;

	@Prop()
	description?: string;

	@Prop()
	minStay?: number;

	@Prop()
	startDate?: Date;

	@Prop()
	endDate?: Date;

	constructor(data?: Partial<Discount>) {
		super(data);
		Object.assign(this, data || {});
	}
}

/**
 * Class representing fee information for a listing.
 * Extends the Base class to manage various types of fees
 * including cleaning, service, and additional charges.
 * Supports complex fee structures with tax handling and
 * duration-based calculations.
 */
@BaseSchema()
export class Fee extends Base {
	@Prop({ default: 'flat' })
	type: 'flat' | 'percentage';

	@Prop({ default: 'default' })
	lookupKey: string;

	@Prop()
	duration?: 'per_night' | 'per_week' | 'per_month' | 'per_stay';

	@Prop({ default: false })
	perPerson: boolean;

	@Prop({ default: false })
	perPet: boolean;

	@Prop({ default: true })
	includeInQuote: boolean;

	@Prop({ default: false })
	alreadyIncludedInRate: boolean;

	@Prop()
	name: string;

	@Prop()
	value: number;

	@Prop()
	description?: string;

	@Prop()
	taxable?: boolean;

	@Prop()
	taxPercentage?: number;

	@Prop({ default: false })
	isTax?: boolean;

	@Prop()
	startDate?: string;

	@Prop()
	endDate?: string;

	constructor(data?: Partial<Fee>) {
		super(data);
		Object.assign(this, data || {});
	}
}

/**
 * This is the main listing object.
 * It describes accommodations from a variety of providers.
 *
 * Ideally, we don't have to modify this class when we add a new provider.
 *
 * This is our canonical object for accommodations,
 * and it may be augmented with extra relationships involving users
 * with hosts and parent listings.
 */
@BaseSchema()
export class Listing extends Base {
	@Prop()
	hostId?: string;

	@Ref(User)
	host?: User | MongoId;

	@Prop()
	timezone?: string;

	@Prop()
	lastStatusUpdate: Date;

	@Prop({ default: 'stayapp' })
	provider: string;

	@Prop({ default: 'platform' })
	providerType: 'pms' | 'platform'; // booking.com is platform, hostaway is pms, stayapp is platform, redawning is pms

	@Prop({ default: 'entire-place' })
	roomType: string;

	@Prop()
	classification?: string;

	@Ref(Listing)
	parentListing?: Listing | MongoId;

	@Prop()
	externalParentId?: string;

	@Prop({ enum: ListingBookingType, default: ListingBookingType.ByRequest })
	bookingType: ListingBookingType;

	@Prop()
	oldListingId?: string;

	@Prop()
	fromPrice?: number;

	@Prop({ default: 'nightly' })
	bookingDurationType: string;

	@Prop()
	instantBookingTier: null | 1 | 2;

	@Prop()
	requestBookingTier: null | 1 | 2;

	@Prop()
	futureBookingMonths: number;

	@Prop()
	timezoneOffset: number;

	@Prop()
	lastAvailabilityUpdate?: Date;

	@Prop({ type: 'mixed' })
	cicoTimes: {
		checkInEnd?: number;
		checkInStart?: number;
		checkOut?: number;
	};

	@Prop({ type: 'mixed' })
	content: {
		amenities: string[];
		bathrooms: number;
		bedrooms: number;
		sleepingArrangements?: Array<{ type: string; count: number }>;
		bedsAirMattress: number;
		bedsBunk: number;
		bedsDouble: number;
		bedsKing: number;
		bedsQueen: number;
		bedsSofa: number;
		bedsTwin: number;
		childrenOk: string;
		description: string;
		handicapAccessible: boolean;
		kitchen: string;
		licenseCategories: object;
		licenses: [];
		location: {
			address: {
				city: string;
				country: string;
				postalCode: string;
				province: string;
				streetAddress: string;
				streetAddress2: string;
				description?: string;
			};
			geoCode: {
				lat: number;
				lng: number;
			};
		};
		petsAllowed: boolean;
		photos: Array<{
			dataType: null;
			height: number;
			order: number;
			photoId: number | string;
			oldRecId?: string;
			oldPhotoId?: string;
			status: string;
			statusTokenId: string;
			tags: string[];
			timestamp: Date;
			title: string;
			url: string;
			width: number;
		}>;
		pool: boolean;
		propertyType: string;
		roomConfigurations: Array<{
			beds: string[];
			name: string;
		}>;
		sleepMax: number;
		sleepMin?: number;
		smokingAllowed: boolean;
		specialTerms: string;
		squareFeet: number;
		timezone: null;
		title: string;
		view: string;
	};

	@Prop()
	created?: Date;

	@Prop({ type: ['mixed'] })
	cico: Array<{
		checkInAllowed: CiCoAllowedDays;
		checkOutAllowed: CiCoAllowedDays;
		startDate: string;
		endDate: string;
	}>;

	@Prop({
		type: 'mixed',
		default: {
			bookingLeadHours: 24,
			checkInAllowed: true,
			checkOutAllowed: true,
			currency: 'USD',
			maxStay: 365,
			minStay: 1,
			notes: [],
			price: 0,
			weekendPrice: 0,
			weeklyPrice: 0,
			monthlyPrice: 0,
		},
	})
	defaultCalendarDate?: DefaultCalendarDate;

	@Prop()
	calendar: Array<CalendarDate>;

	@Prop()
	calendarMigratedAt?: Date;

	@Prop()
	customRates: Array<{
		name: string;
		value: number;
		type: (typeof CustomRateTypes)[number];
		isPercentage: boolean;
		createdAt: Date;
		updatedAt: Date;
	}>;

	@Prop({ type: 'mixed' })
	feeSchedules: Array<{
		applies: string;
		criterion: [
			{
				criteriaName: string;
				operator: string;
				values: string;
			},
		];
		effectiveFrom: string;
		effectiveTo: string;
		feeScheduleName: string;
		feeType: string;
		recipient: string;
		value: number;
		valueType: string;
	}>;

	@Prop()
	level: 'key' | 'rep';

	@Prop()
	listingId?: string;

	@Prop({ type: ['mixed'] })
	policies: Array<{
		description: string;
		feeType: string;
		fromDate: string;
		name: string;
		offsetInDays: number;
		operator: string;
		policyType: string;
		value: number;
		valueType: string;
	}>;

	@Prop({ type: 'mixed' })
	price: {
		baseMinstay?: number;
		baseMaxstay?: number;
		baseMonthlyPrice: number;
		baseWeekdayPrice: number;
		baseWeekendPrice: number;
		baseWeeklyPrice: number;
		blockCalendar: number;
		bookingLeadHours: number;
		cleaningFee: number;
		currency: string;
		depositPercent: number;
		nightlyTax: number;
		other: number;
		serviceFeePercent: number;
		taxPercent: number;
	};

	@Prop({ type: 'mixed' })
	repconfig?: object;

	@Prop({ type: ['mixed'] })
	reviews: any[];

	@Prop({ type: 'mixed' })
	reviewsSummary: {
		avgRating: number;
		numReviews: number;
	};

	@Prop({ type: 'mixed' })
	status: ListingStatus;

	@Prop({ type: 'mixed' })
	units: null;

	@Prop()
	updated: Date;

	@Prop()
	urlAlias: string;

	@Prop({ default: 0 })
	searchScore: number;

	@Prop()
	lastChangeAt: Date;

	@Prop()
	lastChangeType: string;

	@Prop({ default: true })
	schemaUpdated: boolean;

	@Prop()
	location: number[];

	@Prop()
	tags: string[];

	@Prop({ type: ['mixed'] })
	statusHistory: Array<{
		open: boolean;
		published: boolean;
		bookable: boolean;
		createdAt: Date;
	}>;

	@Prop({ type: ['mixed'] })
	amenities?: Array<{
		oldRecId?: string;
		amenitySubCategoryKey: string;
		details: Array<{
			oldRecId?: string;
			inputType: string;
			inputValue: string;
			isSecret?: boolean;
			amenityDetailKey: string;
		}>;
	}>;

	@Prop({ type: ['mixed'] })
	customAmenities?: Array<{
		oldRecId?: string;
		key: string;
		name: string;
		details: Array<{
			oldRecId?: string;
			inputType: string;
			inputValue: string;
			isSecret?: boolean;
			amenityDetailKey: string;
		}>;
	}>;

	@Prop({ type: ['mixed'] })
	aggregatorAmenities?: Array<any>;

	@Prop({ default: false })
	messageHost?: boolean;

	@Prop({ default: false })
	calendarMigrated?: boolean;

	@Prop({ type: 'mixed' })
	pets?: {
		type: string;
		size: string;
		quantity: number;
		oldRecId?: string;
	};

	@Prop({ default: false })
	availability: Array<{
		period: {
			created: Date;
			updated: Date;
			expires?: null;
			notes?: [];
			periodStart: string;
			periodEnd: string;
			type: string;
			source: string;
			oldRecId?: string;
			bookingId?: mongoose.Types.ObjectId;
			sourceId?: mongoose.Types.ObjectId;
			sourceEventId?: string;
		};
	}>;

	@Prop({ default: false })
	flexMinStays: Array<{
		startDate: string;
		endDate: string;
		minStay: number;
		status: 'active' | 'inactive';
		createdAt: Date;
		updatedAt: Date;
		oldRecId?: string;
	}>;

	@Prop({ default: false })
	flexRates: Array<{
		startDate: string;
		endDate: string;
		value: number;
		weekendValue?: number;
		type: 'nightly' | 'weekly' | 'monthly';
		status: 'active' | 'inactive';
		createdAt: Date;
		updatedAt: Date;
		oldRecId?: string;
	}>;

	pricePeriods: Array<{
		maxstay?: number;
		minstay?: number;
		name: string;
		periodStart?: string;
		periodEnd?: string;
		pricePeriodId?: string;
		weekdayPrice?: number;
		weekendPrice?: number;
		weeklyPrice?: number;
		monthlyPrice?: number;
	}>;

	@Prop({ type: String, enum: SUBSCRIPTION_TYPE, default: null })
	currentSubscriptionType?: SUBSCRIPTION_TYPE = null;

	@Prop({ type: [PictureSchema], required: false })
	@Transform(({ value }) => (value?.length ? value.map((v: Partial<Picture>) => new Picture(v)) : []))
	images?: Picture[];

	@Transform(({ value }) => value && new License(value))
	license?: License;

	@Prop({ default: 0 })
	adminScore?: number;

	@Prop({ default: false })
	scottStay?: boolean;

	@Prop({ default: true })
	showExactLocation?: boolean;

	@Prop({ default: true })
	useStayCancellationPolicy?: boolean;

	@Prop()
	cancellationPolicy?: string;

	@Prop()
	additionalRules?: string;

	@Prop({ type: [Bedroom] })
	@Transform(({ value }) => (value?.length ? value.map((v: Partial<Bedroom>) => new Bedroom(v)) : []))
	bedrooms?: Bedroom[];

	@Prop({ type: [Bathroom] })
	@Transform(({ value }) => (value?.length ? value.map((v: Partial<Bathroom>) => new Bathroom(v)) : []))
	bathrooms?: Bathroom[];

	@Prop({ type: [EventAndParty] })
	@Transform(({ value }) => (value?.length ? value.map((v: Partial<EventAndParty>) => new EventAndParty(v)) : []))
	eventsAndParties?: EventAndParty[];

	@Prop({ type: [Fee] })
	@Transform(({ value }) => (value?.length ? value.map((v: Partial<Fee>) => new Fee(v)) : []))
	fees?: Fee[];

	@Prop({ type: [Discount] })
	@Transform(({ value }) => (value?.length ? value.map((v: Partial<Discount>) => new Discount(v)) : []))
	discounts?: Discount[];

	@Prop({ type: 'mixed' })
	migration?: {
		amenitiesV4?: boolean;
		bedrooms?: boolean;
		bathrooms?: boolean;
		cancellationPolicy?: boolean;
		useStayCancellationPolicy?: boolean;
		additionalRules?: boolean;
		eventsAndParties?: boolean;
		fees?: boolean;
		discounts?: boolean;
	};

	@Prop({ default: false })
	deleted?: boolean;

	@Prop({ type: [Amenity] })
	@Transform(({ value }) => (value?.length ? value.map((v: Partial<Amenity>) => new Amenity(v)) : []))
	amenitiesV4?: Amenity[];

	@Prop({ type: 'mixed' })
	aggregatorPolicies?: object;

	@Prop({ type: [AdditionalLink] })
	@Transform(({ value }) => (value?.length ? value.map((v: Partial<AdditionalLink>) => new AdditionalLink(v)) : []))
	additionalLinks?: AdditionalLink[];

	@Prop()
	useExternalBookingUrl?: boolean;

	@Prop()
	externalBookingUrl?: string;

	@Prop()
	ownerEmail?: string;

	@Prop()
	ownerPhone?: string;

	@Prop()
	ownerFirstName?: string;

	@Prop()
	ownerLastName?: string;

	@Prop()
	ownerCompany?: string;

	futureBookingsCount?: number = 0;

	constructor(data?: Partial<Listing>) {
		super(data);
		Object.assign(this, data || {});
	}
}

export const ListingSchema = BaseSchemaFactory.createForClass(Listing);

// Preserve all original indexes
ListingSchema.index({ location: '2dsphere' }, { name: 'location2dsphereIndex' });
ListingSchema.index({ location: '2d' }, { name: 'location2dIndex' });
ListingSchema.index({ 'status.open': 1 }, { name: 'statusIndex' });
ListingSchema.index({ 'price.bookingLeadHours': 1 }, { name: 'bookingLeadHoursIndex' });
ListingSchema.index({ 'price.baseMinstay': 1 }, { name: 'baseMinstayIndex' });
ListingSchema.index({ 'content.sleepMax': 1 }, { name: 'sleepMaxIndex' });
ListingSchema.index({ 'content.childrenOk': 1 }, { name: 'childrenOkIndex' });
ListingSchema.index({ 'content.petsAllowed': 1 }, { name: 'petsAllowedIndex' });
ListingSchema.index({ 'content.location.address.city': 1 }, { name: 'cityIndex' });
ListingSchema.index({ 'content.location.address.region': 1 }, { name: 'regionIndex' });
ListingSchema.index({ 'content.title': 1 }, { name: 'titleIndex' });
ListingSchema.index({ lastStatusUpdate: 1 }, { name: 'lastStatusUpdate' });
ListingSchema.index({ searchScore: 1 });

// Existing single-field indexes
ListingSchema.index({ provider: 1 }, { name: 'providerIndex' });
ListingSchema.index({ 'content.location.address.province': 1 }, { name: 'provinceIndex' });
ListingSchema.index({ userId: 1 }, { name: 'userIdIndex' }); // Host ID
ListingSchema.index({ 'status.published': 1 }, { name: 'publishedStatusIndex' }); // Assuming isPublished maps to status.published
ListingSchema.index({ createdAt: -1 }, { name: 'createdAtIndex' }); // For default sort
ListingSchema.index({ scottStay: 1 }, { name: 'scottStayIndex' }); // Add index for scottStay field

// Add additional indexes for query optimization
ListingSchema.index({ bookingType: 1 }, { name: 'bookingTypeIndex' });
ListingSchema.index({ host: 1 }, { name: 'hostIndex' });
ListingSchema.index({ listingId: 1 }, { name: 'listingIdIndex' });
ListingSchema.index({ oldListingId: 1 }, { name: 'oldListingIdIndex' });
ListingSchema.index({ deleted: 1 }, { name: 'deletedIndex' });

// Add optimized compound indexes for common query patterns
ListingSchema.index({ deleted: 1, 'status.published': 1 }, { name: 'deletedPublishedIndex' });
ListingSchema.index({ deleted: 1, host: 1 }, { name: 'deletedHostIndex' });
ListingSchema.index({ deleted: 1, provider: 1 }, { name: 'deletedProviderIndex' });
ListingSchema.index({ deleted: 1, createdAt: -1 }, { name: 'deletedCreatedAtIndex' });
ListingSchema.index({ deleted: 1, 'content.location.address.city': 1 }, { name: 'deletedCityIndex' });
ListingSchema.index({ deleted: 1, 'content.location.address.province': 1 }, { name: 'deletedProvinceIndex' });
ListingSchema.index({ deleted: 1, 'content.location.address.country': 1 }, { name: 'deletedCountryIndex' });
ListingSchema.index({ deleted: 1, scottStay: 1 }, { name: 'deletedScottStayIndex' }); // Add compound index for deleted + scottStay

// New optimized indexes for the performance issues found in the explain plan
ListingSchema.index({ deleted: 1, scottStay: 1, createdAt: -1 }, { name: 'optimized_listing_search_index' });

// Compound index for most common search patterns
ListingSchema.index(
	{ deleted: 1, 'status.published': 1, provider: 1, createdAt: -1 },
	{ name: 'optimized_admin_listings_index' },
);

// Index for full-text search with common filter fields
ListingSchema.index(
	{ deleted: 1, scottStay: 1, provider: 1, 'status.published': 1 },
	{ name: 'optimized_scott_stay_search' },
);

// Add host lookup optimization indexes
ListingSchema.index({ deleted: 1, host: 1 }, { name: 'host_lookup_optimization' });

ListingSchema.index({ deleted: 1, host: 1, createdAt: -1 }, { name: 'host_lookup_with_date' });

// Add specific index for Scott Stay filtering with host lookup
ListingSchema.index({ deleted: 1, scottStay: 1, host: 1 }, { name: 'scott_stay_host_lookup' });

// Add specific index for the Scott Stay filter that should be preferred by MongoDB
ListingSchema.index(
	{ deleted: 1, scottStay: 1 },
	{
		name: 'deletedScottStayIndex',
		background: true,
	},
);

// Add compound indexes for booking type filtering
ListingSchema.index({ deleted: 1, bookingType: 1 }, { name: 'deletedBookingTypeIndex' });
ListingSchema.index({ deleted: 1, bookingType: 1, createdAt: -1 }, { name: 'deletedBookingTypeCreatedAtIndex' });
ListingSchema.index({ deleted: 1, bookingType: 1, provider: 1 }, { name: 'deletedBookingTypeProviderIndex' });
ListingSchema.index(
	{ deleted: 1, bookingType: 1, 'status.published': 1 },
	{ name: 'deletedBookingTypePublishedIndex' },
);

// Special index for sorting Scott Stay results by creation date
ListingSchema.index(
	{ deleted: 1, scottStay: 1, createdAt: -1 },
	{
		name: 'scott_stay_date_index',
		background: true,
	},
);

// Compound index for Scott Stay plus pagination
ListingSchema.index(
	{ scottStay: 1, createdAt: -1 },
	{
		name: 'scott_stay_pagination_index',
		background: true,
		partialFilterExpression: { deleted: false },
	},
);

// Keep the existing text indexes
ListingSchema.index(
	{
		'content.title': 'text',
		'content.description': 'text',
		'content.location.address.city': 'text',
		'content.location.address.province': 'text',
		'content.location.address.country': 'text',
		listingId: 'text',
	},
	{
		name: 'listing_text_search',
		weights: {
			'content.title': 10,
			'content.description': 5,
			'content.location.address.city': 3,
			listingId: 10,
		},
	},
);

// Enhance the search index with additional fields and optimized weights
ListingSchema.index(
	{
		'content.title': 'text',
		'content.description': 'text',
		'content.location.address.city': 'text',
		'content.location.address.province': 'text',
		'content.location.address.country': 'text',
		'content.location.address.postalCode': 'text',
		listingId: 'text',
		oldListingId: 'text',
		'paymentDetails.subscriptionId': 'text',
	},
	{
		weights: {
			'content.title': 10,
			'content.description': 5,
			'content.location.address.city': 3,
			'content.location.address.province': 2,
			'content.location.address.country': 1,
			'content.location.address.postalCode': 1,
			listingId: 5,
			oldListingId: 3,
			'paymentDetails.subscriptionId': 2,
		},
		name: 'listing_search_index',
	},
);

ListingSchema.virtual('stayReviews', {
	ref: 'Review',
	localField: '_id',
	foreignField: 'listing',
	match: { deleted: false },
});

ListingSchema.virtual('license', {
	ref: 'License',
	localField: '_id',
	foreignField: 'listing',
	justOne: true,
});
