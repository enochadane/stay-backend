import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { OwnerRezListing, OwnerRezLodgingConfigurationIndex } from './ownerrez.types';
import { Bathroom, Bed, Bedroom, Listing, ListingBookingType, ListingStatus } from '@/inventory/listing/listing.schema';
import { Partner } from '../../partner/partner.schema';
import { UserService } from '@/user/user.service';
import { MongoId } from '@/core/types';
import {
	BathroomRoomType,
	BedroomFeatureName,
	ListingFeatureNameToAmenityMap,
	PROPERTY_TYPE_MAP,
	SafetyFeatureNameToAmenityMap,
	UnitFeatureNameToAmenityMap,
} from './ownerrez-constants';
import { ListingCalendarService } from '@/inventory/listing/services/listing-calendar.service';
import _ from 'lodash';
import { getSecondsFromTime } from '@/core/utils';
import { OwnerRezCalendarParserService } from './ownerrez-calendar-parser.service';
import { User } from '@/user/user.schema';

/**
 * Type for a field that can be either a string or an object with text value
 */
interface TextOrObject {
	text?: {
		textValue?: string;
	};
}

/**
 * Service class for parsing OwnerRez data formats.
 * Provides specialized functionality for transforming OwnerRez's
 * property data format into the platform's internal data model.
 * Handles mapping of property information, pricing structures,
 * and availability data while maintaining data consistency.
 */
@Injectable()
export class OwnerRezParserService {
	readonly logger = new AppLogger(OwnerRezParserService.name);

	constructor(
		private readonly listingCalendarService: ListingCalendarService,
		private readonly userService: UserService,
		private readonly calendarParserService: OwnerRezCalendarParserService,
	) {}

	/**
	 * Creates a standardized log prefix in the format [OwnerRez][PartnerName][ListingID]
	 * @param partnerName Name of the partner (or "Unknown" if not provided)
	 * @param ownerRezListing The listing object or just the external ID
	 * @returns Formatted log prefix string
	 */
	private getLogPrefix(partnerName: string = 'Unknown', ownerRezListing?: OwnerRezListing | string): string {
		const externalId =
			typeof ownerRezListing === 'string'
				? ownerRezListing
				: ownerRezListing?.content?.externalId || ownerRezListing?.externalId || 'unknown';

		return `[OwnerRez][${partnerName}][${externalId}]`;
	}

	/**
	 * Safely extracts text content from OwnerRez format which may be string or object
	 * @param field Field that can be a string or an object with text.textValue
	 * @returns Extracted string value or undefined
	 */
	private extractTextValue(field: string | TextOrObject | undefined): string | undefined {
		if (!field) return undefined;
		if (typeof field === 'string') return field || undefined;
		return field.text?.textValue || undefined;
	}

	/**
	 * Safely parses a float value from a string with fallback
	 * @param value String value to parse
	 * @param defaultValue Default value to use if parsing fails
	 * @returns Parsed float value
	 */
	private safeParseFloat(value: string | undefined, defaultValue = 0): number {
		if (!value) return defaultValue;
		const parsed = parseFloat(value);
		return isNaN(parsed) ? defaultValue : parsed;
	}

	/**
	 * Safely parses an integer value from a string with fallback
	 * @param value String value to parse
	 * @param defaultValue Default value to use if parsing fails
	 * @returns Parsed integer value
	 */
	private safeParseInt(value: string | undefined, defaultValue = 0): number {
		if (!value) return defaultValue;
		const parsed = parseInt(value, 10);
		return isNaN(parsed) ? defaultValue : parsed;
	}

	/**
	 * Maps status information from OwnerRez to platform format
	 * @returns Standard listing status object
	 */
	private mapStatus(): ListingStatus {
		return {
			bookable: true,
			open: true,
			published: true,
		};
	}

	/**
	 * Maps status history from OwnerRez to platform format
	 * @returns Status history array with initial entry
	 */
	private mapStatusHistory(): any[] {
		return [
			{
				bookable: true,
				open: true,
				published: true,
				createdAt: new Date(),
			},
		];
	}

	/**
	 * Maps geo coordinates from OwnerRez to platform format
	 * @param ownerRezListing OwnerRez listing data
	 * @returns [longitude, latitude] array
	 */
	private mapGeoLocation(ownerRezListing: OwnerRezListing): number[] {
		return [
			this.safeParseFloat(ownerRezListing?.content?.location?.geoCode?.latLng?.longitude),
			this.safeParseFloat(ownerRezListing?.content?.location?.geoCode?.latLng?.latitude),
		];
	}

