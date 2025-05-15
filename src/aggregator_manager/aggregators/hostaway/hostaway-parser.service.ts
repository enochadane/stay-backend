import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { Bathroom, Bedroom, CalendarDate, Listing, ListingBookingType } from '@/inventory/listing/listing.schema';
import { HostawayListing } from './hostaway.types';
import dayjs, { nextDate } from '@/core/dayjs';
import { Partner } from '../../partner/partner.schema';
import { UserService } from '@/user/user.service';
import { MongoId } from '@/core/types';
import { ListingCalendarService } from '@/inventory/listing/services/listing-calendar.service';
import _ from 'lodash';
import { HostAwayAmenitiesMapping } from './hostaway.constants';

const MAX_FUTURE_BOOKING_MONTHS = 24;
const START_DATE = '2024-08-01';

/**
 * Service class for parsing Hostaway data formats.
 * Provides specialized functionality for transforming Hostaway's
 * property data format into the platform's internal data model.
 * Handles mapping of amenities, pricing, availability, and other
 * property details while maintaining data integrity and consistency.
 */
@Injectable()
export class HostawayParserService {
	readonly logger = new AppLogger(HostawayParserService.name);

	constructor(
		private readonly listingCalendarService: ListingCalendarService,
		private readonly userService: UserService,
	) {}

	/**
	 * Creates a standard log prefix for Hostaway Parser operations
	 * @param partnerName Name of the partner
	 * @param externalId Optional external ID for the specific resource
	 * @returns Formatted log prefix string
	 */
	private getLogPrefix(partnerName: string, externalId?: string): string {
		return externalId ? `[HostawayParser][${partnerName}][${externalId}]` : `[HostawayParser][${partnerName}]`;
	}

	/**
	 * Creates a standardized context object for structured logging to Datadog
	 * @param partner Partner object
	 * @param externalId Optional external ID of the listing
	 * @param operation Optional operation name
	 * @returns Context object for structured logging
	 */
	private getLogContext(partner: Partner, externalId?: string, operation?: string): Record<string, any> {
		return {
			parser: 'hostaway',
			partner_id: partner.id.toString(),
			partner_name: partner.name,
			external_id: externalId || null,
			operation: operation || null,
		};
	}

	/**
	 * Logs a message with consistent structure for Datadog
	 * @param level Log level
	 * @param message Message to log
	 * @param context Context object with metadata
	 * @param extraData Additional data to include in logs
	 */
	private logMessage(
		level: 'debug' | 'log' | 'warn' | 'error',
		message: string,
		context: Record<string, any>,
		extraData?: Record<string, any>,
	): void {
		const logPrefix = this.getLogPrefix(context.partner_name, context.external_id);
		const logMessage = `${logPrefix} ${message}`;

		if (extraData) {
			this.logger[level](logMessage, context, extraData);
		} else {
			this.logger[level](logMessage, context);
		}
	}

