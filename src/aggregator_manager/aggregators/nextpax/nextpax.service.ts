/* eslint-disable @typescript-eslint/no-unused-vars */
import { Injectable } from '@nestjs/common';
import axios, { Axios, RawAxiosRequestHeaders } from 'axios';
import { AggregatorService } from '../aggregator.service';
import { Booking } from '@/booking/booking.schema';
import { Listing } from '@/inventory/listing/listing.schema';
import { CreateQuoteDto } from '@/quote/dto/quote.dto';
import { Quote } from '@/quote/quote.schema';
import { AppLogger } from '@/app.logger';
import { NextpaxParserService } from './nextpax-parser.service';
import { Partner } from '../../partner/partner.schema';
import { parseResponse } from '@/core/utils';
import { StayappQuoteService } from '@/quote/stayapp-quote.service';
import { ConfigService } from '@nestjs/config';
import { NextpaxAvailability, NextpaxListing, NextpaxPropertyPolicies, NextpaxRate } from './nextpax.types';
import { UserService } from '@/user/user.service';
import { MongoId } from '@/core/types';
import { ListingService } from '@/inventory/listing/services/listing.service';

export type NextpaxMappingItem = { name: { en: string }; typeCode: string };
export type NextpaxFeeMappingItem = { name: { en: string }; feeCode: string };
export type NextpaxTaxMappingItem = { name: { en: string }; taxCode: string };

export type NextpaxMappings = {
	propertyTypes: Array<NextpaxMappingItem>;
	propertyImages: Array<NextpaxMappingItem>;
	propertySubrooms: Array<NextpaxMappingItem>;
	subroomItems: Array<NextpaxMappingItem>;
	propertyFees: Array<NextpaxFeeMappingItem>;
	propertyChargeModes: Array<NextpaxMappingItem>;
	propertyChargeTypes: Array<NextpaxMappingItem>;
	propertyTaxes: Array<NextpaxTaxMappingItem>;
};

/**
 * Service class for managing Nextpax integration.
 * Extends AggregatorService to provide specialized functionality
 * for synchronizing with Nextpax's channel manager system.
 * Handles property data synchronization, availability updates,
 * and booking operations while ensuring data consistency across
 * multiple distribution channels.
 */
@Injectable()
export class NextpaxService extends AggregatorService {
	name = 'nextpax';
	axios: Axios;
	secretKeys = [];
	accessToken: string;
	mappings: NextpaxMappings;

	readonly logger = new AppLogger(NextpaxService.name);

	constructor(
		private readonly nextpaxParserService: NextpaxParserService,
		private readonly configService: ConfigService,
		private readonly stayappQuoteService: StayappQuoteService,
		readonly userService: UserService,
		private readonly listingService: ListingService,
	) {
		super(userService);
		this.axios = new Axios({
			...axios.defaults,
			baseURL: this.configService.get('NEXTPAX_API_URL'),
			headers: {},
		});
	}

	/**
	 * Input: none
	 * Output: Promise<void>
	 */
	async init() {
		this.logger.debug('Initializing Nextpax service');
		this.accessToken = await this.getAccessToken();
		this.mappings = await this.getMappings();
	}

	/**
	 * Input: none
	 * Output: Promise<string>
	 */
	async getAccessToken() {
		if (this.accessToken) return this.accessToken;
		const data = await parseResponse(
			this.axios.post(
				this.configService.get('NEXTPAX_AUTH_URL'),
				{
					grant_type: 'client_credentials',
					client_id: this.configService.get('NEXTPAX_CLIENT_ID'),
					client_secret: this.configService.get('NEXTPAX_CLIENT_SECRET'),
				},
				{
					headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
				},
			),
		);
		this.accessToken = data.accessToken;
		return this.accessToken;
	}

	/**
	 * Input: none
	 * Output: Promise<RawAxiosRequestHeaders>
	 */
	async getAuthHeaders(): Promise<RawAxiosRequestHeaders> {
		const accessToken = await this.getAccessToken();
		return { Authorization: `Bearer ${accessToken}` };
	}