	/**
	 * Maps check-in/check-out times from OwnerRez to platform format
	 * @param ownerRezListing OwnerRez listing data
	 * @param lodgingConfigDefaults Account-level defaults from OwnerRez
	 * @returns Object with check-in/check-out times in seconds
	 */
	private mapCicoTimes(
		ownerRezListing: OwnerRezListing,
		lodgingConfigDefaults?: OwnerRezLodgingConfigurationIndex | null,
	): { checkInStart: number; checkOut: number } {
		const propertyCheckInTime = ownerRezListing?.lodgingConfiguration?.checkInTime;
		const propertyCheckOutTime = ownerRezListing?.lodgingConfiguration?.checkOutTime;

		// Use the new defaults structure - handle both array and string formats
		const accountCheckInTimeRaw = lodgingConfigDefaults?.defaults?.checkInTime;
		const accountCheckOutTimeRaw = lodgingConfigDefaults?.defaults?.checkOutTime;

		const accountCheckInTime = Array.isArray(accountCheckInTimeRaw)
			? accountCheckInTimeRaw[0]
			: accountCheckInTimeRaw;
		const accountCheckOutTime = Array.isArray(accountCheckOutTimeRaw)
			? accountCheckOutTimeRaw[0]
			: accountCheckOutTimeRaw;

		// Use property-specific times if available, otherwise fall back to account defaults, then system defaults
		const checkInTime = propertyCheckInTime || accountCheckInTime || '15:00';
		const checkOutTime = propertyCheckOutTime || accountCheckOutTime || '11:00';

		this.logger.debug(
			`[OwnerRez][${ownerRezListing?.content?.externalId}] Check-in time resolution: property="${propertyCheckInTime}" account="${accountCheckInTime}" final="${checkInTime}"`,
		);
		this.logger.debug(
			`[OwnerRez][${ownerRezListing?.content?.externalId}] Check-out time resolution: property="${propertyCheckOutTime}" account="${accountCheckOutTime}" final="${checkOutTime}"`,
		);

		const checkInSeconds = getSecondsFromTime(checkInTime);
		const checkOutSeconds = getSecondsFromTime(checkOutTime);

		this.logger.debug(
			`[OwnerRez][${ownerRezListing?.content?.externalId}] Converted check-in: ${checkInTime} → ${checkInSeconds} seconds (${checkInSeconds / 3600} hours)`,
		);
		this.logger.debug(
			`[OwnerRez][${ownerRezListing?.content?.externalId}] Converted check-out: ${checkOutTime} → ${checkOutSeconds} seconds (${checkOutSeconds / 3600} hours)`,
		);

		return {
			checkInStart: checkInSeconds,
			checkOut: checkOutSeconds,
		};
	}

	/**
	 * Maps sleeping arrangements from OwnerRez to platform format
	 * @param ownerRezListing OwnerRez listing data
	 * @returns Array of sleeping arrangement objects
	 */
	private mapSleepingArrangements(ownerRezListing: OwnerRezListing): Array<{ type: string; count: number }> {
		const bedrooms = ownerRezListing?.content?.unit?.bedrooms || [];
		return bedrooms
			.filter((bedroom) => bedroom.roomSubType === 'BEDROOM')
			.map((bedroom) => {
				const count = bedroom.amenities?.reduce?.((acc, amenity) => acc + Number(amenity.count || 0), 0) || 0;
				return {
					type: `Beds in ${this.extractTextValue(bedroom.name as string | TextOrObject) || 'Bedroom'}`,
					count,
				};
			});
	}

	/**
	 * Maps description and title from OwnerRez to platform format
	 * @param ownerRezListing OwnerRez listing data
	 * @returns Object with title and description
	 */
	private mapTextContent(ownerRezListing: OwnerRezListing): { title?: string; description?: string } {
		return {
			description: this.extractTextValue(
				ownerRezListing?.content?.adContent?.description as string | TextOrObject,
			),
			title: this.extractTextValue(ownerRezListing?.content?.adContent?.headline as string | TextOrObject),
		};
	}

