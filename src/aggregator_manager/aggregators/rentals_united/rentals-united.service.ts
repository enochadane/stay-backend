/* eslint-disable @typescript-eslint/no-unused-vars */
import { Injectable } from '@nestjs/common';
import { AggregatorService } from '../aggregator.service';
import { Axios } from 'axios';
import { Booking } from '@/booking/booking.schema';
import { CalendarDate, Listing } from '@/inventory/listing/listing.schema';
import { CreateQuoteDto } from '@/quote/dto/quote.dto';
import { Quote } from '@/quote/quote.schema';
import { AppLogger } from '@/app.logger';
import { Partner } from '../../partner/partner.schema';
import { ConfigService } from '@nestjs/config';
import { StayappQuoteService } from '@/quote/stayapp-quote.service';
import { UserService } from '@/user/user.service';
import { RentalsUnitedParserService } from './rentals-united-parser.service';
import { BusinessError } from '@/common/business-error';
import { toXML } from 'jstoxml';
import { getFirstOfAllFields, parseResponse } from '@/core/utils';
import { RUListing, RUListingDetails } from './rentals-united.types';
import dayjs from '@/core/dayjs';
import { Inquiry } from '@/inquiry/inquiry.schema';
import { User } from '@/user/user.schema';
import { Guest } from '@/guest/guest.schema';
import { SendEmailOptions } from '@/email/email.service';
import _ from 'lodash';
import { EmailData } from '@/nest-auth';

export enum RentalsUnitedChangeType {
	PropertyCalendar = 'PropertyCalendar',
	PropertyMinStay = 'PropertyMinStay',
	PropertyChangeover = 'PropertyChangeover',
	PropertyStaticDetails = 'PropertyStaticDetails',
	PropertyAvailability = 'PropertyAvailability',
	PropertyPrice = 'PropertyPrice',
}

export enum RentalsUnitedChangeOver {
	CheckIn = 1,
	CheckOut = 2,
	None = 3,
	Both = 4,
}

export interface RentalsUnitedChangeQuery {
	ChangeId: string;
	DateFrom?: string;
	DateTo?: string;
	PropertyId?: string;
	Publisher?: string;
	Type: RentalsUnitedChangeType;
}

/**
 * Service class for managing Rentals United integration.
 * Extends AggregatorService to provide specialized functionality
 * for synchronizing with Rentals United's channel manager.
 * Handles property data import, availability management, and
 * booking operations while maintaining data consistency across
 * multiple distribution channels and platforms.
 */
@Injectable()
export class RentalsUnitedService extends AggregatorService {
	name = 'rentals_united';
	secretKeys = ['password'];

	readonly logger = new AppLogger(RentalsUnitedService.name);
	axios: Axios;

	constructor(
		private readonly configService: ConfigService,
		private readonly rentalsUnitedParserService: RentalsUnitedParserService,
		private readonly stayappQuoteService: StayappQuoteService,
		readonly userService: UserService,
	) {
		super(userService);
		this.axios = new Axios({
			baseURL: this.configService.get('RENTALS_UNITED_API_URL'),
		});
	}

	/**
	 * Input: none
	 * Output: Promise<void>
	 */
	async init() {
		this.logger.debug('Initializing Rentals United service');
	}

