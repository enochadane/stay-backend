import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { Bathroom, Bedroom, CalendarDate, Fee, Listing, ListingBookingType } from '@/inventory/listing/listing.schema';
import { NextpaxListing } from './nextpax.types';
import { nextDate } from '@/core/dayjs';
import { Partner } from '../../partner/partner.schema';
import { UserService } from '@/user/user.service';
import { MongoId } from '@/core/types';
import { ListingCalendarService } from '@/inventory/listing/services/listing-calendar.service';
import { getSecondsFromTime } from '@/core/utils';
import { NextpaxMappings } from './nextpax.service';
import { ListingFromPriceMigrationService } from '@/migration/services/listings-from-price.migration';
import _ from 'lodash';
import { NextPaxAmenities } from './nextpax.constants';

const START_DATE = '2024-08-01';

/**
 * Service class for parsing Nextpax data formats.
 * Provides specialized functionality for transforming Nextpax's
 * property data format into the platform's internal data model.
 * Handles mapping of property details, amenities, pricing, and
 * availability while ensuring data consistency and accuracy.
 */
@Injectable()
export class NextpaxParserService {
	readonly logger = new AppLogger(NextpaxParserService.name);

	constructor(
		private readonly listingCalendarService: ListingCalendarService,
		private readonly userService: UserService,
		private readonly listingFromPriceMigrationService: ListingFromPriceMigrationService,
	) {}

	/**
	 * Input:
	 *   nextpaxListing: NextpaxListing
	 *   listing: Listing
	 *   mappings: NextpaxMappings
	 * Output: void
	 */
	parseFeesAndDiscounts(nextpaxListing: NextpaxListing, listing: Listing, mappings: NextpaxMappings) {
		const fees: Fee[] = [];

		const DurationMap = {
			NIG: 'per_night',
			PPN: 'per_night',
			PEN: 'per_night',
			WEU: 'per_week',
			WEE: 'per_week',
			PPW: 'per_week',
			PEW: 'per_week',
			MON: 'per_month',
			STA: 'per_stay',
			STU: 'per_stay',
			PPS: 'per_stay',
			PET: 'per_stay',
		} as const;
		nextpaxListing.fees?.forEach((fee) => {
			fees.push(
				new Fee({
					name: mappings.propertyFees?.find((a) => a.feeCode === fee?.feeCode)?.name?.en,
					description: mappings.propertyChargeTypes?.find((a) => a.typeCode === fee?.chargeType)?.name?.en,
					value: fee.amount / 100,
					taxable: Boolean(fee.isTaxable),
					taxPercentage: fee.applicableTaxPercentage || 0,
					isTax: false,
					startDate: fee.fromDate,
					endDate: fee.untilDate,
					includeInQuote: true,
					perPerson: ['PER', 'PPN', 'PPD', 'PPW', 'PPS', 'PPH'].includes(fee.chargeMode),
					perPet: ['PEN', 'PET', 'PEW'].includes(fee.chargeMode),
					duration: DurationMap[fee.chargeMode],
					alreadyIncludedInRate: false,
					lookupKey: 'nextpax_fee',
				}),
			);
		});

		nextpaxListing.taxes?.forEach((tax) => {
			fees.push(
				new Fee({
					name: mappings.propertyTaxes?.find((a) => a.taxCode === tax?.taxCode)?.name?.en,
					value: tax.amountFlat ? tax.amountFlat / 100 : tax.percentage,
					taxable: false,
					taxPercentage: 0,
					isTax: true,
					startDate: tax.fromDate,
					endDate: tax.untilDate,
					perPerson: false,
					perPet: false,
					includeInQuote: !Boolean(tax.included),
					alreadyIncludedInRate: Boolean(tax.included),
					lookupKey: 'nextpax_tax',
				}),
			);
		});

		listing.fees = fees;
	}