	/**
	 * Maps pets and children policies from OwnerRez to platform format
	 * @param ownerRezListing OwnerRez listing data
	 * @param lodgingConfigDefaults Account-level defaults from OwnerRez
	 * @returns Object with policy settings
	 */
	private mapPolicies(
		ownerRezListing: OwnerRezListing,
		lodgingConfigDefaults?: OwnerRezLodgingConfigurationIndex | null,
	): {
		petsAllowed: boolean;
		childrenOk: string;
		smokingAllowed: boolean;
	} {
		// Get property-specific values
		const propertyPetsAllowed = ownerRezListing?.lodgingConfiguration?.petsAllowedRule?.allowed;
		const propertySmokingAllowed = ownerRezListing?.lodgingConfiguration?.smokingAllowedRule?.allowed;

		// Get account-level defaults - handle both array and object formats
		const accountPetsAllowedRaw = lodgingConfigDefaults?.defaults?.petsAllowedRule;
		const accountSmokingAllowedRaw = lodgingConfigDefaults?.defaults?.smokingAllowedRule;

		let accountPetsAllowed: string | undefined;
		let accountSmokingAllowed: string | undefined;

		if (Array.isArray(accountPetsAllowedRaw)) {
			accountPetsAllowed = accountPetsAllowedRaw[0]?.allowed?.[0];
		} else if (accountPetsAllowedRaw) {
			accountPetsAllowed = accountPetsAllowedRaw.allowed;
		}

		if (Array.isArray(accountSmokingAllowedRaw)) {
			accountSmokingAllowed = accountSmokingAllowedRaw[0]?.allowed?.[0];
		} else if (accountSmokingAllowedRaw) {
			accountSmokingAllowed = accountSmokingAllowedRaw.allowed;
		}

		// Use property values if available, otherwise fall back to account defaults
		const petsAllowedValue = propertyPetsAllowed !== undefined ? propertyPetsAllowed : accountPetsAllowed;
		const smokingAllowedValue =
			propertySmokingAllowed !== undefined ? propertySmokingAllowed : accountSmokingAllowed;

		// Handle cases where 'allowed' is either a string 'false' or boolean false
		const petsAllowed = !(petsAllowedValue === 'false' || petsAllowedValue === false);
		const smokingAllowed = !(smokingAllowedValue === 'false' || smokingAllowedValue === false);

		return {
			petsAllowed,
			childrenOk: 'unknown',
			smokingAllowed,
		};
	}

	/**
	 * Maps room counts from OwnerRez to platform format
	 * @param ownerRezListing OwnerRez listing data
	 * @returns Object with room counts
	 */
	private mapRoomCounts(ownerRezListing: OwnerRezListing): Record<string, number> {
		const bathroomCount = ownerRezListing.content?.unit?.bathrooms?.length || 0;
		const bedroomCount =
			ownerRezListing.content?.unit?.bedrooms?.filter((bedroom) => bedroom.roomSubType === 'BEDROOM')?.length ||
			0;

		return {
			bathrooms: bathroomCount,
			bedrooms: bedroomCount,
			bedsAirMattress: 0,
			bedsBunk: 0,
			bedsDouble: 0,
			bedsKing: 0,
			bedsQueen: 0,
			bedsSofa: 0,
			bedsTwin: 0,
		};
	}

	/**
	 * Maps bedrooms from OwnerRez to platform format
	 * @param ownerRezListing OwnerRez listing data
	 * @returns Array of Bedroom objects
	 */
	private mapBedrooms(ownerRezListing: OwnerRezListing): Bedroom[] {
		const bedrooms = ownerRezListing.content?.unit?.bedrooms || [];

		return bedrooms
			.filter((bedroom) => bedroom.roomSubType === 'BEDROOM')
			.map((bedroom) => {
				const beds =
					bedroom.amenities?.map?.(
						(amenity) =>
							new Bed({
								type: BedroomFeatureName[amenity.bedroomFeatureName] || 'Other',
								count: this.safeParseInt(amenity.count, 1),
							}),
					) || [];

				const bedCount =
					bedroom.amenities?.reduce?.((acc, amenity) => acc + this.safeParseInt(amenity.count, 0), 0) || 0;

				return new Bedroom({
					type: 'Bedroom',
					count: 1,
					name: this.extractTextValue(bedroom.name as string | TextOrObject) || 'Bedroom',
					beds,
					bedCount,
				});
			});
	}