	/**
	 * Input: partner: Partner
	 * Output: Promise<{ UserName: string; Password: string }>
	 */
	async getAuth(partner: Partner) {
		const { secrets, auth } = partner.memory || {};
		if (auth) return auth;

		if (!secrets?.password) {
			throw new BusinessError('BAD_REQUEST', `password is required`);
		}
		partner.memory.auth = {
			UserName: partner.accountId,
			Password: secrets.password,
		};
		return partner.memory.auth;
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   query?: { offset?: number }
	 * Output: Promise<{ listings: Listing[]; total: number; offset?: number }>
	 */
	async getListings(
		partner: Partner,
		query?: { offset?: number },
	): Promise<{ listings: Listing[]; total: number; offset?: number }> {
		const requestBody = toXML({
			Pull_ListProp_RQ: {
				Authentication: await this.getAuth(partner),
				IncludeNLA: true,
			},
		});
		const response = await parseResponse(this.axios.post('', requestBody));
		const ruListings: RUListing[] = getFirstOfAllFields(response?.pullListPropRs?.properties?.[0]?.property, []);

		const listings: Listing[] = [];
		if (!partner.memory?.amenities?.length) {
			partner.memory = partner.memory || {};
			partner.memory.amenities = await this.listAmenities(partner);
		}

		if (!partner.memory?.bedrooms?.length) {
			partner.memory = partner.memory || {};
			partner.memory.bedrooms = await this.listBedrooms(partner);
		}

		for (const ruListing of ruListings) {
			ruListing.details = await this.getListingDetails(partner, ruListing.id['']);
			ruListing.calendar = await this.getCalendar(partner, ruListing.id['']);
			ruListing.pricing = await this.getPricing(partner, ruListing.id['']);
			ruListing.owner = await this.getOwnerDetails(partner, ruListing.ownerId);
			const listing = await this.rentalsUnitedParserService.mapRUListingToDBListing(partner, ruListing);

			listings.push(listing);
		}

		// await fs.promises.writeFile('ru-listings.json', JSON.stringify(ruListings, null, 4));

		return {
			listings: listings,
			total: response.total,
			offset: response.offset,
		};
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   listingId: string
	 * Output: Promise<RUListingDetails>
	 */
	async getListingDetails(partner: Partner, listingId: string) {
		const requestBody = toXML({
			Pull_ListSpecProp_RQ: {
				Authentication: await this.getAuth(partner),
				PropertyID: listingId,
			},
		});
		const response = await parseResponse(this.axios.post('', requestBody));
		const ruListingDetails: RUListingDetails = getFirstOfAllFields(response?.pullListSpecPropRs?.property?.[0], [
			'compositionRooms.compositionRoomId',
			'compositionRoomsAmenities.compositionRoomAmenities',
			'compositionRoomsAmenities.compositionRoomAmenities.amenities.amenity',
			'amenities.amenity',
			'images.image',
			'imageCaptions.imageCaption',
			'imageSecondaryTypes.imageSecondaryType',
			'paymentMethods.paymentMethod',
			'termsAndConditionsLinks.termsAndConditionsLink',
			'cancellationPolicies.cancellationPolicy',
			'descriptions.description',
			'additionalFees.additionalFee',
			'chargeProfiles.chargeProfile',
		]);

		const locationDetails = await this.getLocationDetails(partner, ruListingDetails.detailedLocationId['']);

		ruListingDetails.detailedLocation = locationDetails;
		return ruListingDetails;
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   locationId: string
	 * Output: Promise<any>
	 */
	async getLocationDetails(partner: Partner, locationId: string) {
		const requestBody = toXML({
			Pull_GetLocationDetails_RQ: {
				Authentication: await this.getAuth(partner),
				LocationID: locationId,
			},
		});
		const response = await parseResponse(this.axios.post('', requestBody));
		const locationsRows = getFirstOfAllFields(response.pullGetLocationDetailsRs.locations[0].location);
		return {
			continent: locationsRows.find((row) => row.locationTypeId == 1)?.[''],
			country: locationsRows.find((row) => row.locationTypeId == 2)?.[''],
			region: locationsRows.find((row) => row.locationTypeId == 3)?.[''],
			city: locationsRows.find((row) => row.locationTypeId == 4)?.[''],
			district: locationsRows.find((row) => row.locationTypeId == 5)?.[''],
			worldWide: locationsRows.find((row) => row.locationTypeId == 6)?.[''],
		};
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   externalId: string
	 *   dateFrom?: Date | string
	 *   dateTo?: Date | string
	 * Output: Promise<any>
	 */
	async getPricing(partner: Partner, externalId: string, dateFrom?: Date | string, dateTo?: Date | string) {
		const requestBody = toXML({
			Pull_ListPropertyPrices_RQ: {
				Authentication: await this.getAuth(partner),
				PropertyID: externalId,
				DateFrom: dayjs(dateFrom).startOf('day').format('YYYY-MM-DD'),
				DateTo: dateTo
					? dayjs(dateTo).endOf('day').format('YYYY-MM-DD')
					: dayjs().add(1, 'year').endOf('day').format('YYYY-MM-DD'),
				PricingModelMode: 0,
			},
		});
		const response = await parseResponse(this.axios.post('', requestBody));
		return getFirstOfAllFields(response.pullListPropertyPricesRs.prices[0].season, ['']);
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   externalId: string
	 * Output: Promise<any>
	 */
	async getReviews(partner: Partner, externalId: string) {
		throw new Error('Method not implemented.');
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   externalId: string
	 * Output: Promise<any>
	 */
	async getListingContent(partner: Partner, externalId: string) {
		throw new Error('Method not implemented.');
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   externalId: string
	 *   dateFrom?: Date | string
	 *   dateTo?: Date | string
	 * Output: Promise<CalendarDate[]>
	 */
	async getCalendar(partner: Partner, externalId: string, dateFrom?: Date | string, dateTo?: Date | string) {
		const requestBody = toXML({
			Pull_ListPropertyAvailabilityCalendar_RQ: {
				Authentication: await this.getAuth(partner),
				PropertyID: externalId,
				DateFrom: dayjs(dateFrom).startOf('day').format('YYYY-MM-DD'),
				DateTo: dateTo
					? dayjs(dateTo).endOf('day').format('YYYY-MM-DD')
					: dayjs().add(1, 'year').endOf('day').format('YYYY-MM-DD'),
			},
		});
		const response = await parseResponse(this.axios.post('', requestBody));
		return getFirstOfAllFields(response.pullListPropertyAvailabilityCalendarRs.propertyCalendar[0].calDay);
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   externalId: string
	 *   dateFrom?: Date | string
	 *   dateTo?: Date | string
	 * Output: Promise<any>
	 */
	async getMinStay(partner: Partner, externalId: string, dateFrom?: Date | string, dateTo?: Date | string) {
		const requestBody = toXML({
			Pull_ListPropertyMinStay_RQ: {
				Authentication: await this.getAuth(partner),
				PropertyID: externalId,
				DateFrom: dayjs(dateFrom).startOf('day').format('YYYY-MM-DD'),
				DateTo: dateTo
					? dayjs(dateTo).endOf('day').format('YYYY-MM-DD')
					: dayjs().add(1, 'year').endOf('day').format('YYYY-MM-DD'),
			},
		});
		const response = await parseResponse(this.axios.post('', requestBody));
		return getFirstOfAllFields(response.pullListPropertyMinStayRs.propertyMinStay);
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   ownerId: string
	 * Output: Promise<any>
	 */
	async getOwnerDetails(partner: Partner, ownerId: string) {
		const requestBody = toXML({
			Pull_GetOwnerDetails_RQ: {
				Authentication: await this.getAuth(partner),
				OwnerID: ownerId,
			},
		});
		const response = await parseResponse(this.axios.post('', requestBody));
		return getFirstOfAllFields(response.pullGetOwnerDetailsRs.owner[0]);
	}

	/**
	 * Input: partner: Partner
	 * Output: Promise<any[]>
	 */
	async listAmenities(partner: Partner) {
		const requestBody = toXML({
			Pull_ListAmenities_RQ: {
				Authentication: await this.getAuth(partner),
			},
		});
		const response = await parseResponse(this.axios.post('', requestBody));
		const amenities = getFirstOfAllFields(response.pullListAmenitiesRs.amenities[0].amenity);
		return amenities;
	}

	/**
	 * Input: partner: Partner
	 * Output: Promise<any[]>
	 */
	async listBedrooms(partner: Partner) {
		const requestBody = toXML({
			Pull_ListPropTypes_RQ: {
				Authentication: await this.getAuth(partner),
			},
		});
		const response = await parseResponse(this.axios.post('', requestBody));
		const amenities = getFirstOfAllFields(response.pullListPropTypesRs.propertyTypes[0].propertyType);
		return amenities;
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   listing: Listing
	 *   quoteDto: CreateQuoteDto
	 * Output: Promise<Quote>
	 */
	async fetchQuote(partner: Partner, listing: Listing, quoteDto: CreateQuoteDto): Promise<Quote> {
		throw new Error('Method not implemented.');
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   booking: Booking
	 * Output: Promise<any>
	 */
	async createReservation(partner: Partner, booking: Booking): Promise<any> {
		throw new Error('Method not implemented.');
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   reservationId: string
	 * Output: Promise<void>
	 */
	async cancelReservation(partner: Partner, reservationId: string): Promise<void> {
		throw new Error('Method not implemented.');
	}

	/**
	 * Input: partner: Partner
	 * Output: Promise<any>
	 */
	async getPartnerExternalData(partner: Partner) {
		return {};
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   inquiry: Inquiry
	 *   listing: Listing
	 *   user: User | Guest
	 *   host: User
	 *   emailOptions: SendEmailOptions
	 * Output: Promise<SendEmailOptions>
	 */
	async preSendInquiryEmailToHost(
		partner: Partner,
		inquiry: Inquiry,
		listing: Listing,
		user: User | Guest,
		host: User,
		emailOptions: SendEmailOptions,
	): Promise<SendEmailOptions> {
		const bcc = emailOptions.bcc as string | string[];
		if (bcc) {
			emailOptions.bcc = [...(_.isArray(bcc) ? bcc : [bcc]), listing.ownerEmail] as EmailData[];
		} else {
			emailOptions.bcc = [listing.ownerEmail] as EmailData[];
		}
		host.firstName = listing.ownerFirstName || host.firstName;
		host.lastName = listing.ownerLastName || host.lastName;
		host.email = listing.ownerEmail || host.email;
		host.phone = {
			number: listing.ownerPhone || host.phone?.number,
		};
		return emailOptions;
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   listing: Listing
	 *   status: number
	 *   description: string
	 * Output: Promise<void>
	 */
	async pushPropertyStatus(partner: Partner, listing: Listing, status: number, description: string) {
		const requestBody = toXML({
			Push_PutPropertyExternalListing_RQ: {
				Authentication: await this.getAuth(partner),
				Properties: [
					{
						_name: 'Property',
						_attrs: { ID: listing.listingId },
						_content: {
							Url: this.configService.get('CLIENT_URL') + '/property/' + listing._id.toString(),
							Status: status,
							Description: description,
						},
					},
				],
			},
		});
		this.logger.debug('Push property status request', requestBody);
		const response = await parseResponse(this.axios.post('', requestBody));
		this.logger.debug('Push property status response', response);
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   listing: Listing
	 * Output: Promise<void>
	 */
	async postCreateListing(partner: Partner, listing: Listing) {
		await this.pushPropertyStatus(partner, listing, 1, 'Online');
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   listing: Listing
	 * Output: Promise<void>
	 */
	async preDeleteListing(partner: Partner, listing: Listing) {
		await this.pushPropertyStatus(partner, listing, 0, 'Offline');
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   propertyId: string
	 *   dateFrom?: Date | string
	 *   dateTo?: Date | string
	 * Output: Promise<CalendarDate[]>
	 */
	async getAvailabilityChanges(
		partner: Partner,
		propertyId: string,
		dateFrom?: Date | string,
		dateTo?: Date | string,
	) {
		const ruCalendar = await this.getCalendar(partner, propertyId, dateFrom, dateTo);
		const pricing = await this.getPricing(partner, propertyId, dateFrom, dateTo);

		const ruListing: RUListing = {
			id: {
				'': propertyId,
			},
			calendar: ruCalendar,
			pricing,
		} as RUListing;

		const calendar = this.rentalsUnitedParserService.parseCalendar(ruListing);

		return calendar;
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   propertyId: string
	 *   dateFrom?: Date | string
	 *   dateTo?: Date | string
	 * Output: Promise<CalendarDate[]>
	 */
	async getMinStayChanges(partner: Partner, propertyId: string, dateFrom?: Date | string, dateTo?: Date | string) {
		const ruMinStays = await this.getMinStay(partner, propertyId, dateFrom, dateTo);

		const ruListing: RUListing = {
			id: {
				'': propertyId,
			},
			calendar: ruMinStays.flatMap((ruMinStay) => {
				const startDate = dayjs(ruMinStay?.minStay?.dateFrom).startOf('day');
				const endDate = dayjs(ruMinStay?.minStay?.dateTo).endOf('day');
				const calendarDates: CalendarDate[] = [];
				for (let date = startDate; date.isBefore(endDate); date = date.add(1, 'day')) {
					calendarDates.push({
						blocked: false,
						date: date.format('YYYY-MM-DD'),
						minStay: ruMinStay?.minStay?.[''],
					});
				}
				return calendarDates;
			}),
		} as RUListing;

		const calendar = this.rentalsUnitedParserService.parseCalendar(ruListing);

		return calendar;
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   propertyId: string
	 * Output: Promise<Partial<Listing>>
	 */
	async getStaticDetailsChanges(partner: Partner, propertyId: string) {
		if (!partner.memory?.amenities?.length) {
			partner.memory = partner.memory || {};
			partner.memory.amenities = await this.listAmenities(partner);
		}

		if (!partner.memory?.bedrooms?.length) {
			partner.memory = partner.memory || {};
			partner.memory.bedrooms = await this.listBedrooms(partner);
		}
		const ruListingDetails = await this.getListingDetails(partner, propertyId);
		const ownerDetails = await this.getOwnerDetails(partner, ruListingDetails.ownerId);
		const listing = await this.rentalsUnitedParserService.mapRUListingToDBListing(partner, {
			id: {
				'': propertyId,
			},
			details: ruListingDetails,
			owner: ownerDetails,
			calendar: [],
		} as RUListing);

		delete listing.fromPrice;
		delete listing.calendar;
		delete listing.defaultCalendarDate;
		return listing;
	}
}
