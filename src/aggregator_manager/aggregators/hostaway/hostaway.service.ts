import { Injectable } from '@nestjs/common';
import axios, { Axios, RawAxiosRequestHeaders } from 'axios';
import { AggregatorService } from '../aggregator.service';
import { Booking } from '@/booking/booking.schema';
import { Listing } from '@/inventory/listing/listing.schema';
import { CreateQuoteDto } from '@/quote/dto/quote.dto';
import { Quote } from '@/quote/quote.schema';
import { AppLogger } from '@/app.logger';
import { ListingService } from '@/inventory/listing/services/listing.service';
import { HostawayParserService } from './hostaway-parser.service';
import { UserService } from '@/user/user.service';
import { Partner } from '../../partner/partner.schema';
import { BusinessError } from '@/common/business-error';
import { parseResponse } from '@/core/utils';
import { HostawayAvailability, HostawayListing, HostawayReview } from './hostaway.types';
import { StayappQuoteService } from '@/quote/stayapp-quote.service';
import { Guest } from '@/guest/guest.schema';
import { User } from '@/user/user.schema';
import { GuestService } from '@/guest/guest.service';
import {
	ValidatePartnerCredentialsDto,
	ValidatePartnerCredentialsResponse,
	GetAvailableListingsDto,
	GetAvailableListingsResponse,
	AvailableListing,
} from '../../partner/dto/validate-partner.dto';

const STAY_PROVIDER_ID = 'stayapp';

/**
 * Service class for managing Hostaway integration.
 * Extends AggregatorService to provide specialized functionality
 * for synchronizing with Hostaway's property management system.
 * Handles property data import, calendar synchronization, and
 * booking management while maintaining data consistency between
 * Hostaway and the platform.
 */
@Injectable()
export class HostawayService extends AggregatorService {
	name = 'hostaway';
	axios: Axios;
	secretKeys = ['apiKey'];

	readonly logger = new AppLogger(HostawayService.name);

	constructor(
		private readonly hostawayParserService: HostawayParserService,
		private readonly listingService: ListingService,
		private readonly stayappQuoteService: StayappQuoteService,
		readonly userService: UserService,
		private readonly guestService: GuestService,
	) {
		super(userService);
		this.axios = new Axios({
			...axios.defaults,
			baseURL: 'https://api.hostaway.com/v1',
			headers: {},
		});

		this.axios.defaults.params = {
			provider: STAY_PROVIDER_ID,
		};
	}