	/**
	 * Maps bathrooms from OwnerRez to platform format
	 * @param ownerRezListing OwnerRez listing data
	 * @returns Array of Bathroom objects
	 */
	private mapBathrooms(ownerRezListing: OwnerRezListing): Bathroom[] {
		const bathrooms = ownerRezListing?.content?.unit?.bathrooms || [];

		return bathrooms.map((bathroom) => {
			// Extract the text value from the name field, which could be a string or a complex object
			const bathroomName =
				this.extractTextValue(bathroom.name as string | TextOrObject) ||
				_.startCase(_.lowerCase(BathroomRoomType[bathroom.roomSubType] || 'Bathroom'));

			const type = BathroomRoomType[bathroom.roomSubType] || 'half-bathroom';

			return new Bathroom({
				type,
				name: bathroomName,
				count: 1,
			});
		});
	}

	/**
	 * Maps location data from OwnerRez to platform format
	 * @param ownerRezListing OwnerRez listing data
	 * @returns Structured location object
	 */
	private mapLocation(ownerRezListing: OwnerRezListing): any {
		const location = ownerRezListing?.content?.location || {};
		const address = (location as any).address || {};
		const geoCode = (location as any).geoCode?.latLng || {};

		return {
			address: {
				city: address.city,
				country: address.country,
				postalCode: address.postalCode,
				province: address.stateOrProvince,
				streetAddress: address.addressLine1,
				streetAddress2: address.addressLine2,
				description: '',
			},
			geoCode: {
				lat: this.safeParseFloat(geoCode.latitude),
				lng: this.safeParseFloat(geoCode.longitude),
			},
		};
	}

	/**
	 * Maps photos from OwnerRez to platform format
	 * @param ownerRezListing OwnerRez listing data
	 * @returns Array of photo objects
	 */
	private mapPhotos(ownerRezListing: OwnerRezListing): any[] {
		const images = ownerRezListing?.content?.images || [];

		return images.map((image, index) => ({
			dataType: null,
			height: 0,
			order: index,
			photoId: image?.externalId,
			status: '',
			statusTokenId: '',
			tags: [],
			timestamp: new Date(),
			title: this.extractTextValue(image.title as string | TextOrObject) || `Photo ${index + 1}`,
			url: image.uri,
			width: 0,
		}));
	}

	/**
	 * Maps pricing data from OwnerRez to platform format
	 * @param ownerRezListing OwnerRez listing data
	 * @returns Structured pricing object
	 */
	private mapPrice(ownerRezListing: OwnerRezListing): any {
		// Get a safe reference to daily rate with fallback to '0'
		const dailyRate = ownerRezListing?.pricing?.nightlyRates?.wed || '0';
		const rateValue = this.safeParseFloat(dailyRate);
		const minStay = this.safeParseInt(ownerRezListing?.calendar?.[0]?.minStayDefault, 1);
		const cleaningFee = this.safeParseFloat(ownerRezListing?.pricing?.fees?.cleaningFees?.fee?.amount);

		return {
			baseMinstay: minStay,
			baseMonthlyPrice: rateValue,
			baseWeekdayPrice: rateValue,
			baseWeekendPrice: rateValue,
			baseWeeklyPrice: rateValue,
			blockCalendar: 0,
			bookingLeadHours: 0,
			cleaningFee,
			currency: ownerRezListing?.pricing?.currency || 'USD',
			depositPercent: 0,
			nightlyTax: 0,
			other: 0,
			serviceFeePercent: 0,
			taxPercent: 0,
		};
	}

	/**
	 * Maps reviews data from OwnerRez to platform format
	 * @param ownerRezListing OwnerRez listing data
	 * @returns Array of review objects
	 */
	private mapReviews(ownerRezListing: OwnerRezListing): any[] {
		// Log advertiser info for debugging
		this.logger.debug(
			`[OwnerRez] Listing advertiser info: externalId=${ownerRezListing.externalId}, advertiserId=${ownerRezListing.advertiserId}`,
		);

		if (!ownerRezListing?.reviews?.length) {
			this.logger.debug(`[OwnerRez] No reviews found in listing ${ownerRezListing.externalId}`);
			return [];
		}

		// Log sample of reviews for debugging
		const sampleReviews = ownerRezListing.reviews.slice(0, 2);
		this.logger.debug(
			`[OwnerRez] Sample reviews from data: ${JSON.stringify(
				sampleReviews.map((review) => ({
					reviewId: review.externalId,
					advertiserId: review.advertiserId,
				})),
			)}`,
		);

		return ownerRezListing.reviews.map((review) => ({
			created: new Date(review.inserted || Date.now()),
			rating: this.safeParseFloat(review.rating, 5), // Default to 5 if not provided
			subject: this.extractTextValue(review.headline as string | TextOrObject) || '',
			reviewer: {
				name: `${review.reviewer?.firstName || ''} ${review.reviewer?.lastName || ''}`.trim() || 'Anonymous',
				firstName: review.reviewer?.firstName || '',
				lastName: review.reviewer?.lastName || '',
				email: review.reviewer?.emailAddress || '',
			},
			comment: this.extractTextValue(review.body as string | TextOrObject) || '',
			reviewId: review.externalId,
			advertiserId: ownerRezListing.advertiserId || review.advertiserId, // Use listing advertiserId if available
		}));
	}

