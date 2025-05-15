/* eslint-disable @typescript-eslint/no-unused-vars */
import { Injectable } from '@nestjs/common';
import { AggregatorService } from '../aggregator.service';
import { Axios } from 'axios';
import { Booking } from '@/booking/booking.schema';
import { Listing } from '@/inventory/listing/listing.schema';
import { CreateQuoteDto } from '@/quote/dto/quote.dto';
import { Quote } from '@/quote/quote.schema';
import { AppLogger } from '@/app.logger';
import { Partner } from '../../partner/partner.schema';
import { OwnerRezParserService } from './ownerrez-parser.service';
import { ConfigService } from '@nestjs/config';
import { getFirstOfAllFields, parseResponse } from '@/core/utils';
import {
	OwnerRezListing,
	OwnerRezListingCalendar,
	OwnerRezListingContent,
	OwnerRezListingPricing,
} from './ownerrez.types';
import { BusinessError } from '@/common/business-error';
import { StayappQuoteService } from '@/quote/stayapp-quote.service';
import { UserService } from '@/user/user.service';
import { SendEmailOptions } from '@/email/email.service';
import { Inquiry } from '@/inquiry/inquiry.schema';
import { Guest } from '@/guest/guest.schema';
import { User } from '@/user/user.schema';
import { Phone } from '@/nest-auth';

/**
 * Interface for credentials used to authenticate with the OwnerRez API
 */
interface OwnerRezAuth {
	username: string;
	password: string;
}

/**
 * Service class for managing OwnerRez integration.
 * Extends AggregatorService to provide specialized functionality
 * for synchronizing with OwnerRez's property management system.
 * Handles property data import, calendar synchronization, and
 * booking operations while maintaining data consistency between
 * OwnerRez and the platform.
 */
@Injectable()
export class OwnerRezService extends AggregatorService {
	name = 'ownerrez';
	secretKeys = ['username', 'password'];

	readonly logger = new AppLogger(OwnerRezService.name);
	axios: Axios;

	constructor(
		private readonly configService: ConfigService,
		private readonly ownerRezParserService: OwnerRezParserService,
		private readonly stayappQuoteService: StayappQuoteService,
		readonly userService: UserService,
	) {
		super(userService);
		this.axios = new Axios({
			baseURL: this.configService.get('OWNER_REZ_API_URL'),
		});
	}