	/**
	 * Input:
	 *   listingId: number | string
	 * Output: Promise<NextpaxRate[]>
	 */
	async getRates(listingId: number | string): Promise<NextpaxRate[]> {
		const response = await parseResponse(
			this.axios.get(`/availability/rates/${listingId}`, {
				params: {
					// 1 year from now
					untilDate: new Date(new Date().getTime() + 1000 * 60 * 60 * 24 * 365).toISOString().slice(0, 10),
				},
				headers: await this.getAuthHeaders(),
			}),
		);

		return response.data?.[0]?.rates || [];
	}

	/**
	 * Input:
	 *   listingId: number | string
	 * Output: Promise<NextpaxAvailability[]>
	 */
	async getCalendar(listingId: number | string): Promise<NextpaxAvailability[]> {
		const response = await parseResponse(
			this.axios.get(`/availability/calendars/${listingId}`, {
				params: {
					// 1 year from now
					untilDate: new Date(new Date().getTime() + 1000 * 60 * 60 * 24 * 365).toISOString().slice(0, 10),
				},
				headers: await this.getAuthHeaders(),
			}),
		);

		return response.data?.[0]?.availability || [];
	}

	/**
	 * Input:
	 *   listingId: number | string
	 * Output: Promise<NextpaxPropertyPolicies>
	 */
	async getPropertyPolicies(listingId: number | string): Promise<NextpaxPropertyPolicies> {
		const response = await parseResponse(
			this.axios.get(`/content/properties/${listingId}/policies`, {
				headers: await this.getAuthHeaders(),
			}),
		);

		return response.data;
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
		const response = await parseResponse(
			this.axios.get('/content/properties', {
				params: { limit: 10, propertyManager: partner.accountId, extras: 'all', ...query },
				headers: await this.getAuthHeaders(),
			}),
		);
		const nextpaxListings: NextpaxListing[] = response.data?.map((item) => {
			item.id = item.propertyId + '';
			return item;
		});

		const listings: Listing[] = [];
		for (const nextpaxListing of nextpaxListings) {
			const rates = await this.getRates(nextpaxListing.id);
			const calendar = await this.getCalendar(nextpaxListing.id);
			const policies = await this.getPropertyPolicies(nextpaxListing.id);
			nextpaxListing.rates = rates;
			nextpaxListing.calendar = calendar;
			nextpaxListing.policies = policies;
			const parsedListing = await this.nextpaxParserService.mapNextpaxListingToDBListing(
				partner,
				nextpaxListing,
				this.mappings,
			);
			listings.push(parsedListing);
		}

		return { listings, total: response.page.total, offset: response.page.offset };
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   propertyId: string
	 * Output: Promise<Listing>
	 */
	async getListingByPropertyId(partner: Partner, propertyId: string): Promise<Listing> {
		const response = await parseResponse(
			this.axios.get(`/content/properties/${propertyId}`, {
				params: { extras: 'all' },
				headers: await this.getAuthHeaders(),
			}),
		);
		const data = response.data?.[0];
		if (!data) return null;
		const nextpaxListing: NextpaxListing = {
			...data,
			id: data.propertyId + '',
		};
		const rates = await this.getRates(nextpaxListing.id);
		const calendar = await this.getCalendar(nextpaxListing.id);
		const policies = await this.getPropertyPolicies(nextpaxListing.id);
		nextpaxListing.rates = rates;
		nextpaxListing.calendar = calendar;
		nextpaxListing.policies = policies;
		const parsedListing = await this.nextpaxParserService.mapNextpaxListingToDBListing(
			partner,
			nextpaxListing,
			this.mappings,
		);
		return parsedListing;
	}

	/**
	 * Input: none
	 * Output: Promise<NextpaxMappings>
	 */
	async getMappings() {
		if (this.mappings) return this.mappings;
		const response = await parseResponse(
			this.axios.get('/constants/mapping-codes', {
				headers: await this.getAuthHeaders(),
			}),
		);
		this.mappings = response.data[0];
		return this.mappings;
	}

	/**
	 * Input:
	 *   partner: Partner
	 * Output: Promise<any>
	 */
	async getPartnerExternalData(partner: Partner) {
		const changes = await this.getPartnerChanges(partner, new Date(new Date().getTime() - 1000 * 60 * 60 * 24 * 1));
		this.logger.debug(changes, `Partner ${partner.accountId} has changes`);
		const response = await parseResponse(
			this.axios.get(`/content/property-managers`, {
				params: {
					propertyManager: partner.accountId,
				},
				headers: await this.getAuthHeaders(),
			}),
		);

		const policies = await this.getPartnerPolicies(partner);
		partner.externalData = {
			...response.data[0],
			policies,
		};
		return partner.externalData;
	}

	/**
	 * Input:
	 *   partner: Partner
	 * Output: Promise<any>
	 */
	async getPartnerPolicies(partner: Partner) {
		const response = await parseResponse(
			this.axios.get(`/content/property-managers/${partner.accountId}/policies`, {
				headers: await this.getAuthHeaders(),
			}),
		);
		return response.data;
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   fromTime: Date
	 * Output: Promise<any[]>
	 */
	async getPartnerChanges(partner: Partner, fromTime: Date) {
		const changes = [];
		const limit = 100;
		let offset = 0;
		while (true) {
			const response = await parseResponse(
				this.axios.get(`/content/property-manager-changes`, {
					headers: await this.getAuthHeaders(),
					params: {
						propertyManager: partner.accountId,
						fromTimestamp: fromTime.toISOString(),
						limit,
						offset,
					},
				}),
			);
			const { total } = response.page;
			changes.push(...(response.data || []));
			if (offset + limit >= total) break;
			offset += limit;
		}
		return changes;
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   fromTime: Date
	 * Output: Promise<any[]>
	 */
	async getChanges(partner: Partner, fromTime: Date) {
		const changes = [];
		const limit = 100;
		let offset = 0;
		while (true) {
			const response = await parseResponse(
				this.axios.get(`/content/property-changes`, {
					headers: await this.getAuthHeaders(),
					params: {
						propertyManager: partner.accountId,
						fromTimestamp: fromTime.toISOString(),
						limit,
						offset,
					},
				}),
			);
			const { total } = response.page;
			changes.push(...(response.data || []));
			if (offset + limit >= total) break;
			offset += limit;
		}
		return changes.map((change) => ({
			propertyId: change.propertyId + '',
			changes: change.changes.map((change) => change.change),
		}));
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   listing: Listing
	 * Output: Promise<void>
	 */
	async postChannelPropertyInfo(partner: Partner, listing: Listing) {
		const channelPropertyId = (listing._id || listing.id) + '';
		const response = await parseResponse(
			this.axios.post(
				`/channels/property-info/${listing.listingId}`,
				{
					channelPropertyStatus: 'active',
					channelPropertyId,
					channelPropertyUrl: this.configService.get('CLIENT_URL') + '/property/' + channelPropertyId,
				},
				{
					headers: await this.getAuthHeaders(),
				},
			),
		);
		return response.data;
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   id: MongoId
	 * Output: Promise<void>
	 */
	async postSync(partner: Partner, id: MongoId): Promise<void> {
		const listing = await this.listingService.findById(id);
		await this.postChannelPropertyInfo(partner, listing);
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   listing: Listing
	 *   quoteDto: CreateQuoteDto
	 * Output: Promise<Quote>
	 */
	async fetchQuote(partner: Partner, listing: Listing, quoteDto: CreateQuoteDto): Promise<Quote> {
		return this.stayappQuoteService.generateQuote(listing, quoteDto);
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
}