	/**
	 * Creates a standard log prefix for Hostaway operations
	 * @param partnerName Name of the partner
	 * @param externalId Optional external ID for the specific resource
	 * @returns Formatted log prefix string
	 */
	private getLogPrefix(partnerName: string, externalId?: string): string {
		const name = partnerName || 'temporary';
		return externalId ? `[Hostaway][${name}][${externalId}]` : `[Hostaway][${name}]`;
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
			aggregator: 'hostaway',
			partner_id: partner.id?.toString() || 'temporary',
			partner_name: partner.name || null,
			account_id: partner.accountId,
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
	 * Helper method to log error details
	 * @param error Error object
	 * @param context Log context for consistent logging
	 */
	private logErrorDetails(error: any, context: Record<string, any>): void {
		const errorDetails: Record<string, any> = {
			error_name: error.name,
			error_message: error.message,
			error_stack: error.stack,
		};

		if (error.response) {
			errorDetails.response_status = error.response.status;
			errorDetails.response_data = error.response.data;

			this.logMessage('error', `Response error: status ${error.response.status}`, context, errorDetails);
		}

		if (error.request) {
			errorDetails.request_method = error.request.method;
			errorDetails.request_path = error.request.path;
			errorDetails.request_headers = error.request.getHeaders?.() || error.request.headers;

			this.logMessage(
				'error',
				`Request error: ${error.request.method} ${error.request.path}`,
				context,
				errorDetails,
			);
		}
	}

	/**
	 * Logs raw API response data for debugging purposes
	 * @param level Log level
	 * @param endpoint API endpoint or operation name
	 * @param data Response data to log
	 * @param context Log context object
	 */
	private logRawResponse(
		level: 'debug' | 'log' | 'warn' | 'error',
		endpoint: string,
		data: any,
		context: Record<string, any>,
	): void {
		// Create a sanitized copy to avoid logging sensitive data
		const sanitizedData = this.sanitizeResponseData(data);
		this.logMessage(level, `Raw response from ${endpoint}`, context, {
			raw_response: sanitizedData,
			response_type: typeof data,
			has_data: !!data,
			endpoint,
		});
	}

	/**
	 * Creates a sanitized version of response data for logging
	 * Removes potentially sensitive information
	 * @param data Response data to sanitize
	 * @returns Sanitized data safe for logging
	 */
	private sanitizeResponseData(data: any): any {
		if (!data) return null;

		try {
			// For large responses, limit what we log
			if (typeof data === 'object') {
				const sanitized = { ...data };

				// Remove potential sensitive fields
				delete sanitized.accessToken;
				delete sanitized.clientSecret;
				delete sanitized.apiKey;

				// For large arrays, keep structure but limit size
				if (Array.isArray(sanitized) && sanitized.length > 5) {
					return {
						array_sample: sanitized.slice(0, 5),
						total_items: sanitized.length,
						item_type: typeof sanitized[0],
					};
				}

				return sanitized;
			}
			return data;
		} catch (error) {
			return { error: 'Failed to sanitize response data with error: ' + error.message, type: typeof data };
		}
	}

	/**
	 * Input: none
	 * Output: Promise<void>
	 */
	async init() {
		const context = { aggregator: 'hostaway' };
		this.logMessage('debug', 'Initializing Hostaway service', context);
	}

	/**
	 * Input:
	 *   partner: Partner
	 * Output: Promise<string>
	 */
	async getAccessToken(partner: Partner) {
		const context = this.getLogContext(partner, undefined, 'getAccessToken');
		this.logMessage('debug', 'Getting access token', context);

		const { secrets, accessToken } = partner.memory || {};
		if (accessToken) {
			this.logMessage('debug', 'Using cached access token', context);
			return accessToken;
		}

		if (!secrets?.apiKey) {
			this.logMessage('error', 'API key is required but missing', context);
			throw new BusinessError('BAD_REQUEST', `apiKey is required`);
		}

		if (!partner.accountId) {
			this.logMessage('error', 'Account ID is required but missing', context);
			throw new BusinessError('BAD_REQUEST', `accountId is required`);
		}

		this.logMessage('debug', 'Getting access token from Hostaway API, token is', context, {
			accountId: partner.accountId,
			apiKey: secrets?.apiKey,
		});

		try {
			this.logMessage('debug', 'Requesting new access token from Hostaway API', context);
			const data = await parseResponse(
				this.axios.post(
					'/accessTokens',
					{
						grant_type: 'client_credentials',
						client_id: partner.accountId,
						client_secret: secrets.apiKey,
						scope: 'general',
					},
					{
						headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
					},
				),
			);

			partner.memory.accessToken = data.accessToken;
			this.logMessage('debug', 'Successfully obtained new access token', context);
			return partner.memory.accessToken;
		} catch (error) {
			this.logMessage('error', `Failed to get access token: ${error.message}`, context);
			this.logErrorDetails(error, context);
			throw error;
		}
	}

	/**
	 * Input:
	 *   partner: Partner
	 * Output: Promise<RawAxiosRequestHeaders>
	 */
	async getAuthHeaders(partner: Partner): Promise<RawAxiosRequestHeaders> {
		const context = this.getLogContext(partner, undefined, 'getAuthHeaders');
		try {
			this.logMessage('debug', 'Getting auth headers', context);
			const accessToken = await this.getAccessToken(partner);
			this.logMessage('debug', 'accessToken', context, { accessToken });
			return { Authorization: `Bearer ${accessToken}` };
		} catch (error) {
			this.logMessage('error', `Failed to get auth headers: ${error.message}`, context);
			throw error;
		}
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   listingId: number | string
	 * Output: Promise<HostawayAvailability[]>
	 */
	async getCalendar(partner: Partner, listingId: number | string): Promise<HostawayAvailability[]> {
		const context = this.getLogContext(partner, String(listingId), 'getCalendar');
		this.logMessage('debug', 'Fetching calendar data', context);

		try {
			const response = await parseResponse(
				this.axios.get(`/listings/${listingId}/calendar`, {
					headers: await this.getAuthHeaders(partner),
				}),
			);

			this.logMessage(
				'debug',
				`Successfully fetched calendar with ${response.result?.length || 0} entries`,
				context,
			);
			return response.result;
		} catch (error) {
			this.logMessage('error', `Failed to fetch calendar: ${error.message}`, context);
			this.logErrorDetails(error, context);
			throw error;
		}
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   listingId: number | string
	 * Output: Promise<HostawayReview[]>
	 */
	async getReviews(partner: Partner, listingId: number | string): Promise<HostawayReview[]> {
		const context = this.getLogContext(partner, String(listingId), 'getReviews');
		this.logMessage('debug', 'Fetching reviews', context);

		try {
			const response = await parseResponse(
				this.axios.get(`/reviews`, {
					params: {
						'listingMapIds[0]': listingId,
						type: 'guest-to-host',
						sortBy: 'arrivalDate',
						sortOrder: 'desc',
						'statuses[0]': 'published',
					},
					headers: await this.getAuthHeaders(partner),
				}),
			);

			this.logMessage('debug', `Successfully fetched ${response.result?.length || 0} reviews`, context);
			return response.result;
		} catch (error) {
			this.logMessage('error', `Failed to fetch reviews: ${error.message}`, context);
			this.logErrorDetails(error, context);
			throw error;
		}
	}

	/**
	 * Input:
	 *   partner: Partner
	 * Output: Promise<any[]>
	 */
	async getBedTypes(partner: Partner) {
		const context = this.getLogContext(partner, undefined, 'getBedTypes');

		if (partner.memory?.bedTypes?.length) {
			this.logMessage('debug', 'Using cached bed types', context);
			return partner.memory.bedTypes;
		}

		try {
			this.logMessage('debug', 'Fetching bed types', context);
			const { result } = await parseResponse(
				this.axios.get(`/bedTypes`, { headers: await this.getAuthHeaders(partner) }),
			);

			partner.memory.bedTypes = result;
			this.logMessage('debug', `Successfully fetched ${result?.length || 0} bed types`, context);
			return partner.memory.bedTypes;
		} catch (error) {
			this.logMessage('error', `Failed to fetch bed types: ${error.message}`, context);
			this.logErrorDetails(error, context);
			throw error;
		}
	}

	/**
	 * Input:
	 *   partner: Partner
	 * Output: Promise<any[]>
	 */
	async getPropertyTypes(partner: Partner) {
		const context = this.getLogContext(partner, undefined, 'getPropertyTypes');

		if (partner.memory?.propertyTypes?.length) {
			this.logMessage('debug', 'Using cached property types', context);
			return partner.memory.propertyTypes;
		}

		try {
			this.logMessage('debug', 'Fetching property types', context);
			const { result } = await parseResponse(
				this.axios.get(`/propertyTypes`, { headers: await this.getAuthHeaders(partner) }),
			);

			partner.memory.propertyTypes = result;
			this.logMessage('debug', `Successfully fetched ${result?.length || 0} property types`, context);
			return partner.memory.propertyTypes;
		} catch (error) {
			this.logMessage('error', `Failed to fetch property types: ${error.message}`, context);
			this.logErrorDetails(error, context);
			throw error;
		}
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   query?: { offset?: number; limit?: number }
	 * Output: Promise<{ listings: Listing[]; total: number; offset?: number }>
	 */
	async getListings(
		partner: Partner,
		query?: { offset?: number; limit?: number },
	): Promise<{ listings: Listing[]; total: number; offset?: number }> {
		const context = this.getLogContext(partner, undefined, 'getListings');
		this.logMessage('debug', 'Starting sync process for partner', context);

		let hostawayListings: HostawayListing[] = [];
		let totalResults: number = 0;
		let currentOffset: number | undefined = query?.offset;

		try {
			if (partner.includeListingIds && partner.includeListingIds.length > 0) {
				this.logMessage(
					'debug',
					`Fetching specific listings by IDs: ${partner.includeListingIds.join(', ')}`,
					context,
				);
				const individualListingPromises = partner.includeListingIds.map(async (listingId) => {
					try {
						// includeResources=1 is required to get images, ammenities and some other data
						const singleListingResponse = await parseResponse(
							this.axios.get(`/listings/${listingId}?includeResources=1`, {
								headers: await this.getAuthHeaders(partner),
							}),
						);

						if (singleListingResponse && singleListingResponse.result) {
							singleListingResponse.result.id = String(singleListingResponse.result.id);
							return singleListingResponse.result as HostawayListing;
						}
						this.logMessage(
							'warn',
							`No result for listing ID ${listingId}`,
							this.getLogContext(partner, String(listingId), 'getListingById'),
						);
						return null;
					} catch (error) {
						this.logMessage(
							'error',
							`Failed to fetch listing ID ${listingId}: ${error.message}`,
							this.getLogContext(partner, String(listingId), 'getListingById'),
						);
						this.logErrorDetails(error, this.getLogContext(partner, String(listingId), 'getListingById'));
						return null;
					}
				});

				hostawayListings = (await Promise.all(individualListingPromises)).filter(
					(listing): listing is HostawayListing => listing !== null,
				);
				totalResults = hostawayListings.length;
				currentOffset = undefined; // Offset is not applicable when fetching by specific IDs
				this.logRawResponse('debug', 'individual listings fetch', hostawayListings, context);
			} else {
				this.logMessage(
					'debug',
					'No specific listing IDs provided and paginated fetch is disabled. No listings will be fetched.',
					context,
				);
			}

			this.logMessage(
				'debug',
				`Found ${hostawayListings?.length || 0} listings in Hostaway to process`,
				context,
				{
					listing_count: hostawayListings?.length || 0,
					total_api_results: totalResults,
				},
			);

			await this.getBedTypes(partner);
			await this.getPropertyTypes(partner);

			this.logMessage('debug', 'Processing listings in parallel', context);
			const listingsPromises = hostawayListings.map(async (hostawayListing) => {
				const listingContext = this.getLogContext(partner, hostawayListing.id, 'processingListing');
				this.logMessage('debug', `Processing listing ID: ${hostawayListing.id}`, listingContext);

				try {
					this.logRawResponse('debug', 'listing data before enrichment', hostawayListing, listingContext);

					this.logMessage('debug', 'Fetching calendar and reviews concurrently', listingContext);
					const [calendar, reviews] = await Promise.all([
						this.getCalendar(partner, hostawayListing.id),
						this.getReviews(partner, hostawayListing.id),
					]);

					hostawayListing.calendar = calendar;
					hostawayListing.reviews = reviews;

					this.logMessage('debug', 'Complete listing data (including calendar/reviews)', listingContext, {
						listing_has_calendar: Array.isArray(calendar) && calendar.length > 0,
						listing_has_reviews: Array.isArray(reviews) && reviews.length > 0,
						listing_name: hostawayListing.name,
						listing_id: hostawayListing.id,
					});
					if (!hostawayListing.name) {
						this.logRawResponse('warn', 'Listing data missing name', hostawayListing, listingContext);
					}

					this.logMessage('debug', 'Mapping listing to DB format', listingContext);
					const mappedListing = await this.hostawayParserService.mapHostawayListingToDBListing(
						partner,
						hostawayListing,
					);
					this.logMessage('debug', 'Successfully mapped listing', listingContext);
					return mappedListing;
				} catch (error) {
					this.logMessage(
						'error',
						`Error processing listing ${hostawayListing.id}: ${error.message}`,
						listingContext,
					);
					this.logErrorDetails(error, listingContext);
					this.logRawResponse('error', 'problematic listing data', hostawayListing, {
						...listingContext,
						error_message: error.message,
					});
					return null;
				}
			});

			const listings = (await Promise.all(listingsPromises)).filter(
				(listing): listing is Listing => listing !== null,
			);

			this.logMessage(
				'debug',
				`Successfully processed ${listings.length} out of ${hostawayListings.length} listings`,
				context,
				{
					success_count: listings.length,
					initial_fetch_count: hostawayListings.length,
					failed_processing_count: hostawayListings.length - listings.length,
				},
			);

			return { listings, total: totalResults, offset: currentOffset };
		} catch (error) {
			this.logMessage('error', `Failed to get listings: ${error.message}`, context);
			this.logErrorDetails(error, context);
			throw error;
		}
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   listing: Listing
	 *   quoteDto: CreateQuoteDto
	 * Output: Promise<Quote>
	 */
	async fetchQuote(partner: Partner, listing: Listing, quoteDto: CreateQuoteDto): Promise<Quote> {
		const context = this.getLogContext(partner, listing.listingId, 'fetchQuote');
		this.logMessage('debug', 'Fetching quote', context);

		try {
			const responsePromise = this.axios.post(
				`/listings/${listing.listingId}/calendar/priceDetails`,
				{
					startingDate: quoteDto.checkIn,
					endingDate: quoteDto.checkOut,
					numberOfGuests: (quoteDto.adults || 0) + (quoteDto.children || 0),
					version: 2,
				},
				{
					headers: await this.getAuthHeaders(partner),
				},
			);

			const externalQuoteData = await parseResponse(responsePromise);
			this.logMessage('debug', 'Successfully fetched quote data from Hostaway', context);

			const cleaningFee = 0;
			const nightsTotal = externalQuoteData.result?.totalPrice || 0;
			const tax = externalQuoteData.tax || 0;

			const serviceFee = (nightsTotal + cleaningFee) * 0;

			const subTotal = nightsTotal + cleaningFee + serviceFee;

			const stayTaxes = 0;
			const taxes = stayTaxes + tax;
			const total = subTotal + taxes;
			const monthlyDiscount = 0;
			const weeklyDiscount = 0;
			const weeksTotal = 0;

			const otherFlatFees = [];

			if (cleaningFee) {
				otherFlatFees.push({
					name: 'Cleaning Fee',
					type: 'cleaning_fee',
					value: cleaningFee,
					isPercentage: false,
				});
			}
			const totalOtherFlatFees = otherFlatFees.reduce((prev, curr) => prev + curr.value, 0) || 0;

			const baseAmount = Math.max(nightsTotal - monthlyDiscount - weeklyDiscount + totalOtherFlatFees, 0);
			const breakDown = this.stayappQuoteService.getNightsBreakdown(listing, quoteDto.checkIn, quoteDto.checkOut);

			const quote = new Quote({
				nightsTotal,
				taxes,
				stayTaxes,
				serviceFee: Math.ceil(serviceFee * 100) / 100,
				subTotal: Math.ceil(subTotal * 100) / 100,
				total: Math.ceil(total * 100) / 100,
				currencyCode: externalQuoteData?.currency || listing.price?.currency,
				bookingDurationType: listing.bookingDurationType,
				guests: quoteDto.adults + quoteDto.children,
				externalQuoteData,
				ttl: 600,
				otherFlatFees,
				baseAmount,
				monthlyDiscount,
				weeklyDiscount,
				totalDiscount: monthlyDiscount + weeklyDiscount,
				discountPercentage: Math.round(((monthlyDiscount + weeklyDiscount) / nightsTotal) * 100),
				weeksTotal,
				matAmount: 0,
				customFees: [],
				totalOtherFlatFees,
				monthsTotal: 0,
				nights: breakDown.nights,
				weekendNights: breakDown.weekendNights,
				weekNights: breakDown.weekNights,
			});

			this.logMessage('debug', 'Successfully created quote object', context, {
				total: quote.total,
				currency: quote.currencyCode,
			});

			return quote;
		} catch (error) {
			this.logMessage('error', `Failed to fetch quote: ${error.message}`, context);
			this.logErrorDetails(error, context);
			throw error;
		}
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   booking: Booking
	 * Output: Promise<any & { id: string }>
	 */
	async createReservation(partner: Partner, booking: Booking): Promise<any & { id: string }> {
		const context = this.getLogContext(partner, booking.id.toString(), 'createReservation');
		this.logMessage('debug', 'Creating reservation in Hostaway', context);

		try {
			let guest: Guest, user: User;
			if (booking.user) {
				user = await this.userService.findById(booking.user as unknown as string);
				this.logMessage('debug', 'Found user for booking', context);
			} else if (booking.guest) {
				guest = await this.guestService.findById(booking.guest as unknown as string);
				this.logMessage('debug', 'Found guest for booking', context);
			}

			const quote = booking.quoteSnapshot;
			const listing = await this.listingService.findById(booking.listing as unknown as string);

			const input = {
				guestFirstName: user?.firstName || guest?.firstName,
				guestLastName: user?.lastName || guest?.lastName,
				guestEmail: user?.email || guest?.email,
				guestAddress: user?.address?.street,
				guestName: (user?.firstName || guest?.firstName) + ' ' + (user?.lastName || guest?.lastName),
				guestZipCode: user?.address?.zip,
				guestCity: user?.address?.city,
				guestCountry: user?.address?.country,
				adults: quote.adults,
				children: quote.children,
				infants: quote.infants,
				arrivalDate: quote.checkIn,
				departureDate: quote.checkOut,
				channelId: 2000,
				currency: quote.currencyCode,
				isPaid: true,
				isProcessed: true,
				listingMapId: parseInt(listing.listingId),
				numberOfGuests: (quote.adults || 0) + (quote.children || 0) + (quote.infants || 0),
				totalPrice: quote.total,
				taxAmount: quote.taxes,
			};

			this.logMessage('debug', 'Sending reservation request to Hostaway API', context);
			const responsePromise = this.axios.post(`/reservations`, input, {
				headers: await this.getAuthHeaders(partner),
			});

			const externalReservationData = await parseResponse(responsePromise);
			externalReservationData.id = externalReservationData.id + '';

			this.logMessage(
				'debug',
				`Successfully created reservation with ID: ${externalReservationData.id}`,
				context,
			);
			return externalReservationData;
		} catch (error) {
			this.logMessage('error', `Failed to create reservation: ${error.message}`, context);
			this.logErrorDetails(error, context);
			throw error;
		}
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   externalReservationId: string
	 * Output: Promise<any>
	 */
	async cancelReservation(partner: Partner, externalReservationId: string): Promise<any> {
		const context = this.getLogContext(partner, externalReservationId, 'cancelReservation');
		this.logMessage('debug', 'Cancelling reservation in Hostaway', context);

		try {
			const responsePromise = this.axios.put(
				`/reservations/${externalReservationId}/statuses/cancelled`,
				{},
				{
					headers: await this.getAuthHeaders(partner),
				},
			);

			const result = await parseResponse(responsePromise);
			this.logMessage('debug', 'Successfully cancelled reservation', context);
			return result;
		} catch (error) {
			this.logMessage('error', `Failed to cancel reservation: ${error.message}`, context);
			this.logErrorDetails(error, context);
			throw error;
		}
	}

	/**
	 * Validates partner credentials and checks account status
	 * @param dto Validation request data
	 * @returns Promise resolving to validation result
	 */
	async validateCredentials(dto: ValidatePartnerCredentialsDto): Promise<ValidatePartnerCredentialsResponse> {
		const context = { aggregator: 'hostaway', account_id: dto.accountId, operation: 'validateCredentials' };
		this.logMessage('debug', 'Starting credential validation', context);

		try {
			// Check if we have an existing partner or need to create a temporary one
			let partner: Partner;

			if (dto.useStoredCredentials && dto.partnerId) {
				// Use existing partner from our in-memory store
				partner = this.partnersById.get(dto.partnerId);
				if (!partner) {
					return {
						isValid: false,
						accountExists: false,
						hasListings: false,
						error: 'Partner not found in memory',
					};
				}
			} else {
				// Create a temporary partner object for authentication
				partner = new Partner({
					accountId: dto.accountId,
					memory: {
						secrets: {
							apiKey: dto.password, // Hostaway uses password field for API key
						},
					},
				});
			}

			// Test authentication by getting an access token
			let accessToken: string;
			try {
				accessToken = await this.getAccessToken(partner);
				this.logMessage('debug', 'Successfully obtained access token', context);
			} catch (authError) {
				// Handle Hostaway authentication errors specifically
				if (authError.response) {
					const status = authError.response.status;
					const responseData = authError.response.data;

					this.logMessage('error', `Hostaway API error: ${status}`, context, {
						status,
						response_data: responseData,
						error_message: authError.message,
					});

					// Hostaway typically returns 400 for invalid credentials
					if (status === 400 || status === 401 || status === 403) {
						const errorText =
							typeof responseData === 'object'
								? responseData.error_description || responseData.error || JSON.stringify(responseData)
								: String(responseData);

						if (
							errorText.toLowerCase().includes('invalid') ||
							errorText.toLowerCase().includes('unauthorized') ||
							errorText.toLowerCase().includes('denied') ||
							errorText.toLowerCase().includes('client')
						) {
							return {
								isValid: false,
								accountExists: false,
								hasListings: false,
								error: 'Invalid API key or account ID',
							};
						}
					}
				}

				// If no response object, it might be a network error
				if (!authError.response) {
					this.logMessage('error', `Network or request error: ${authError.message}`, context, {
						error_code: authError.code,
						error_message: authError.message,
					});

					return {
						isValid: false,
						accountExists: false,
						hasListings: false,
						error: 'Unable to connect to Hostaway. Please check credentials and try again.',
					};
				}

				// Re-throw if it's not an authentication error
				throw authError;
			}

			// Test fetching listings to ensure we have access
			let listingsResponse: any;
			try {
				listingsResponse = await parseResponse(
					this.axios.get('/listings', {
						headers: { Authorization: `Bearer ${accessToken}` },
						params: {
							limit: 1, // Just get 1 listing to test access
							provider: STAY_PROVIDER_ID,
						},
					}),
				);
			} catch (listingError) {
				// Handle listing access errors
				if (listingError.response?.status === 401 || listingError.response?.status === 403) {
					return {
						isValid: false,
						accountExists: true,
						hasListings: false,
						error: 'Invalid credentials or insufficient permissions',
					};
				}
				throw listingError;
			}

			const listingCount = listingsResponse?.count || 0;
			const hasListings = listingCount > 0;

			this.logMessage('debug', 'Credential validation completed successfully', context, {
				listing_count: listingCount,
				has_listings: hasListings,
			});

			return {
				isValid: true,
				accountExists: true,
				hasListings,
				listingCount,
			};
		} catch (error) {
			this.logMessage('error', `Credential validation failed: ${error.message}`, context, {
				error_name: error.name,
				error_stack: error.stack,
			});

			// Determine the type of error
			if (error.response?.status === 401 || error.response?.status === 403) {
				return {
					isValid: false,
					accountExists: false,
					hasListings: false,
					error: 'Invalid API key or account ID',
				};
			}

			return {
				isValid: false,
				accountExists: false,
				hasListings: false,
				error: error.message || 'Validation failed',
			};
		}
	}

	/**
	 * Fetches available listings for partner selection
	 * @param dto Request data with credentials
	 * @returns Promise resolving to available listings
	 */
	async getAvailableListings(dto: GetAvailableListingsDto): Promise<GetAvailableListingsResponse> {
		const context = { aggregator: 'hostaway', account_id: dto.accountId, operation: 'getAvailableListings' };
		this.logMessage('debug', 'Fetching available listings for selection', context);

		try {
			// Check if we have an existing partner or need to create a temporary one
			let partner: Partner;

			if (dto.useStoredCredentials && dto.partnerId) {
				// Use existing partner from our in-memory store
				partner = this.partnersById.get(dto.partnerId);
				if (!partner) {
					return {
						success: false,
						listings: [],
						total: 0,
						error: 'Partner not found in memory',
					};
				}
			} else {
				// Create a temporary partner object for authentication
				partner = new Partner({
					accountId: dto.accountId,
					memory: {
						secrets: {
							apiKey: dto.password, // Hostaway uses password field for API key
						},
					},
				});
			}

			// Get access token
			let accessToken: string;
			try {
				accessToken = await this.getAccessToken(partner);
			} catch (authError) {
				// Handle authentication errors specifically
				if (authError.response) {
					const status = authError.response.status;
					this.logMessage('error', `Hostaway API error while getting access token: ${status}`, context, {
						status,
						error_message: authError.message,
					});

					if (status === 400 || status === 401 || status === 403) {
						throw new Error('Invalid API key or account ID');
					}
				}
				throw new Error('Failed to authenticate with Hostaway');
			}

			// Fetch listings with basic information
			let listingsResponse: any;
			try {
				listingsResponse = await parseResponse(
					this.axios.get('/listings', {
						headers: { Authorization: `Bearer ${accessToken}` },
						params: {
							limit: 100, // Get up to 100 listings for selection
							provider: STAY_PROVIDER_ID,
						},
					}),
				);
			} catch (listingError) {
				// Handle listing access errors
				if (listingError.response?.status === 401 || listingError.response?.status === 403) {
					throw new Error('Invalid credentials or insufficient permissions');
				}
				throw new Error('Failed to fetch available listings');
			}

			const hostawayListings = listingsResponse?.result || [];
			this.logMessage('debug', `Found ${hostawayListings.length} listings, fetching detailed info`, context);

			// Log the raw basic listings response for debugging
			this.logRawResponse('debug', 'basic listings response', listingsResponse, context);

			// Fetch detailed information for each listing
			const availableListings: AvailableListing[] = [];

			for (const basicListing of hostawayListings) {
				const listingContext = this.getLogContext(partner, String(basicListing.id), 'fetchingListingDetails');

				try {
					// Fetch detailed listing data with includeResources=1 to get all info
					const detailedResponse = await parseResponse(
						this.axios.get(`/listings/${basicListing.id}?includeResources=1`, {
							headers: { Authorization: `Bearer ${accessToken}` },
							params: {
								provider: STAY_PROVIDER_ID,
							},
						}),
					);

					// Log the raw detailed response for debugging
					this.logRawResponse(
						'debug',
						`detailed listing ${basicListing.id}`,
						detailedResponse,
						listingContext,
					);

					const listing = detailedResponse?.result || basicListing;

					// Log the extracted listing data for debugging
					this.logRawResponse('debug', `extracted listing ${basicListing.id}`, listing, listingContext);

					// Extract basic information
					const title = listing.name || `Listing ${listing.id}`;
					// Note: Hostaway API doesn't return isActive in detailed response
					// If listing appears in API results, assume it's active
					const active = listing.isActive === true || listing.isActive === 'true' || true;

					// Build address from Hostaway listing structure
					const addressComponents = [listing.street, listing.city, listing.state, listing.country].filter(
						Boolean,
					);
					const fullAddress =
						addressComponents.length > 0
							? addressComponents.join(', ')
							: listing.address || 'Address not available';

					// Extract room counts and guest capacity using correct Hostaway field names
					const bedrooms = listing.bedroomsNumber || 0;
					const bathrooms = listing.bathroomsNumber || 0;
					const maxGuests = listing.personCapacity || 0;

					// Extract property type (need to look up by propertyTypeId if needed)
					const propertyType = listing.roomType || 'Property';

					// Get thumbnail image from listingImages array or thumbnailUrl
					let thumbnail: string | undefined;
					if (listing.listingImages && listing.listingImages.length > 0) {
						const firstImage = listing.listingImages[0];
						thumbnail = firstImage.url;
					} else if (listing.thumbnailUrl) {
						thumbnail = listing.thumbnailUrl;
					} else if (listing.picture) {
						thumbnail = listing.picture.large || listing.picture.medium || listing.picture.small;
					}

					const enhancedListing: AvailableListing = {
						externalId: String(listing.id),
						title: title,
						active: active,
						lastUpdated: listing.lastUpdated || listing.dateCreated,
						address: fullAddress,
						location: {
							city: listing.city || undefined,
							region: listing.state || undefined,
							country: listing.country || undefined,
						},
						status: active ? 'published' : 'unpublished',
						propertyType: propertyType,
						roomType: 'Entire place', // Hostaway typically uses entire properties
						thumbnail: thumbnail,
						bedrooms: bedrooms,
						bathrooms: bathrooms,
						maxGuests: maxGuests,
					};

					availableListings.push(enhancedListing);

					this.logMessage('debug', 'Successfully processed listing details', listingContext, {
						title: title,
						address: fullAddress,
						bedrooms: bedrooms,
						bathrooms: bathrooms,
						maxGuests: maxGuests,
						hasImage: !!thumbnail,
					});
				} catch (error) {
					this.logMessage(
						'warn',
						`Failed to fetch details for listing ${basicListing.id}: ${error.message}`,
						listingContext,
					);

					// Fall back to basic info if detailed fetch fails
					const fallbackListing: AvailableListing = {
						externalId: String(basicListing.id),
						title: basicListing.name || `Listing ${basicListing.id}`,
						active: basicListing.isActive === true || basicListing.isActive === 'true',
						lastUpdated: basicListing.lastUpdated || basicListing.dateCreated,
						address: 'Details unavailable',
						location: {
							city: undefined,
							region: undefined,
							country: undefined,
						},
						status:
							basicListing.isActive === true || basicListing.isActive === 'true'
								? 'published'
								: 'unpublished',
						propertyType: 'Property',
						roomType: 'Entire place',
						thumbnail: undefined,
						bedrooms: undefined,
						bathrooms: undefined,
						maxGuests: undefined,
					};

					availableListings.push(fallbackListing);
				}
			}

			this.logMessage(
				'debug',
				`Successfully processed ${availableListings.length} listings with details`,
				context,
				{
					listing_count: availableListings.length,
					active_listings: availableListings.filter((l) => l.active).length,
				},
			);

			return {
				success: true,
				listings: availableListings,
				total: availableListings.length,
			};
		} catch (error) {
			this.logMessage('error', `Error fetching available listings: ${error.message}`, context, {
				error_name: error.name,
				error_stack: error.stack,
			});

			return {
				success: false,
				listings: [],
				total: 0,
				error: error.message || 'Failed to fetch listings',
			};
		}
	}

	/**
	 * Input:
	 *   partner: Partner
	 * Output: Promise<any>
	 */

	async getPartnerExternalData(partner: Partner) {
		const context = this.getLogContext(partner, undefined, 'getPartnerExternalData');
		this.logMessage('debug', 'Method not implemented', context);
		return {};
	}
}