	/**
	 * Maps reviews summary from OwnerRez to platform format
	 * @param ownerRezListing OwnerRez listing data
	 * @returns Review summary object
	 */
	private mapReviewsSummary(ownerRezListing: OwnerRezListing): { avgRating: number; numReviews: number } {
		const reviews = ownerRezListing.reviews || [];
		const numReviews = reviews.length;

		if (numReviews === 0) {
			return { avgRating: 0, numReviews: 0 };
		}

		const totalRating = _.sum(reviews.map((review) => this.safeParseFloat(review.rating, 5)));
		const avgRating = totalRating / numReviews;

		return { avgRating, numReviews };
	}

	/**
	 * Maps amenities from OwnerRez to platform format
	 * @param ownerRezListing OwnerRez listing data
	 * @returns Array of amenity objects
	 */
	private mapAmenities(ownerRezListing: OwnerRezListing): any[] {
		const listingFeatures = ownerRezListing?.content?.featureValues || [];
		const safetyFeatures = ownerRezListing?.content?.unit?.safetyFeatureValues || [];
		const unitFeatures = ownerRezListing?.content?.unit?.featureValues || [];

		const listingAmenities = listingFeatures
			.map(({ listingFeatureName }) => ListingFeatureNameToAmenityMap[listingFeatureName])
			.filter(Boolean);

		const safetyAmenities = safetyFeatures
			.map(({ safetyFeatureName }) => SafetyFeatureNameToAmenityMap[safetyFeatureName])
			.filter(Boolean);

		const unitAmenities = unitFeatures
			.map(({ unitFeatureName }) => UnitFeatureNameToAmenityMap[unitFeatureName])
			.filter(Boolean);

		return [...listingAmenities, ...safetyAmenities, ...unitAmenities];
	}

	/**
	 * Maps custom amenities from OwnerRez to platform format
	 * @param ownerRezListing OwnerRez listing data
	 * @returns Array of custom amenity objects
	 */
	private mapCustomAmenities(ownerRezListing: OwnerRezListing): any[] {
		const listingFeatures = ownerRezListing?.content?.featureValues || [];
		const safetyFeatures = ownerRezListing?.content?.unit?.safetyFeatureValues || [];
		const unitFeatures = ownerRezListing?.content?.unit?.featureValues || [];

		// Process features not in our standard mapping
		const customListingFeatures = listingFeatures
			.filter((feature) => !ListingFeatureNameToAmenityMap[feature.listingFeatureName])
			.map(({ listingFeatureName }) => ({
				key: _.kebabCase(listingFeatureName),
				name: _.startCase(_.lowerCase(listingFeatureName)),
				details: [],
			}));

		const customSafetyFeatures = safetyFeatures
			.filter((feature) => !SafetyFeatureNameToAmenityMap[feature.safetyFeatureName])
			.map(({ safetyFeatureName }) => ({
				key: _.kebabCase(safetyFeatureName),
				name: _.startCase(_.lowerCase(safetyFeatureName)),
				details: [],
			}));

		const customUnitFeatures = unitFeatures
			.filter((feature) => !UnitFeatureNameToAmenityMap[feature.unitFeatureName])
			.map(({ unitFeatureName }) => ({
				key: _.kebabCase(unitFeatureName),
				name: _.startCase(_.lowerCase(unitFeatureName)),
				details: [],
			}));

		return [...customListingFeatures, ...customSafetyFeatures, ...customUnitFeatures];
	}

