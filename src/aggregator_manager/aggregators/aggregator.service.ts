import { Partner } from '../partner/partner.schema';
import { Injectable } from '@nestjs/common';
import { CalendarDate, Listing } from '@/inventory/listing/listing.schema';
import { CreateQuoteDto } from '@/quote/dto/quote.dto';
import { Quote } from '@/quote/quote.schema';
import { Booking } from '@/booking/booking.schema';
import { AppLogger } from '@/app.logger';
import { UserService } from '@/user/user.service';
import { User } from '@/user/user.schema';
import { SendEmailOptions } from '@/email/email.service';
import { Inquiry } from '@/inquiry/inquiry.schema';
import { Guest } from '@/guest/guest.schema';
import { MongoId } from '@/core/types';
import { ValidatePartnerCredentialsDto, GetAvailableListingsDto } from '../partner/dto/validate-partner.dto';

export const AGGREGATOR_SERVICES = Symbol('AGGREGATOR_SERVICES');

export interface Change {
	propertyId: string;
	changes: Array<string>;
}

@Injectable()
export abstract class AggregatorService {
	constructor(readonly userService: UserService) {}

	abstract readonly logger: AppLogger;

	abstract name: string;

	partners: Partner[];
	partnersById: Map<string, Partner> = new Map();

	abstract secretKeys: string[];

	/**
	 * Input: none
	 * Output: Promise<void>
	 */
	abstract init(): Promise<void>;

	/**
	 * Input:
	 *   partner: Partner
	 *   query?: { offset?: number }
	 * Output: Promise<{ listings: Listing[]; total: number; offset?: number }>
	 */
	abstract getListings(
		partner: Partner,
		query?: { offset?: number },
	): Promise<{ listings: Listing[]; total: number; offset?: number }>;

	/**
	 * Input:
	 *   partner: Partner
	 *   listing: Listing
	 *   quoteDto: CreateQuoteDto
	 * Output: Promise<Quote>
	 */
	abstract fetchQuote(partner: Partner, listing: Listing, quoteDto: CreateQuoteDto): Promise<Quote>;

	/**
	 * Input:
	 *   partner: Partner
	 *   booking: Booking
	 * Output: Promise<any & { id: string }>
	 */
	abstract createReservation(partner: Partner, booking: Booking): Promise<any & { id: string }>;

	/**
	 * Input:
	 *   partner: Partner
	 *   externalReservationId: string
	 * Output: Promise<any>
	 */
	abstract cancelReservation(partner: Partner, externalReservationId: string): Promise<any>;

	/**
	 * Input:
	 *   partner: Partner
	 * Output: Promise<string[]>
	 */
	async getInquiryEmail(partner: Partner) {
		if (!partner.host) return [];
		if ((partner.host as User).email) return [(partner.host as User).email];
		const host = await this.userService.findById(partner.host as unknown as string);
		return host.inquiryEmails?.length ? host.inquiryEmails : host?.email ? [host.email] : [];
	}

	/**
	 * Input:
	 *   partner: Partner
	 * Output: Promise<any>
	 */
	abstract getPartnerExternalData(partner: Partner): Promise<any>;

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
		return emailOptions;
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   fromTime: Date
	 * Output: Promise<Change[]>
	 */
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	async getChanges(partner: Partner, fromTime: Date): Promise<Change[]> {
		return [];
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   propertyId: string
	 * Output: Promise<Listing>
	 */
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	async getListingByPropertyId(partner: Partner, propertyId: string): Promise<Listing> {
		return null;
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   id: MongoId
	 * Output: Promise<void>
	 */
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	async postSync(partner: Partner, id: MongoId): Promise<void> {
		return;
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   listing: Listing
	 * Output: Promise<void>
	 */
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	async postCreateListing(partner: Partner, listing: Listing): Promise<void> {
		return;
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   listing: Listing
	 * Output: Promise<void>
	 */
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	async preDeleteListing(partner: Partner, listing: Listing): Promise<void> {
		return;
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
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		partner: Partner,
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		propertyId: string,
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		dateFrom?: Date | string,
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		dateTo?: Date | string,
	): Promise<CalendarDate[]> {
		return null;
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   propertyId: string
	 *   dateFrom?: Date | string
	 *   dateTo?: Date | string
	 * Output: Promise<CalendarDate[]>
	 */
	async getMinStayChanges(
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		partner: Partner,
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		propertyId: string,
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		dateFrom?: Date | string,
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		dateTo?: Date | string,
	): Promise<CalendarDate[]> {
		return null;
	}

	/**
	 * Input:
	 *   partner: Partner
	 *   propertyId: string
	 * Output: Promise<Partial<Listing>>
	 */
	async getStaticDetailsChanges(
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		partner: Partner,
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		propertyId: string,
	): Promise<Partial<Listing>> {
		return null;
	}

	/**
	 * Validates partner credentials (optional implementation)
	 * Input: dto: ValidatePartnerCredentialsDto
	 * Output: Promise<any>
	 */
	async validateCredentials?(dto: ValidatePartnerCredentialsDto): Promise<any>;

	/**
	 * Fetches available listings for selection (optional implementation)
	 * Input: dto: GetAvailableListingsDto
	 * Output: Promise<any>
	 */
	async getAvailableListings?(dto: GetAvailableListingsDto): Promise<any>;
}