	/**
	 * Input:
	 *   nextpaxListing: NextpaxListing
	 *   listing: Listing
	 * Output: void
	 */
	parseCalendar(nextpaxListing: NextpaxListing, listing: Listing) {
		const rates = nextpaxListing.rates.sort((a, b) => (a.fromDate < b.fromDate ? -1 : 1));

		const lastDate = nextDate(rates[rates.length - 1]?.untilDate);

		const calendar: CalendarDate[] = [];

		for (let currentDate = START_DATE; currentDate < lastDate; ) {
			const rate = rates.find((a) => a.fromDate <= currentDate && a.untilDate >= currentDate);
			const availability = nextpaxListing.calendar.find((a) => a.date === currentDate);

			const arrivalAllowed = Boolean(availability?.restrictions?.arrivalAllowed);
			const departureAllowed = Boolean(availability?.restrictions?.departureAllowed);

			calendar.push({
				date: currentDate,
				blocked: !availability?.quantity,
				source: 'nextpax',
				minStay: availability?.restrictions?.minStay || rate?.minStay,
				maxStay: availability?.restrictions?.maxStay || rate?.maxStay,
				price: (rate?.baseAmount || 0) / 100,
				notes: [],
				checkInAllowed: arrivalAllowed,
				checkOutAllowed: departureAllowed,
			});

			currentDate = nextDate(currentDate);
		}

		listing.defaultCalendarDate = this.listingCalendarService.createDefaultCalendarDate(calendar);

		listing.calendar = this.listingCalendarService.removeDefaultsFromCalendar(
			listing.defaultCalendarDate,
			calendar,
		);
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   nextpaxListing: NextpaxListing
	 *   mappings: NextpaxMappings
	 * Output: Promise<Listing>
	 */
	async mapNextpaxListingToDBListing(
		partner: Partner,
		nextpaxListing: NextpaxListing,
		mappings: NextpaxMappings,
	): Promise<Listing> {
		this.logger.debug(_.omit(nextpaxListing, ['calendar']), 'NextpaxListing');
		const host = await this.userService.findById(partner.host as MongoId);
		const listing = new Listing({
			host: host._id, // Assign appropriate value if available
			hostId: host.oldAccountId,
			bookingType: ListingBookingType.Inquiry,
			timezone: 'UTC',
			lastStatusUpdate: new Date(), // Set to current date or appropriate value
			provider: 'nextpax',
			providerType: 'pms',
			roomType: 'unknown',
			fromPrice: 0,
			bookingDurationType: 'nightly',
			instantBookingTier: null,
			requestBookingTier: null, // Set appropriately if available
			futureBookingMonths: 12, // Default value, adjust if necessary
			timezoneOffset: new Date().getTimezoneOffset(), // Adjust as necessary
			lastAvailabilityUpdate: new Date(), // Set to current date or appropriate value
			cicoTimes: {
				checkInEnd: getSecondsFromTime(partner.externalData?.checkInOutTimes?.checkInUntil || '00:00'),
				checkInStart: getSecondsFromTime(partner.externalData?.checkInOutTimes?.checkInFrom || '00:00'),
				checkOut: getSecondsFromTime(partner.externalData?.checkInOutTimes?.checkOutUntil || '00:00'),
			},

			bedrooms: nextpaxListing.subrooms
				?.filter(
					(subroom) => ['GBD', 'CBD', 'BBA', 'BED', 'LBD', 'IBD'].includes(subroom.typeCode),
					// ['BED'].includes(subroom.typeCode),
				)
				?.map(
					(listingBedType) =>
						new Bedroom({
							count: 1,
							type: mappings.propertySubrooms?.find(
								(propertySubroom) => propertySubroom.typeCode === listingBedType.typeCode,
							)?.name?.en,
							name: listingBedType.sequenceNumber + '',
							// beds: listingBedType.items?.map(
							// 	(item) =>
							// 		new Bed({
							// 			type: mappings.subroomItems.find(
							// 				(subroomItem) => subroomItem.typeCode === item.itemCode,
							// 			)?.name?.en,
							// 			count: item.itemCount,
							// 		}),
							// ),
							// bedCount: listingBedType.items?.reduce((acc, item) => acc + item.itemCount, 0),
						}),
				),
			bathrooms: nextpaxListing.subrooms
				?.filter((subroom) => ['BAT'].includes(subroom.typeCode))
				?.map(() => new Bathroom({ type: 'full-bathroom', name: 'Full Bathroom', count: 1 })),
			content: {
				amenities: [], // Map from listingAmenities if available
				bathrooms:
					nextpaxListing.subrooms
						?.filter((subroom) =>
							// ['BAT', 'HBA', 'TUR', 'OUB', 'BBA'].includes(subroom.typeCode),
							['BAT'].includes(subroom.typeCode),
						)
						?.map((subroom) => subroom.items?.length || 1)
						?.reduce((a, b) => a + b, 0) || 0,
				bedrooms:
					nextpaxListing.subrooms
						?.filter(
							(subroom) => ['GBD', 'CBD', 'BBA', 'BED', 'LBD', 'IBD'].includes(subroom.typeCode),
							// ['BED'].includes(subroom.typeCode),
						)
						?.map((subroom) => subroom.items?.length || 1)
						?.reduce((a, b) => a + b, 0) || 0,
				bedsAirMattress: 0, // Set if available
				bedsBunk: 0, // Set if available
				bedsDouble: 0, // Set if available
				bedsKing: 0, // Set if available
				bedsQueen: 0, // Set if available
				bedsSofa: 0, // Set if available
				bedsTwin: 0, // Set if available
				childrenOk: 'unknown', // Set appropriately if available
				description: nextpaxListing.descriptions?.map((desc) => desc.text)?.join('<br><br>'),
				handicapAccessible: false, // Default or based on actual data
				kitchen: '', // Set if available
				licenseCategories: {}, // Set if available
				licenses: [], // Set if available
				sleepingArrangements:
					nextpaxListing.subrooms
						?.filter(
							(subroom) => ['GBD', 'CBD', 'BBA', 'BED', 'LBD', 'IBD'].includes(subroom.typeCode),
							// ['BED'].includes(subroom.typeCode),
						)
						?.map((listingBedType) => ({
							count: listingBedType.items?.length || 0,
							type: mappings.propertySubrooms?.find(
								(propertySubroom) => propertySubroom.typeCode === listingBedType.typeCode,
							)?.name?.en,
						})) || [],
				location: {
					address: {
						city: nextpaxListing.general.city,
						country: nextpaxListing.general.countryCode,
						postalCode: nextpaxListing.general.postalCode,
						province: nextpaxListing.general.state,
						streetAddress: nextpaxListing.general.address,
						streetAddress2: '', // Set if available
						description: '', // Set if available
					},
					geoCode: {
						lat: nextpaxListing.general.latitude,
						lng: nextpaxListing.general.longitude,
					},
				},
				petsAllowed: nextpaxListing.general.maxPets > 0,
				photos:
					nextpaxListing.images?.map((image) => ({
						dataType: null,
						height: 0, // Set if available
						order: image.displayPriority,
						photoId: null,
						status: '', // Set if available
						statusTokenId: '', // Set if available
						tags: [], // Set if available
						timestamp: new Date(), // Set if available
						title: mappings.propertyImages?.find(
							(propertyImage) => propertyImage.typeCode === image.typeCode,
						)?.name?.en,
						url: image.url,
						width: 0, // Set if available
					})) || [],
				pool: false, // Default or based on actual data
				propertyType: mappings.propertyTypes?.find(
					(propertyType) => propertyType.typeCode == nextpaxListing.general.typeCode,
				)?.name?.en, // Adjust as necessary
				roomConfigurations: [], // Map if available
				sleepMax: nextpaxListing.general.maxOccupancy,
				sleepMin: nextpaxListing.general.minOccupancy,
				smokingAllowed: false, // Default or based on actual data
				specialTerms: '', // Set if available
				squareFeet: 0, // Convert square meters to square feet
				timezone: null, // Set if necessary
				title: nextpaxListing.general.name,
				view: '', // Set if available
			},
			created: new Date(), // Set to current date or appropriate value
			calendar: [], // Populate if necessary
			customRates: [], // Populate if necessary
			feeSchedules: [], // Populate if necessary
			level: 'key', // Set if available
			listingId: nextpaxListing.id.toString(),
			policies: [], // Populate if necessary
			defaultCalendarDate: {
				price: 0,
				checkInAllowed: true,
				checkOutAllowed: true,
				bookingLeadHours: 0,
				currency: 'USD',
				minStay: 1,
				maxStay: 365,
				notes: [],
			},
			price: {
				baseMinstay: 1,
				baseMonthlyPrice: 0, // Adjust as necessary
				baseWeekdayPrice: 0, // Adjust as necessary
				baseWeekendPrice: 0, // Adjust as necessary
				baseWeeklyPrice: 0, // Adjust as necessary
				blockCalendar: 0, // Default or based on actual data
				bookingLeadHours: 0, // Default or based on actual data
				cleaningFee: 0,
				currency: 'USD',
				depositPercent: 0, // Default or based on actual data
				nightlyTax: 0,
				other: 0, // Default or based on actual data
				serviceFeePercent: 0, // Default or based on actual data
				taxPercent: 0,
			},
			pricePeriods: [], // Populate if necessary
			repconfig: {}, // Populate if necessary
			reviews: [], // Populate if necessary
			reviewsSummary: {
				avgRating: 0,
				numReviews: 0, // Set based on available data
			},
			status: {
				bookable: true, // Default or based on actual data
				open: true, // Default or based on actual data
				published: true, // Default or based on actual data
			},
			units: null, // Set if necessary
			updated: new Date(), // Set to current date or appropriate value
			urlAlias: '', // Set if available
			searchScore: 0, // Default or based on actual data
			lastChangeAt: new Date(), // Set to current date or appropriate value
			lastChangeType: '', // Set if available
			schemaUpdated: true,
			location: [nextpaxListing.general?.longitude, nextpaxListing.general?.latitude],
			tags: [], // Set if available,
			externalParentId: nextpaxListing.parentId ? nextpaxListing.parentId + '' : null,
			classification: nextpaxListing.classification,
			statusHistory: [
				{
					bookable: true, // Default or based on actual data
					open: true, // Default or based on actual data
					published: true, // Default or based on actual data
					createdAt: new Date(), // Set to current date or appropriate value
				},
			], // Populate if necessary
			amenities: nextpaxListing.amenities
				?.map((amenity) => NextPaxAmenities.find((a) => a.amenityCode === amenity.typeCode)?.stayAmenity)
				?.filter(Boolean), // Populate from listingAmenities if available
			customAmenities: nextpaxListing.amenities
				?.map((amenity) => NextPaxAmenities.find((a) => a.amenityCode === amenity.typeCode))
				?.filter((amenity) => amenity?.stayAmenity)
				?.map((amenity) => ({
					key: _.kebabCase(amenity.name.en),
					name: amenity.name.en,
					details: [],
				})), // Populate if available
			aggregatorAmenities: nextpaxListing.amenities, // Populate if available
			aggregatorPolicies: nextpaxListing.policies,
			messageHost: false, // Default or based on actual data
			migration: {
				bedrooms: true,
				bathrooms: true,
				cancellationPolicy: true,
				useStayCancellationPolicy: true,
				additionalRules: true,
				eventsAndParties: true,
			},
		});

		this.parseCalendar(nextpaxListing, listing);
		listing.fromPrice = this.listingFromPriceMigrationService.generateFromPrice(listing);
		this.parseFeesAndDiscounts(nextpaxListing, listing, mappings);
		return listing;
	}
}