	/**
	 * Maps core properties of the listing
	 * @param host User host object
	 * @param ownerRezListing OwnerRez listing data
	 * @param lodgingConfigDefaults Account-level defaults from OwnerRez
	 * @returns Partial Listing object with core properties
	 */
	private mapCoreProperties(
		host: User,
		ownerRezListing: OwnerRezListing,
		lodgingConfigDefaults?: OwnerRezLodgingConfigurationIndex | null,
	): Partial<Listing> {
		const now = new Date();
		const showExactLocation = !(
			(ownerRezListing?.content?.location?.showExactLocation as any) === 'false' ||
			ownerRezListing?.content?.location?.showExactLocation === false
		);

		return {
			host: host._id,
			hostId: host.oldAccountId,
			bookingType: ListingBookingType.Inquiry,
			timezone: 'UTC',
			lastStatusUpdate: now,
			provider: 'ownerrez',
			providerType: 'pms',
			roomType: ownerRezListing?.content?.unit?.propertyType || 'unknown',
			fromPrice: this.safeParseFloat(ownerRezListing?.pricing?.nightlyRates?.wed),
			bookingDurationType: 'nightly',
			instantBookingTier: null,
			requestBookingTier: null,
			futureBookingMonths: 12,
			timezoneOffset: now.getTimezoneOffset(),
			lastAvailabilityUpdate: now,
			cicoTimes: this.mapCicoTimes(ownerRezListing, lodgingConfigDefaults),
			created: now,
			calendar: [],
			customRates: [],
			feeSchedules: [],
			level: 'key',
			listingId: ownerRezListing?.content?.externalId,
			policies: [],
			pricePeriods: [],
			repconfig: {},
			units: null,
			updated: now,
			urlAlias: '',
			searchScore: 0,
			lastChangeAt: now,
			lastChangeType: '',
			schemaUpdated: true,
			tags: [],
			messageHost: false,
			showExactLocation,
			migration: {
				bedrooms: true,
				bathrooms: true,
				cancellationPolicy: true,
				useStayCancellationPolicy: true,
				additionalRules: true,
				eventsAndParties: true,
			},
		};
	}

	/**
	 * Maps content data from OwnerRez to platform format
	 * @param ownerRezListing OwnerRez listing data
	 * @param lodgingConfigDefaults Account-level defaults from OwnerRez
	 * @returns Content object with all required properties
	 */
	private mapContent(
		ownerRezListing: OwnerRezListing,
		lodgingConfigDefaults?: OwnerRezLodgingConfigurationIndex | null,
	): any {
		const textContent = this.mapTextContent(ownerRezListing);
		const roomCounts = this.mapRoomCounts(ownerRezListing);
		const policies = this.mapPolicies(ownerRezListing, lodgingConfigDefaults);
		const propertyType = PROPERTY_TYPE_MAP[ownerRezListing?.content?.unit?.propertyType] || 'house';

		// Get max guests from property or account defaults
		const propertyMaxGuests = ownerRezListing?.lodgingConfiguration?.maximumOccupancyRule?.guests;
		const accountMaxGuestsRaw = lodgingConfigDefaults?.defaults?.maximumOccupancyRule;

		let accountMaxGuests: string | undefined;
		if (Array.isArray(accountMaxGuestsRaw)) {
			accountMaxGuests = accountMaxGuestsRaw[0]?.guests?.[0];
		} else if (accountMaxGuestsRaw) {
			accountMaxGuests = accountMaxGuestsRaw.guests;
		}

		const sleepMax = this.safeParseInt(propertyMaxGuests?.toString() || accountMaxGuests?.toString(), 0);

		return {
			amenities: [],
			...roomCounts,
			...textContent,
			...policies,
			handicapAccessible: false,
			kitchen: '',
			licenseCategories: {},
			licenses: [],
			sleepingArrangements: this.mapSleepingArrangements(ownerRezListing),
			location: this.mapLocation(ownerRezListing),
			photos: this.mapPhotos(ownerRezListing),
			pool: false,
			propertyType,
			roomConfigurations: [],
			sleepMax,
			specialTerms: '',
			squareFeet: this.safeParseFloat(ownerRezListing?.content?.unit?.areaUnit),
			timezone: null,
			view: '',
		};
	}