	/**
	 * Input:
	 *   hostawayListing: HostawayListing
	 *   listing: Listing
	 * Output: void
	 */
	parseCalendar(hostawayListing: HostawayListing, listing: Listing) {
		const context = {
			parser: 'hostaway',
			partner_name: 'unknown',
			external_id: hostawayListing.id?.toString() || null,
			operation: 'parseCalendar',
		};
		this.logMessage('debug', 'Parsing calendar data', context);

		try {
			// Add null check for calendar data
			if (!hostawayListing.calendar || !Array.isArray(hostawayListing.calendar)) {
				this.logMessage('warn', 'No calendar data found or calendar is not an array', context);
				listing.defaultCalendarDate = this.listingCalendarService.createDefaultCalendarDate([]);
				listing.calendar = [];
				return;
			}

			const availabilities = hostawayListing.calendar.sort((a, b) => (a.date < b.date ? -1 : 1));

			const lastDate = dayjs().add(MAX_FUTURE_BOOKING_MONTHS, 'months').format('YYYY-MM-DD');

			const calendar: CalendarDate[] = [];

			for (let currentDate = START_DATE; currentDate < lastDate; ) {
				const availability = availabilities.find((a) => a.date === currentDate);

				calendar.push({
					date: currentDate,
					blocked: Boolean(availability?.status !== 'available' || !availability?.isAvailable),
					source: 'hostaway',
					sourceEventId: availability?.id,
					minStay: availability?.minimumStay,
					maxStay: availability?.maximumStay,
					price: availability?.price,
					notes: availability?.note ? [availability.note] : [],
					checkInAllowed: true,
					checkOutAllowed: true,
				});

				currentDate = nextDate(currentDate);
			}

			this.logMessage('debug', `Created calendar with ${calendar.length} dates`, context);

			listing.defaultCalendarDate = this.listingCalendarService.createDefaultCalendarDate(calendar);
			this.logMessage('debug', 'Created default calendar date', context);

			listing.calendar = this.listingCalendarService.removeDefaultsFromCalendar(
				listing.defaultCalendarDate,
				calendar,
			);
			this.logMessage(
				'debug',
				`Removed defaults, resulting in ${listing.calendar.length} calendar dates`,
				context,
			);
		} catch (error) {
			this.logMessage('error', `Error parsing calendar: ${error.message}`, context, {
				error_stack: error.stack,
			});
			throw error;
		}
	}