	/**
	 * Creates a standard log prefix for OwnerRez operations
	 * @param partnerName Name of the partner
	 * @param externalId Optional external ID for the specific resource
	 * @returns Formatted log prefix string
	 */
	private getLogPrefix(partnerName: string, externalId?: string): string {
		return externalId ? `[OwnerRez][${partnerName}][${externalId}]` : `[OwnerRez][${partnerName}]`;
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
			aggregator: 'ownerrez',
			partner_id: partner.id.toString(),
			partner_name: partner.name,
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
	 * Initializes the OwnerRez service
	 * @returns Promise resolving when initialization is complete
	 */
	async init(): Promise<void> {
		this.logMessage('debug', 'Initializing OwnerRez service', { aggregator: 'ownerrez' });
	}

	/**
	 * Gets authentication credentials for the OwnerRez API
	 * @param partner Partner object containing credentials
	 * @returns Promise resolving to authentication object
	 * @throws BusinessError if credentials are missing
	 */
	async getAuth(partner: Partner): Promise<OwnerRezAuth> {
		const { secrets, auth } = partner.memory || {};
		if (auth) return auth;

		if (!secrets?.username || !secrets?.password) {
			throw new BusinessError('BAD_REQUEST', `username and password are required`);
		}

		partner.memory.auth = {
			username: secrets.username,
			password: secrets.password,
		};

		return partner.memory.auth;
	}

	/**
	 * Fetches all listings for a partner from OwnerRez
	 * @param partner Partner object
	 * @param query Optional query parameters
	 * @returns Promise resolving to listings result object
	 */
	async getListings(
		partner: Partner,
		query?: { offset?: number },
	): Promise<{ listings: Listing[]; total: number; offset?: number }> {
		const context = this.getLogContext(partner, undefined, 'getListings');
		this.logMessage('debug', 'Starting sync process for partner', context);
		this.logMessage('debug', `API URL: ${this.configService.get('OWNER_REZ_API_URL')}`, context);

		try {
			// Fetch listing index
			const response = await parseResponse(
				this.axios.get(`/haapi/haxml/${partner.accountId}/listingindex`, {
					auth: await this.getAuth(partner),
				}),
			);

			const advertisers = response?.advertiserListingContentIndex?.advertiser || [];

			// Extract listing data
			const ownerRezListings: OwnerRezListing[] = advertisers
				.map((advertiser: { listingContentIndexEntry: any[]; assignedId: any[] }) =>
					advertiser?.listingContentIndexEntry?.map((listingContent) => ({
						externalId: listingContent?.listingExternalId?.[0],
						advertiserId: advertiser?.assignedId?.[0],
						active: listingContent?.active?.[0],
						lastUpdatedDate: listingContent?.lastUpdatedDate?.[0],
						listingUrl: listingContent?.listingUrl?.[0],
					})),
				)
				.flat()
				.filter(Boolean);

			this.logMessage('debug', `Found ${ownerRezListings.length || 0} listings in OwnerRez`, context, {
				listing_count: ownerRezListings.length || 0,
			});

			// Process each listing
			const listings: Listing[] = [];
			for (const ownerRezListing of ownerRezListings) {
				const listingContext = this.getLogContext(partner, ownerRezListing.externalId, 'processingListing');
				this.logMessage('debug', 'Processing listing', listingContext);

				try {
					// Fetch all listing data in parallel
					const [listingData, calendar, pricing, reviews, lodgingConfiguration] = await Promise.all([
						this.getListingContent(partner, ownerRezListing.externalId),
						this.getCalendar(partner, ownerRezListing.externalId),
						this.getPricing(partner, ownerRezListing.externalId),
						this.getReviews(partner, ownerRezListing.externalId),
						this.getLodgingConfiguration(partner, ownerRezListing.externalId),
					]);

					this.logMessage('debug', 'Successfully fetched all listing data from API', listingContext);

					// Combine all data into the listing object
					ownerRezListing.content = listingData;
					ownerRezListing.calendar = calendar;
					ownerRezListing.pricing = pricing;
					ownerRezListing.reviews = reviews;
					ownerRezListing.lodgingConfiguration = lodgingConfiguration;

					this.logMessage('debug', 'Starting mapping to DB listing format', listingContext);
					const listing = await this.ownerRezParserService.mapOwnerRezListingToDBListing(
						partner,
						ownerRezListing,
					);
					this.logMessage('debug', 'Successfully mapped to DB listing format', listingContext);

					listings.push(listing);
				} catch (error) {
					this.logMessage('error', `Error processing listing: ${error.message}`, listingContext, {
						error_name: error.name,
						error_stack: error.stack,
					});
					// Continue with next listing instead of failing the entire sync
				}
			}

			this.logMessage(
				'debug',
				`Completed sync process, mapped ${listings.length} listings successfully`,
				context,
				{
					processed_listings: listings.length,
					total_listings: ownerRezListings.length || 0,
				},
			);
			return { listings, total: listings.length, offset: query?.offset };
		} catch (error) {
			this.logMessage('error', `Error fetching listings: ${error.message}`, context, {
				error_name: error.name,
				error_stack: error.stack,
			});
			throw error;
		}
	}

	/**
	 * Fetches pricing data for a listing from OwnerRez
	 * @param partner Partner object
	 * @param externalId External ID of the listing
	 * @returns Promise resolving to pricing data
	 */
	async getPricing(partner: Partner, externalId: string): Promise<OwnerRezListingPricing> {
		const context = this.getLogContext(partner, externalId, 'getPricing');
		this.logMessage('debug', 'Fetching pricing data', context);

		try {
			const response = await parseResponse(
				this.axios.get(`/haapi/haxml/${partner.accountId}/lodgingrate/${externalId}`, {
					auth: await this.getAuth(partner),
				}),
			);

			const pricing = getFirstOfAllFields(response?.lodgingRateContent?.lodgingRate[0], [
				'nightlyRates.nightlyOverrides.override',
				'nightlyRates.nightlyOverrides.override.nights.range',
			]);

			this.logMessage('debug', 'Successfully fetched pricing data', context, {
				has_nightly_rates: Boolean(pricing?.nightlyRates?.nightlyOverrides?.override),
			});
			return pricing as OwnerRezListingPricing;
		} catch (error) {
			this.logMessage('error', `Error fetching pricing: ${error.message}`, context, {
				error_name: error.name,
				error_stack: error.stack,
			});
			throw error;
		}
	}

	/**
	 * Fetches reviews for a listing from OwnerRez
	 * @param partner Partner object
	 * @param externalId External ID of the listing
	 * @returns Promise resolving to array of reviews
	 */
	async getReviews(partner: Partner, externalId: string): Promise<any[]> {
		const logPrefix = this.getLogPrefix(partner.name, externalId);
		try {
			this.logger.debug(`${logPrefix} Fetching reviews from OwnerRez API`);

			// Following the API documentation at https://www.ownerrez.com/support/articles/api-channel-integration-setup-configuration#reviews
			// Step 1: Get the review index to fetch review URLs
			const reviewRequestXml = `<?xml version="1.0"?>
<reviewContentIndexRequest>
	<advertiserId>${partner.accountId}</advertiserId>
	<listingExternalId>${externalId}</listingExternalId>
</reviewContentIndexRequest>`;

			this.logger.debug(`${logPrefix} Requesting review index with XML: ${reviewRequestXml}`);

			const reviewsIndexResponse = await parseResponse(
				this.axios.post(`/haapi/haxml/${partner.accountId}/reviewindex`, reviewRequestXml, {
					auth: await this.getAuth(partner),
					headers: {
						'Content-Type': 'application/xml',
					},
				}),
			);

			// Check if we have valid response structure
			if (!reviewsIndexResponse?.reviewContentIndex?.advertiser) {
				this.logger.warn(`${logPrefix} Unexpected response structure: ${JSON.stringify(reviewsIndexResponse)}`);
				return [];
			}

			// Extract review indices, handling both array and single-object responses
			let reviewIndices =
				reviewsIndexResponse?.reviewContentIndex?.advertiser?.[0]?.reviewContentIndexEntry || [];
			if (!reviewIndices) {
				this.logger.debug(`${logPrefix} No review indices found`);
				return [];
			}

			if (!Array.isArray(reviewIndices)) {
				this.logger.debug(`${logPrefix} Converting single review entry to array`);
				reviewIndices = [reviewIndices];
			}

			this.logger.debug(`${logPrefix} Found ${reviewIndices.length} review index entries`);

			// Step 2: Fetch the detailed review data for each review URL
			const reviews = await this.fetchReviewDetails(partner, reviewIndices, logPrefix);

			this.logger.debug(`${logPrefix} Successfully fetched ${reviews.length} reviews`);
			return reviews;
		} catch (error) {
			this.logger.error(`${logPrefix} Error getting reviews: ${error.message}`);
			this.logErrorDetails(error, this.getLogContext(partner, externalId, 'getReviews'));
			return [];
		}
	}

	/**
	 * Helper method to fetch detailed review data from review indices
	 * @param partner Partner object
	 * @param reviewIndices Array of review index objects
	 * @param logPrefix Log prefix for consistent logging
	 * @returns Promise resolving to array of review details
	 */
	private async fetchReviewDetails(partner: Partner, reviewIndices: any[], logPrefix: string): Promise<any[]> {
		const reviews: any[] = [];

		for (const reviewIndex of reviewIndices) {
			const reviewId = reviewIndex?.reviewId?.[0];
			const reviewUrl = reviewIndex?.url?.[0];

			// Skip if the required fields are missing
			if (!reviewId || !reviewUrl) {
				continue;
			}

			try {
				this.logger.debug(`${logPrefix} Fetching review detail for ID: ${reviewId}`);

				// Extract the review content from the URL
				const reviewResponse = await parseResponse(
					this.axios.get(reviewUrl, {
						auth: await this.getAuth(partner),
					}),
				);

				// Extract and process review data
				const reviewData = getFirstOfAllFields(reviewResponse?.reviewContent?.review?.[0], [
					'rating',
					'headline',
					'body',
					'inserted',
					'reviewer',
					'reviewId',
					'advertiserId',
					'externalId',
				]);

				// Log the review data
				this.logger.debug(
					`${logPrefix} Parsed review data: ${JSON.stringify({
						externalId: reviewData?.externalId,
						rating: reviewData?.rating,
						headline: reviewData?.headline,
						reviewer: reviewData?.reviewer
							? `${reviewData.reviewer.firstName} ${reviewData.reviewer.lastName}`
							: 'Unknown',
						advertiserId: reviewData?.advertiserId,
					})}`,
				);

				reviews.push(reviewData);
				this.logger.debug(
					`${logPrefix} Successfully fetched review with ID: ${reviewData?.externalId || 'unknown'}`,
				);
			} catch (error) {
				this.logger.error(`${logPrefix} Error fetching review details: ${error.message}`);
				this.logErrorDetails(error, this.getLogContext(partner, reviewId, 'fetchReviewDetails'));
			}
		}

		return reviews;
	}

	/**
	 * Fetches listing content data from OwnerRez
	 * @param partner Partner object
	 * @param externalId External ID of the listing
	 * @returns Promise resolving to listing content data
	 */
	async getListingContent(partner: Partner, externalId: string): Promise<OwnerRezListingContent> {
		const logPrefix = this.getLogPrefix(partner.name, externalId);

		try {
			this.logger.debug(`${logPrefix} Fetching listing content`);

			const response = await parseResponse(
				this.axios.get(`/haapi/haxml/${partner.accountId}/listing/${externalId}`, {
					auth: await this.getAuth(partner),
				}),
			);

			const listing = getFirstOfAllFields(response?.listing, [
				'featureValues.featureValue',
				'images.image',
				'units.unit.bathrooms.bathroom',
				'units.unit.bathrooms.bathroom.amenities.amenity',
				'units.unit.bedrooms.bedroom',
				'units.unit.bedrooms.bedroom.amenities.amenity',
				'units.unit.featureValues.featureValue',
				'units.unit.safetyFeatureValues.safetyFeatureValue',
			]);

			this.logger.debug(`${logPrefix} Successfully fetched listing content`);
			return listing as OwnerRezListingContent;
		} catch (error) {
			this.logger.error(`${logPrefix} Error fetching listing content: ${error.message}`);
			throw error;
		}
	}

	/**
	 * Fetches calendar data from OwnerRez
	 * @param partner Partner object
	 * @param externalId External ID of the listing
	 * @returns Promise resolving to array of calendar data
	 */
	async getCalendar(partner: Partner, externalId: string): Promise<OwnerRezListingCalendar[]> {
		const logPrefix = this.getLogPrefix(partner.name, externalId);

		try {
			this.logger.debug(`${logPrefix} Fetching calendar data`);

			const response = await parseResponse(
				this.axios.get(`/haapi/haxml/${partner.accountId}/availability/${externalId}`, {
					auth: await this.getAuth(partner),
				}),
			);

			const calendar = getFirstOfAllFields(
				response?.unitAvailabilityContent?.unitAvailability,
			) as OwnerRezListingCalendar[];

			this.logger.debug(`${logPrefix} Successfully fetched calendar data with ${calendar?.length || 0} entries`);
			return calendar || [];
		} catch (error) {
			this.logger.error(`${logPrefix} Error fetching calendar: ${error.message}`);
			throw error;
		}
	}

	/**
	 * Fetches lodging configuration data from OwnerRez
	 * @param partner Partner object
	 * @param externalId External ID of the listing
	 * @returns Promise resolving to lodging configuration data
	 */
	async getLodgingConfiguration(partner: Partner, externalId: string): Promise<any> {
		const logPrefix = this.getLogPrefix(partner.name, externalId);

		try {
			this.logger.debug(`${logPrefix} Fetching lodging configuration`);

			const response = await parseResponse(
				this.axios.get(`/haapi/haxml/${partner.accountId}/lodgingconfig/${externalId}`, {
					auth: await this.getAuth(partner),
				}),
			);

			const config = getFirstOfAllFields(response?.lodgingConfigurationContent?.lodgingConfiguration?.[0]);

			this.logger.debug(`${logPrefix} Successfully fetched lodging configuration`);
			return config || {};
		} catch (error) {
			this.logger.error(`${logPrefix} Error fetching lodging configuration: ${error.message}`);
			throw error;
		}
	}

	/**
	 * Fetches advertiser index data from OwnerRez
	 * @param partner Partner object
	 * @returns Promise resolving to array of advertiser data
	 */
	async getAdvertiserIndex(partner: Partner): Promise<any[]> {
		const logPrefix = this.getLogPrefix(partner.name);

		try {
			this.logger.debug(`${logPrefix} Fetching advertiser index`);

			const auth = await this.getAuth(partner);
			const response = await parseResponse(
				this.axios.get(`/haapi/haxml/advertiserindex?type=${auth.username}&key=${auth.password}`, {
					auth,
				}),
			);

			const advertisers =
				getFirstOfAllFields(response?.advertisersContentIndex, ['advertiserIndexEntry'])
					?.advertiserIndexEntry || [];

			this.logger.debug(`${logPrefix} Successfully fetched advertiser index with ${advertisers.length} entries`);
			return advertisers;
		} catch (error) {
			this.logger.error(`${logPrefix} Error fetching advertiser index: ${error.message}`);
			throw error;
		}
	}

	/**
	 * Gets inquiry email address from advertiser data
	 * @param partner Partner object
	 * @returns Promise resolving to array of email addresses
	 */
	async getInquiryEmail(partner: Partner): Promise<string[]> {
		const logPrefix = this.getLogPrefix(partner.name);

		try {
			this.logger.debug(`${logPrefix} Getting inquiry email from advertiser index`);

			const advertiserIndex = await this.getAdvertiserIndex(partner);
			const advertiser = advertiserIndex.find(
				(advertiser) => advertiser?.advertiserAssignedId === partner.accountId,
			);

			if (advertiser?.inquiryEmail) {
				this.logger.debug(`${logPrefix} Found inquiry email: ${advertiser.inquiryEmail}`);
				return [advertiser.inquiryEmail];
			}

			this.logger.debug(`${logPrefix} No inquiry email found, using default`);
			return super.getInquiryEmail(partner);
		} catch (error) {
			this.logger.error(`${logPrefix} Error getting inquiry email: ${error.message}`);
			return super.getInquiryEmail(partner);
		}
	}

	/**
	 * Fetches quote data for a listing
	 * @param partner Partner object
	 * @param listing Listing object
	 * @param quoteDto Quote request data
	 * @returns Promise resolving to quote data
	 */
	async fetchQuote(partner: Partner, listing: Listing, quoteDto: CreateQuoteDto): Promise<Quote> {
		const logPrefix = this.getLogPrefix(partner.name, listing.listingId);

		try {
			this.logger.debug(`${logPrefix} Generating quote for listing`);
			return await this.stayappQuoteService.generateQuote(listing, quoteDto);
		} catch (error) {
			this.logger.error(`${logPrefix} Error generating quote: ${error.message}`);
			throw error;
		}
	}

	/**
	 * Creates a reservation in OwnerRez (not implemented)
	 * @param partner Partner object
	 * @param booking Booking object
	 * @returns Promise resolving to reservation data
	 */
	async createReservation(partner: Partner, booking: Booking): Promise<any> {
		throw new Error('Method not implemented.');
	}

	/**
	 * Cancels a reservation in OwnerRez (not implemented)
	 * @param partner Partner object
	 * @param reservationId Reservation ID
	 * @returns Promise resolving when cancellation is complete
	 */
	async cancelReservation(partner: Partner, reservationId: string): Promise<void> {
		throw new Error('Method not implemented.');
	}

	/**
	 * Prepares email options for sending inquiry to host
	 * @param partner Partner object
	 * @param inquiry Inquiry object
	 * @param listing Listing object
	 * @param user User or Guest object
	 * @param host Host user object
	 * @param emailOptions Email options object
	 * @returns Promise resolving to modified email options
	 */
	async preSendInquiryEmailToHost(
		partner: Partner,
		inquiry: Inquiry,
		listing: Listing,
		user: User | Guest,
		host: User,
		emailOptions: SendEmailOptions,
	): Promise<SendEmailOptions> {
		const logPrefix = this.getLogPrefix(partner.name, listing.listingId);

		try {
			this.logger.debug(`${logPrefix} Preparing inquiry email headers`);

			// Extract phone number from user object
			const phoneNumber = (user?.phone as Phone)?.number
				? (user?.phone as Phone)?.number
				: (user.phone as string);

			// Set email headers for OwnerRez integration
			emailOptions.headers = {
				'X-Inquiry-Listing': (listing._id || listing.id).toString(),
				'X-Inquiry-ExternalListingId': listing.listingId,
				'X-Inquiry-Name': `${user.firstName} ${user.lastName}`,
				'X-Inquiry-Arrival': inquiry.checkIn,
				'X-Inquiry-Departure': inquiry.checkOut,
				'X-Inquiry-Adults': inquiry.guests.toString(),
				'X-Inquiry-Children': inquiry.children.toString(),
				// 'X-Inquiry-Pets': , // Not implemented
				'X-Inquiry-Comments': inquiry.message,
				'X-Inquiry-Phone': phoneNumber,
				'X-Inquiry-Email': user?.email,
				'X-Inquiry-Id': inquiry._id.toString(),
				'X-Inquiry-MessageId': inquiry._id.toString(),
				'X-Inquiry-TravelerSource': 'staywithstay.com',
			};

			this.logger.debug(`${logPrefix} Successfully prepared inquiry email headers`);
			return emailOptions;
		} catch (error) {
			this.logger.error(`${logPrefix} Error preparing inquiry email: ${error.message}`);
			throw error;
		}
	}

	/**
	 * Gets external data for partner (not implemented)
	 * @param partner Partner object
	 * @returns Promise resolving to external data
	 */
	async getPartnerExternalData(partner: Partner): Promise<any> {
		return {};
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
}
