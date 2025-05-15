import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { UserService } from '@/user/user.service';
import { ListingCalendarService } from '@/inventory/listing/services/listing-calendar.service';
import { Partner } from '@/aggregator_manager/partner/partner.schema';
import {
	Amenity,
	Bathroom,
	Bedroom,
	CalendarDate,
	Listing,
	ListingBookingType,
} from '@/inventory/listing/listing.schema';
import { RUCalendar, RUListing, RUPricing } from './rentals-united.types';
import { getSecondsFromTime } from '@/core/utils';
import { RU_AMENITIES_MAP } from './mappings/amenities';
import { getAmenityBySlug } from '@/constants/amenities-new';
import { nextDate } from '@/core/dayjs';
import dayjs from '@/core/dayjs';
import { MongoId } from '@/core/types';
import { ListingFromPriceMigrationService } from '@/migration/services/listings-from-price.migration';
import { RU_ROOM_AMENITIES_MAP } from './mappings/room-amenities';
import { RentalsUnitedChangeOver } from './rentals-united.service';

/**
 * Service class for parsing Rentals United data formats.
 * Provides specialized functionality for transforming Rentals United's
 * property data format into the platform's internal data model.
 * Handles complex XML data parsing, property mapping, and data
 * normalization while ensuring accuracy and completeness.
 */
@Injectable()
export class RentalsUnitedParserService {
	readonly logger = new AppLogger(RentalsUnitedParserService.name);

	constructor(
		private readonly listingCalendarService: ListingCalendarService,
		private readonly userService: UserService,
		private readonly listingFromPriceMigrationService: ListingFromPriceMigrationService,
	) {}