	/**
	 * Maps an OwnerRez listing to the platform's Listing format
	 * @param host User host object
	 * @param partner Partner object
	 * @param ownerRezListing OwnerRez listing data
	 * @param lodgingConfigDefaults Account-level defaults from OwnerRez
	 * @returns Promise resolving to the mapped Listing
	 */
	async mapListing(
		host: User,
		partner: Partner,
		ownerRezListing: OwnerRezListing,
		lodgingConfigDefaults?: OwnerRezLodgingConfigurationIndex | null,
	): Promise<Listing> {
		const logPrefix = this.getLogPrefix(partner.name, ownerRezListing);

		try {
			this.logger.debug(`${logPrefix} Starting detailed property mapping`);

			// Map all parts of the listing
			const coreProperties = this.mapCoreProperties(host, ownerRezListing, lodgingConfigDefaults);
			this.logger.debug(`${logPrefix} Mapped core properties`);

			const bedrooms = this.mapBedrooms(ownerRezListing);
			this.logger.debug(`${logPrefix} Mapped ${bedrooms.length} bedrooms`);

			const bathrooms = this.mapBathrooms(ownerRezListing);
			this.logger.debug(`${logPrefix} Mapped ${bathrooms.length} bathrooms`);

			const content = this.mapContent(ownerRezListing, lodgingConfigDefaults);
			this.logger.debug(`${logPrefix} Mapped content`);

			const price = this.mapPrice(ownerRezListing);
			this.logger.debug(
				`${logPrefix} Mapped pricing: base=${price.baseWeekdayPrice}, currency=${price.currency}`,
			);

			const reviews = this.mapReviews(ownerRezListing);
			this.logger.debug(`${logPrefix} Mapped ${reviews.length} reviews`);

			const amenities = this.mapAmenities(ownerRezListing);
			this.logger.debug(`${logPrefix} Mapped ${amenities.length} amenities`);

			const customAmenities = this.mapCustomAmenities(ownerRezListing);
			this.logger.debug(`${logPrefix} Mapped ${customAmenities.length} custom amenities`);

			// Create the listing object with all mapped data
			const listing = new Listing({
				...coreProperties,
				bedrooms,
				bathrooms,
				content,
				price,
				reviews,
				reviewsSummary: this.mapReviewsSummary(ownerRezListing),
				status: this.mapStatus(),
				location: this.mapGeoLocation(ownerRezListing),
				statusHistory: this.mapStatusHistory(),
				amenities,
				customAmenities,
				aggregatorAmenities: ownerRezListing?.content?.featureValues,
			});

			this.logger.debug(`${logPrefix} Successfully created Listing object with all mapped properties`);
			return listing;
		} catch (error) {
			this.logger.error(`${logPrefix} Error mapping listing: ${error.message}`);
			throw error;
		}
	}

	/**
	 * Maps an OwnerRez listing to a database Listing, including calendar data
	 * @param partner Partner object
	 * @param ownerRezListing OwnerRez listing data
	 * @param lodgingConfigDefaults Account-level defaults from OwnerRez
	 * @returns Promise resolving to the mapped Listing with calendar data
	 */
	async mapOwnerRezListingToDBListing(
		partner: Partner,
		ownerRezListing: OwnerRezListing,
		lodgingConfigDefaults?: OwnerRezLodgingConfigurationIndex | null,
	): Promise<Listing> {
		const logPrefix = this.getLogPrefix(partner.name, ownerRezListing);

		try {
			this.logger.debug(`${logPrefix} Starting mapping process from OwnerRez to DB listing`);

			// Fetch the host user
			const host = await this.userService.findById(partner.host as MongoId);
			if (!host) {
				throw new Error(`Host with ID ${partner.host} not found`);
			}

			// Map the listing structure
			const listing = await this.mapListing(host, partner, ownerRezListing, lodgingConfigDefaults);
			this.logger.debug(`${logPrefix} Core mapping completed, processing calendar data`);

			// Process calendar data
			this.calendarParserService.parseCalendar(ownerRezListing, listing, partner.name);

			// Fix for line 628 - Convert guests to string explicitly
			(listing as any).listing_hqtagids = {
				...(listing as any).listing_hqtagids,
				'guest-type-hosting': [(listing as any).sleepMax ? (listing as any).sleepMax.toString() : ''],
			};

			this.logger.debug(`${logPrefix} Mapping completed successfully`);
			return listing;
		} catch (error) {
			this.logger.error(`${logPrefix} Error mapping listing to DB: ${error.message}`);
			throw error;
		}
	}
}