	/**
	 * Logs detailed information about specific operations during mapping
	 * @param operation The mapping operation name
	 * @param data The data being mapped (sanitized for logging)
	 * @param context The logging context
	 */
	private logMappingOperation(operation: string, data: any, context: Record<string, any>): void {
		try {
			// Only log essential info to avoid log bloat
			const logData: Record<string, any> = { operation };

			// Handle different data types
			if (data === null || data === undefined) {
				logData.data_present = false;
			} else if (Array.isArray(data)) {
				logData.data_type = 'array';
				logData.array_length = data.length;
				if (data.length > 0) {
					logData.sample_item_type = typeof data[0];
				}
			} else if (typeof data === 'object') {
				logData.data_type = 'object';
				logData.object_keys = Object.keys(data).slice(0, 10); // Only log first 10 keys
			} else {
				logData.data_type = typeof data;
				logData.data_summary = String(data).substring(0, 50); // Just a short preview
			}

			this.logMessage('debug', `Mapping operation: ${operation}`, context, logData);
		} catch (error) {
			this.logMessage('error', `Error logging mapping operation: ${error.message}`, context);
		}
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   hostawayListing: HostawayListing
	 * Output: Promise<Listing>
	 */
	async mapHostawayListingToDBListing(partner: Partner, hostawayListing: HostawayListing): Promise<Listing> {
		const context = this.getLogContext(partner, hostawayListing.id?.toString(), 'mapHostawayListingToDBListing');
		this.logMessage('debug', 'Mapping Hostaway listing to DB listing format', context);

		try {
			// Check if we have complete data
			if (!hostawayListing || typeof hostawayListing !== 'object') {
				this.logMessage('error', 'Invalid listing data received', context, {
					data_type: typeof hostawayListing,
					is_null: hostawayListing === null,
				});
				throw new Error('Invalid listing data received');
			}

			// Log key fields to help identify issues
			this.logMessage('debug', 'Listing data overview before mapping', context, {
				id: hostawayListing.id,
				name: hostawayListing.name,
				price: hostawayListing.price,
				has_calendar: Array.isArray(hostawayListing.calendar),
				calendar_length: Array.isArray(hostawayListing.calendar) ? hostawayListing.calendar.length : 0,
				has_reviews: Array.isArray(hostawayListing.reviews),
				reviews_length: Array.isArray(hostawayListing.reviews) ? hostawayListing.reviews.length : 0,
				has_amenities: Array.isArray(hostawayListing.listingAmenities),
				amenities_length: Array.isArray(hostawayListing.listingAmenities)
					? hostawayListing.listingAmenities.length
					: 0,
				has_images: Array.isArray(hostawayListing.listingImages),
				images_length: Array.isArray(hostawayListing.listingImages) ? hostawayListing.listingImages.length : 0,
			});

			this.logMessage('debug', 'Fetching host information', context);
			const host = await this.userService.findById(partner.host as MongoId);

			this.logMessage('debug', 'Creating listing object', context);

			// Wrap each mapping function in try-catch to identify which part fails
			try {
				const basicInfo = this.mapBasicInfo(host._id, host.oldAccountId, hostawayListing);
				const cicoTimes = this.mapCicoTimes(hostawayListing);

				// These are the most likely to fail because they involve arrays and partner memory
				let bedrooms, bathrooms;
				try {
					bedrooms = this.mapBedrooms(partner, hostawayListing);
					this.logMappingOperation('mapBedrooms', bedrooms, context);
				} catch (err) {
					this.logMessage('error', `Error mapping bedrooms: ${err.message}`, context, {
						error_stack: err.stack,
						bed_types: hostawayListing.listingBedTypes,
					});
					bedrooms = [];
				}

				try {
					bathrooms = this.mapBathrooms(hostawayListing);
					this.logMappingOperation('mapBathrooms', bathrooms, context);
				} catch (err) {
					this.logMessage('error', `Error mapping bathrooms: ${err.message}`, context, {
						error_stack: err.stack,
						bathrooms_number: hostawayListing.bathroomsNumber,
					});
					bathrooms = [];
				}

				// Content mapping - complex and likely to fail
				let content;
				try {
					content = this.mapContent(partner, hostawayListing);
					this.logMappingOperation(
						'mapContent',
						{
							has_content: !!content,
							content_keys: content ? Object.keys(content) : [],
						},
						context,
					);
				} catch (err) {
					this.logMessage('error', `Error mapping content: ${err.message}`, context, {
						error_stack: err.stack,
					});
					content = {}; // Default content
				}

				const defaultCalendarDate = this.createDefaultCalendarDate(hostawayListing);
				const price = this.mapPrice(hostawayListing);
				const reviews = this.mapReviews(hostawayListing);
				const reviewsSummary = this.mapReviewsSummary(hostawayListing);
				const status = this.createDefaultStatus();
				const statusHistory = [this.createDefaultStatusHistory()];

				// Amenities mapping - also likely to cause issues
				let amenities, customAmenities;
				try {
					amenities = this.mapAmenities(hostawayListing);
					customAmenities = this.mapCustomAmenities(hostawayListing);
					this.logMappingOperation(
						'mapAmenities',
						{
							amenities_length: amenities.length,
							custom_amenities_length: customAmenities.length,
						},
						context,
					);
				} catch (err) {
					this.logMessage('error', `Error mapping amenities: ${err.message}`, context, {
						error_stack: err.stack,
						listing_amenities: hostawayListing.listingAmenities,
					});
					amenities = [];
					customAmenities = [];
				}

				const migration = this.createDefaultMigration();

				// Now build the listing with all mapped components
				const listing = new Listing({
					...basicInfo,
					cicoTimes,
					bedrooms,
					bathrooms,
					content,
					defaultCalendarDate,
					price,
					reviews,
					reviewsSummary,
					status,
					location: [hostawayListing.lng, hostawayListing.lat],
					statusHistory,
					amenities,
					customAmenities,
					aggregatorAmenities: hostawayListing.listingAmenities || [],
					messageHost: false,
					migration,
				});

				this.logMessage('debug', 'Successfully created listing object', context);

				this.logMessage('debug', 'Parsing calendar for listing', context);
				this.parseCalendar(hostawayListing, listing);

				this.logMessage('debug', 'Successfully mapped Hostaway listing to DB format', context, {
					listing_id: listing.id,
					title: listing.content?.title,
				});

				return listing;
			} catch (mappingError) {
				// If any step fails, log detailed error and rethrow
				this.logMessage('error', `Error during specific mapping step: ${mappingError.message}`, context, {
					error_stack: mappingError.stack,
					error_location: mappingError.stack?.split('\n')[1] || 'unknown',
				});
				throw mappingError;
			}
		} catch (error) {
			this.logMessage('error', `Error mapping listing: ${error.message}`, context, {
				error_stack: error.stack,
				listing_id: hostawayListing?.id,
			});
			throw error;
		}
	}

	/**
	 * Maps basic listing information
	 */
	private mapBasicInfo(hostId: MongoId, hostOldAccountId: string, hostawayListing: HostawayListing) {
		const context = {
			parser: 'hostaway',
			partner_name: 'unknown',
			external_id: hostawayListing.id?.toString() || null,
			operation: 'mapBasicInfo',
		};

		this.logMappingOperation(
			'mapBasicInfo',
			{
				hostId,
				hostawayId: hostawayListing.id,
				name: hostawayListing.name,
			},
			context,
		);

		return {
			host: hostId,
			hostId: hostOldAccountId,
			bookingType: ListingBookingType.Inquiry,
			timezone: hostawayListing.timeZoneName || 'UTC',
			lastStatusUpdate: new Date(),
			provider: 'hostaway',
			providerType: 'pms' as const,
			roomType: hostawayListing.roomType || 'unknown',
			fromPrice: hostawayListing.price,
			bookingDurationType: 'nightly',
			instantBookingTier: hostawayListing.instantBookable ? (1 as const) : null,
			requestBookingTier: null,
			futureBookingMonths: 12,
			timezoneOffset: new Date().getTimezoneOffset(),
			lastAvailabilityUpdate: new Date(),
			created: new Date(),
			calendar: [],
			customRates: [],
			feeSchedules: [],
			level: 'key' as const,
			listingId: hostawayListing.id.toString(),
			policies: [],
			pricePeriods: [],
			repconfig: {},
			units: null,
			updated: new Date(),
			urlAlias: '',
			searchScore: 0,
			lastChangeAt: new Date(),
			lastChangeType: '',
			schemaUpdated: true,
			tags: [],
		};
	}

	/**
	 * Maps check-in/check-out times
	 */
	private mapCicoTimes(hostawayListing: HostawayListing) {
		return {
			checkInEnd: (hostawayListing.checkInTimeEnd || 0) * 60 * 60,
			checkInStart: (hostawayListing.checkInTimeStart || 0) * 60 * 60,
			checkOut: (hostawayListing.checkOutTime || 0) * 60 * 60,
		};
	}

	/**
	 * Maps bedrooms information
	 */
	private mapBedrooms(partner: Partner, hostawayListing: HostawayListing) {
		// Safely handle potentially null listingBedTypes
		if (!Array.isArray(hostawayListing.listingBedTypes)) {
			return [];
		}

		return hostawayListing.listingBedTypes
			.filter((listingBedType) => listingBedType && listingBedType.bedroomNumber !== 0)
			.map(
				(listingBedType) =>
					new Bedroom({
						type:
							partner.memory?.bedTypes?.find((bedType) => bedType.id === listingBedType.bedTypeId)
								?.name || 'Standard',
						count: listingBedType.quantity || 1,
						name: (listingBedType.bedroomNumber || 1) + '',
					}),
			);
	}

	/**
	 * Maps bathrooms information
	 */
	private mapBathrooms(hostawayListing: HostawayListing) {
		return _.range(hostawayListing.bathroomsNumber || 0).map(
			() => new Bathroom({ type: 'full-bathroom', name: 'Full Bathroom', count: 1 }),
		);
	}

	/**
	 * Maps content information
	 */
	private mapContent(partner: Partner, hostawayListing: HostawayListing) {
		// Log if name or description is missing
		const context = {
			parser: 'hostaway',
			partner_name: partner.name || 'unknown',
			external_id: hostawayListing.id?.toString() || null,
			operation: 'mapContent',
		};

		// Create fallbacks for missing name/description
		const name = hostawayListing.name || `Property ${hostawayListing.id}`;
		const description = hostawayListing.description || '';

		if (!hostawayListing.name) {
			this.logMessage('warn', `Missing property name, using fallback: "${name}"`, context);
		}

		if (!hostawayListing.description) {
			this.logMessage('warn', 'Missing property description, using empty string', context);
		}

		// Check if hostawayListing.listingAmenities exists before using .find()
		const hasPetsAllowed =
			Array.isArray(hostawayListing.listingAmenities) &&
			hostawayListing.listingAmenities.some((amenity) => amenity.amenityName === 'Pets allowed');

		const hasPool =
			Array.isArray(hostawayListing.listingAmenities) &&
			hostawayListing.listingAmenities.some(
				(amenity) =>
					amenity.amenityName === 'Swimming pool' ||
					amenity.amenityName === 'Private pool' ||
					amenity.amenityName === 'Communal swimming pool',
			);

		// Safely map photos with null checks
		const photos = Array.isArray(hostawayListing.listingImages)
			? hostawayListing.listingImages.map((image) => ({
					dataType: null,
					height: 0,
					order: image.sortOrder || 0,
					photoId: image.id,
					status: '',
					statusTokenId: '',
					tags: [],
					timestamp: new Date(),
					title: image.caption || '',
					url: image.url || '',
					width: 0,
				}))
			: [];

		// Safe property type lookup
		const propertyType =
			hostawayListing.propertyTypeId && partner.memory?.propertyTypes
				? partner.memory.propertyTypes.find((type) => type.id === hostawayListing.propertyTypeId)?.name ||
					'Vacation Rental'
				: 'Vacation Rental';

		return {
			amenities: [] as string[],
			bathrooms: hostawayListing.bathroomsNumber || 0,
			bedrooms: hostawayListing.bedroomsNumber || 0,
			bedsAirMattress: 0,
			bedsBunk: 0,
			bedsDouble: 0,
			bedsKing: 0,
			bedsQueen: 0,
			bedsSofa: 0,
			bedsTwin: 0,
			childrenOk: 'unknown',
			description: description,
			handicapAccessible: false,
			kitchen: '',
			licenseCategories: {},
			licenses: [],
			sleepingArrangements: Array.isArray(hostawayListing.listingBedTypes)
				? hostawayListing.listingBedTypes
						.filter((listingBedType) => listingBedType && listingBedType.bedroomNumber !== 0)
						.map((listingBedType) => ({
							count: listingBedType.quantity || 1,
							type:
								partner.memory?.bedTypes?.find((bedType) => bedType.id === listingBedType.bedTypeId)
									?.name || 'Standard',
						}))
				: [],
			location: {
				address: {
					city: hostawayListing.city || '',
					country: hostawayListing.country || '',
					postalCode: hostawayListing.zipcode || '',
					province: hostawayListing.state || '',
					streetAddress: hostawayListing.address || '',
					streetAddress2: '',
					description: '',
				},
				geoCode: {
					lat: hostawayListing.lat || 0,
					lng: hostawayListing.lng || 0,
				},
			},
			petsAllowed: hasPetsAllowed,
			photos: photos,
			pool: hasPool,
			propertyType: propertyType,
			roomConfigurations: [],
			sleepMax: hostawayListing.personCapacity || 2,
			smokingAllowed: false,
			specialTerms: hostawayListing.houseRules || '',
			squareFeet: (hostawayListing.squareMeters || 0) * 10.764,
			timezone: null,
			title: name,
			view: '',
		} as any; // Type assertion to resolve the typing issue
	}

	/**
	 * Creates default calendar date
	 */
	private createDefaultCalendarDate(hostawayListing: HostawayListing) {
		return {
			price: hostawayListing.price,
			checkInAllowed: true,
			checkOutAllowed: true,
			bookingLeadHours: 0,
			currency: hostawayListing.currencyCode || 'USD',
			minStay: hostawayListing.minNights || 1,
			maxStay: hostawayListing.maxNights || 365,
			notes: [],
		};
	}

	/**
	 * Maps price information
	 */
	private mapPrice(hostawayListing: HostawayListing) {
		return {
			baseMinstay: hostawayListing.minNights || 1,
			baseMonthlyPrice: hostawayListing.price || 0,
			baseWeekdayPrice: hostawayListing.price || 0,
			baseWeekendPrice: hostawayListing.price || 0,
			baseWeeklyPrice: hostawayListing.price || 0,
			blockCalendar: 0,
			bookingLeadHours: 0,
			cleaningFee: hostawayListing.cleaningFee || 0,
			currency: hostawayListing.currencyCode || 'USD',
			depositPercent: 0,
			nightlyTax: hostawayListing.guestNightlyTax || 0,
			other: 0,
			serviceFeePercent: 0,
			taxPercent: hostawayListing.propertyRentTax || 0,
		};
	}

	/**
	 * Maps reviews
	 */
	private mapReviews(hostawayListing: HostawayListing) {
		if (!Array.isArray(hostawayListing.reviews)) {
			return [];
		}

		return hostawayListing.reviews
			.filter((review) => review)
			.map((review) => ({
				created: new Date(review.submittedAt || review.insertedOn || new Date()),
				rating: (review.rating || 0) / 2 || 0,
				subject: review.title || 'Guest Review',
				reviewer: {
					name: review.reviewerName || review.guestName || 'Guest',
				},
				comment: review.publicReview || '',
				reviewId: review.id,
			}));
	}

	/**
	 * Maps reviews summary
	 */
	private mapReviewsSummary(hostawayListing: HostawayListing) {
		return {
			avgRating: (hostawayListing.averageReviewRating || 0) / 2,
			numReviews: hostawayListing.reviews?.length || 0,
		};
	}

	/**
	 * Creates default status
	 */
	private createDefaultStatus() {
		return {
			bookable: true,
			open: true,
			published: true,
		};
	}

	/**
	 * Creates default status history entry
	 */
	private createDefaultStatusHistory() {
		return {
			bookable: true,
			open: true,
			published: true,
			createdAt: new Date(),
		};
	}

	/**
	 * Maps amenities
	 */
	private mapAmenities(hostawayListing: HostawayListing) {
		if (!Array.isArray(hostawayListing.listingAmenities)) {
			return [];
		}

		return hostawayListing.listingAmenities
			.map((amenity) => {
				if (!amenity) return null;
				const mapping = HostAwayAmenitiesMapping.find((mapping) => mapping.id === amenity.amenityId);
				return (
					mapping?.amenitySubCategoryKey && {
						amenitySubCategoryKey: mapping.amenitySubCategoryKey,
						details: mapping.details || [],
					}
				);
			})
			.filter(Boolean);
	}

	/**
	 * Maps custom amenities
	 */
	private mapCustomAmenities(hostawayListing: HostawayListing) {
		if (!Array.isArray(hostawayListing.listingAmenities)) {
			return [];
		}

		return hostawayListing.listingAmenities
			.filter(
				(amenity) =>
					amenity &&
					!HostAwayAmenitiesMapping.find((mapping) => mapping.id === amenity.amenityId)
						?.amenitySubCategoryKey,
			)
			.map((amenity) => ({
				key: _.kebabCase(amenity.amenityName || ''),
				name: _.startCase(_.lowerCase(amenity.amenityName || '')),
				details: [],
			}));
	}

	/**
	 * Creates default migration settings
	 */
	private createDefaultMigration() {
		return {
			bedrooms: true,
			bathrooms: true,
			cancellationPolicy: true,
			useStayCancellationPolicy: true,
			additionalRules: true,
			eventsAndParties: true,
		};
	}
}