	/**
	 * Input: ruListing: RUListing
	 * Output: CalendarDate[]
	 */
	parseCalendar(ruListing: RUListing) {
		const ruCalendar = (ruListing.calendar || ([] as RUCalendar[])).sort((a, b) =>
			dayjs(a.date).isBefore(dayjs(b.date)) ? -1 : 1,
		);
		const ruPricing = (ruListing.pricing || ([] as RUPricing[])).sort((a, b) =>
			dayjs(a.dateFrom).isBefore(dayjs(b.dateFrom)) ? -1 : 1,
		);

		const startDate = ruCalendar[0]?.date;
		const lastDate = ruCalendar[ruCalendar.length - 1]?.date;
		if (!startDate || !lastDate) return [];

		const calendar: CalendarDate[] = [];

		for (let currentDate = startDate, i = 0; currentDate <= lastDate; i++) {
			const blocked = ruCalendar?.[i].isBlocked !== 'false';
			const minStay = parseInt(ruCalendar?.[i].minStay || '1');
			const maxStay = parseInt(ruCalendar?.[i].maxStay || '365');
			const changeover = ruCalendar?.[i].changeover;

			const pricing = ruPricing.find(
				(p) =>
					(dayjs(p.dateFrom).isBefore(dayjs(currentDate), 'day') ||
						dayjs(p.dateFrom).isSame(dayjs(currentDate), 'day')) &&
					(dayjs(p.dateTo).isAfter(dayjs(currentDate), 'day') ||
						dayjs(p.dateTo).isSame(dayjs(currentDate), 'day')),
			);

			const price = pricing?.price ? parseFloat(pricing.price) : undefined;

			calendar.push({
				date: currentDate,
				blocked,
				source: 'rentals_united',
				minStay,
				maxStay,
				price,
				checkInAllowed:
					changeover == RentalsUnitedChangeOver.CheckIn || changeover == RentalsUnitedChangeOver.Both,
				checkOutAllowed:
					changeover == RentalsUnitedChangeOver.CheckOut || changeover == RentalsUnitedChangeOver.Both,
			});

			currentDate = nextDate(currentDate);
		}

		return calendar;
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   ruListing: RUListing
	 * Output: Promise<Listing>
	 */
	async mapRUListingToDBListing(partner: Partner, ruListing: RUListing) {
		const host = await this.userService.findById(partner.host as MongoId);

		const listing = new Listing({
			host: host._id, // Assign appropriate value if available
			hostId: host.oldAccountId,
			provider: 'rentals_united',
			listingId: ruListing.id[''],
			bookingType: ListingBookingType.Inquiry,
			timezone: 'UTC',
			lastStatusUpdate: new Date(),
			providerType: 'pms',
			bookingDurationType: 'nightly',
			bedrooms: ruListing.details.compositionRoomsAmenities.compositionRoomAmenities
				.filter((c) => c.compositionRoomId == '257')
				.map((c) => {
					return new Bedroom({
						count: 1,
						amenities:
							c.amenities?.map?.((amenity) => {
								const mappedAmenity = RU_ROOM_AMENITIES_MAP.find(
									(r) => r.CompositionRoomID === '257',
								)?.Amenity.find((a) => a.AmenityID == amenity?.['']);
								return new Amenity({
									...getAmenityBySlug(mappedAmenity?.slug, mappedAmenity?.name),
									source: 'rentals_united',
									sourceId: amenity[''],
									description: '',
									access: 'public',
									paid: false,
								});
							}) || [],
					});
				}),
			bathrooms: ruListing.details.compositionRoomsAmenities.compositionRoomAmenities
				.filter((c) => c.compositionRoomId == '81')
				.map((c) => {
					return new Bathroom({
						count: 1,
						amenities:
							c.amenities?.map?.((amenity) => {
								const mappedAmenity = RU_ROOM_AMENITIES_MAP.find(
									(r) => r.CompositionRoomID === '81',
								)?.Amenity.find((a) => a.AmenityID == amenity?.['']);
								return new Amenity({
									...getAmenityBySlug(mappedAmenity?.slug, mappedAmenity?.name),
									source: 'rentals_united',
									sourceId: amenity[''],
									description: '',
									access: 'public',
									paid: false,
								});
							}) || [],
					});
				}),
			cicoTimes: {
				checkInStart: getSecondsFromTime(ruListing.details.checkInOut.checkInFrom || '00:00'),
				checkInEnd: getSecondsFromTime(ruListing.details.checkInOut.checkInTo || '00:00'),
				checkOut: getSecondsFromTime(ruListing.details.checkInOut.checkOutUntil || '00:00'),
			},
			status: {
				bookable: true, // Default or based on actual data
				open: true, // Default or based on actual data
				published: true, // Default or based on actual data
			},
			location: [
				parseFloat(ruListing.details.coordinates.longitude),
				parseFloat(ruListing.details.coordinates.latitude),
			],
			statusHistory: [
				{
					bookable: true, // Default or based on actual data
					open: true, // Default or based on actual data
					published: true, // Default or based on actual data
					createdAt: new Date(), // Set to current date or appropriate value
				},
			],
			amenitiesV4: ruListing.details.amenities.map((amenity) => {
				const ruAmenity = partner.memory.amenities.find((a) => a.amenityId == amenity['']);
				const mappedAmenitySlug = RU_AMENITIES_MAP.find((a) => a.id == amenity?.[''])?.slug;
				return new Amenity({
					...getAmenityBySlug(mappedAmenitySlug, ruAmenity?.['']),
					source: 'rentals_united',
					sourceId: amenity[''],
					description: '',
					access: 'public',
					paid: false,
				});
			}),
			content: {
				title: ruListing.name,
				photos: ruListing.details.images.map((image) => ({
					dataType: null,
					height: 0,
					order: 0,
					photoId: null,
					status: 'active',
					statusTokenId: '',
					tags: [],
					timestamp: new Date(),
					title: '',
					url: image[''],
					width: 0,
				})),
				description: ruListing.details.descriptions
					.map(
						(description) =>
							`${description.text}${description.houseRules ? `\n\nHouse Rules:\n${description.houseRules}` : ''}`,
					)
					.join('\n\n'),
				amenities: [],
				bathrooms: 0,
				bedrooms: 0,
				bedsAirMattress: 0,
				bedsBunk: 0,
				bedsDouble: 0,
				bedsKing: 0,
				bedsQueen: 0,
				sleepMax: parseInt(ruListing.details.standardGuests || '2'),
				bedsSofa: 0,
				bedsTwin: 0,
				childrenOk: '',
				handicapAccessible: false,
				kitchen: '',
				licenseCategories: undefined,
				licenses: [],
				location: {
					address: {
						postalCode: ruListing.details.zipCode,
						streetAddress: ruListing.details.street,
						streetAddress2: `${ruListing.details.floor}`,
						city: ruListing.details.detailedLocation.city,
						country: ruListing.details.detailedLocation.country,
						province: ruListing.details.detailedLocation.region,
					},
					geoCode: {
						lat: parseFloat(ruListing.details.coordinates.latitude),
						lng: parseFloat(ruListing.details.coordinates.longitude),
					},
				},
				petsAllowed: false,
				pool: false,
				propertyType: '',
				roomConfigurations: [],
				smokingAllowed: false,
				specialTerms: '',
				squareFeet: 0,
				timezone: null,
				view: '',
			},
			useStayCancellationPolicy: false,
			cancellationPolicy: ruListing.details.cancellationPolicies
				.map(
					(cancellationPolicy) =>
						`${parseFloat(cancellationPolicy[''])}% of the total booking amount will be charged on cancellation.\nValid From: ${cancellationPolicy['validFrom']} to ${cancellationPolicy['validTo']} days before arrival`,
				)
				.join('\n\n'),
			migration: {
				bedrooms: true,
				bathrooms: true,
				cancellationPolicy: true,
				useStayCancellationPolicy: true,
				additionalRules: true,
				eventsAndParties: true,
			},
			ownerEmail: ruListing.owner?.email,
			ownerPhone: ruListing.owner?.phone,
			ownerFirstName: ruListing.owner?.firstName,
			ownerLastName: ruListing.owner?.surName,
			ownerCompany: ruListing.owner?.companyName,
		});
		const calendar = this.parseCalendar(ruListing);
		listing.defaultCalendarDate = this.listingCalendarService.createDefaultCalendarDate(calendar);

		listing.calendar = this.listingCalendarService.removeDefaultsFromCalendar(
			listing.defaultCalendarDate,
			calendar,
		);

		listing.fromPrice = this.listingFromPriceMigrationService.generateFromPrice(listing);

		return listing;
	}
}
