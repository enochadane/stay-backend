import { AppLogger } from '@/app.logger';
import { BadRequestException, forwardRef, Inject, Injectable } from '@nestjs/common';
import { MongoId, Request } from '@/core/types';
import { PartnerService } from './partner/partner.service';
import { AGGREGATOR_SERVICES } from './aggregators/aggregator.service';
import { AggregatorService } from './aggregators/aggregator.service';
import { Partner } from './partner/partner.schema';
import { CalendarDate, Listing } from '../inventory/listing/listing.schema';
import { CreateQuoteDto } from '@/quote/dto/quote.dto';
import { Booking } from '@/booking/booking.schema';
import { ListingService } from '../inventory/listing/services/listing.service';
import { Cron } from '@nestjs/schedule';
import { SCHEDULE_NEVER } from '@/core';
import _ from 'lodash';
import { SendEmailOptions } from '@/email/email.service';
import { Inquiry } from '@/inquiry/inquiry.schema';
import { Guest } from '@/guest/guest.schema';
import { User } from '@/user/user.schema';
import { ListingImagesMigrationService } from '@/migration/services/listings-images.migration.service';
import { RentalsUnitedChangeQuery, RentalsUnitedChangeType } from './aggregators/rentals_united/rentals-united.service';
import { ListingCalendarService } from '@/inventory/listing/services/listing-calendar.service';

/**
 * Service class for managing property aggregator integrations.
 * Coordinates interactions between different property management
 * systems and booking platforms. Handles synchronization,
 * data transformation, and integration management across
 * multiple external providers and internal systems.
 */
@Injectable()
export class AggregatorManagerService {
	readonly logger = new AppLogger(AggregatorManagerService.name);

	private partners: (Partner & { service: AggregatorService })[] = [];
	private lastSyncedAt = new Date(new Date().getTime() - 1000 * 60 * 60 * 24);

	constructor(
		@Inject(forwardRef(() => PartnerService))
		private readonly partnerService: PartnerService,
		@Inject(AGGREGATOR_SERVICES) private readonly aggregatorServices: AggregatorService[],
		@Inject(forwardRef(() => ListingService))
		private readonly listingService: ListingService,
		private readonly listingImagesMigrationService: ListingImagesMigrationService,
		private readonly listingCalendarService: ListingCalendarService,
	) {
		this.init().catch((error) => this.logger.error(error));
		// this.importAllChanges();
	}

	/**
	 * Input: none
	 * Output: Promise<void>
	 */
	async init() {
		for (const aggregatorService of this.aggregatorServices) {
			await aggregatorService.init();
			const partners = await this.partnerService.find({
				aggregator: aggregatorService.name,
				enabled: true,
			});
			for (const partner of partners) {
				partner.memory = {
					secrets: this.partnerService.decode(partner.secrets) as Record<string, any>,
				};
			}
			aggregatorService.partners = partners;
			for (const partner of partners) {
				this.partners.push({ ...partner.toJSON(), service: aggregatorService });
			}
		}
		this.logger.log('Aggregator manager initialized');
	}

	/**
	 * Input: none
	 * Output: Promise<{ aggregator: string; secretKeys: string[] }[]>
	 */
	async getSecretKeys() {
		return this.aggregatorServices.map((service) => ({
			aggregator: service.name,
			secretKeys: service.secretKeys,
		}));
	}

	/**
	 * Input: partnerOrHostId: MongoId
	 * Output: Promise<Partner & { service: AggregatorService }>
	 */
	async getPartnerByIdOrHostId(partnerOrHostId: MongoId) {
		return this.partners.find(
			(partner) =>
				partner.id.toString() === partnerOrHostId.toString() ||
				partner.host.toString() === partnerOrHostId.toString(),
		);
	}

	/**
	 * Input: aggregator: string
	 * Output: Promise<(Partner & { service: AggregatorService })[]>
	 */
	async getPartnersByAggregator(aggregator: string) {
		return this.partners.filter((partner) => partner.service.name === aggregator);
	}

	/**
	 * Input:
	 *   partnerOrHostId: MongoId
	 *   query?: { offset?: number }
	 * Output: Promise<{ listings: Listing[]; total: number; offset?: number }>
	 */
	async getListings(
		partnerOrHostId: MongoId,
		query?: { offset?: number },
	): Promise<{ listings: Listing[]; total: number; offset?: number }> {
		const partner = await this.getPartnerByIdOrHostId(partnerOrHostId);
		return partner.service.getListings(partner, query);
	}

	/**
	 * Input:
	 *   partnerOrHostId: MongoId
	 *   propertyId: string
	 * Output: Promise<Listing>
	 */
	async getListingByPropertyId(partnerOrHostId: MongoId, propertyId: string): Promise<Listing> {
		const partner = await this.getPartnerByIdOrHostId(partnerOrHostId);
		return partner.service.getListingByPropertyId(partner, propertyId);
	}

	/**
	 * Input:
	 *   listingId: MongoId
	 *   quoteDto: CreateQuoteDto
	 * Output: Promise<any>
	 */
	async fetchQuote(listingId: MongoId, quoteDto: CreateQuoteDto) {
		const listing = await this.listingService.findById(listingId);
		const partner = await this.getPartnerByIdOrHostId(listing.host as MongoId);
		return partner.service.fetchQuote(partner, listing, quoteDto);
	}

	/**
	 * Input:
	 *   partnerOrHostId: MongoId
	 *   booking: Booking
	 * Output: Promise<any>
	 */
	async createReservation(partnerOrHostId: MongoId, booking: Booking) {
		const partner = await this.getPartnerByIdOrHostId(partnerOrHostId);
		return partner.service.createReservation(partner, booking);
	}

	/**
	 * Input:
	 *   partnerOrHostId: MongoId
	 *   reservationId: string
	 * Output: Promise<any>
	 */
	async cancelReservation(partnerOrHostId: MongoId, reservationId: string) {
		const partner = await this.getPartnerByIdOrHostId(partnerOrHostId);
		return partner.service.cancelReservation(partner, reservationId);
	}

	/**
	 * Input:
	 *   inquiry: Inquiry
	 *   listing: Listing
	 *   user: User | Guest
	 *   host: User
	 *   emailOptions: SendEmailOptions
	 * Output: Promise<SendEmailOptions>
	 */
	async preSendInquiryEmailToHost(
		inquiry: Inquiry,
		listing: Listing,
		user: User | Guest,
		host: User,
		emailOptions: SendEmailOptions,
	): Promise<SendEmailOptions> {
		const partner = await this.getPartnerByIdOrHostId(host.id);
		if (!partner) {
			return null;
		}
		return partner.service.preSendInquiryEmailToHost(partner, inquiry, listing, user, host, emailOptions);
	}

	/**
	 * Input:
	 *   partnerOrHostId: MongoId
	 *   propertyId: string
	 * Output: Promise<{ id: MongoId; isNew: boolean } | null>
	 */
	async syncByPropertyId(partnerOrHostId: MongoId, propertyId: string) {
		const partner = await this.getPartnerByIdOrHostId(partnerOrHostId);

		const inquiryEmails = await partner.service.getInquiryEmail(partner);
		const externalData = await partner.service.getPartnerExternalData(partner);
		partner.externalData = externalData;
		await this.partnerService.updateOne({ _id: partner.id }, { $set: { externalData } });
		await this.partnerService.updateInquiryEmails(partner, inquiryEmails);

		const fetchedListing = await this.getListingByPropertyId(partner.id, propertyId);

		if (!fetchedListing) {
			this.logger.log(`Listing ${propertyId} not found in partner ${partner.service.name}`);
			return null;
		}

		if (partner.includeListingIds?.length && !partner.includeListingIds.includes(fetchedListing.listingId)) {
			this.logger.log(`Listing ${fetchedListing.listingId} not included in partner ${partner.service.name}`);
			return null;
		}

		if (partner.excludeListingIds?.length && partner.excludeListingIds.includes(fetchedListing.listingId)) {
			this.logger.log(`Listing ${fetchedListing.listingId} excluded from partner ${partner.service.name}`);
			return null;
		}

		const oldListing = await this.listingService.findOne(
			{
				listingId: fetchedListing.listingId,
				provider: partner.service.name.toLowerCase(),
			},
			{ fields: ['listingId', '_id', 'id'] },
		);

		let id: MongoId = null,
			isNew = false;
		if (!oldListing) {
			const newListing = await this.listingService.create(fetchedListing);
			await partner.service.postCreateListing(partner, newListing);
			id = newListing._id;
			isNew = true;
		} else {
			await this.listingService.updateOne(
				{ _id: oldListing._id },
				{ $set: { ...fetchedListing, lastChange: new Date() } },
			);
			id = oldListing._id;
		}

		this.listingImagesMigrationService.migrate([id], false).catch((error) => this.logger.error(error));

		const listingsWithExternalParentId = await this.listingService.find({
			externalParentId: propertyId,
			provider: partner.service.name.toLowerCase(),
		});

		for (const listing of listingsWithExternalParentId) {
			const parentListing = await this.listingService.findOne({
				listingId: listing.externalParentId,
				provider: partner.service.name.toLowerCase(),
			});
			if (parentListing && !parentListing._id.equals(listing.parentListing as MongoId)) {
				await this.listingService.updateOne(
					{ _id: listing._id },
					{ $set: { parentListing: parentListing._id } },
				);
			}
		}
		await partner.service.postSync(partner, id);

		return { id, isNew };
	}

	/**
	 * Input:
	 *   partnerOrHostId: MongoId
	 *   offset: number
	 *   isNestedCall: boolean
	 * Output: Promise<{ created: any[]; updated: any[]; createdCount: number; updatedCount: number; total: number }>
	 */
	async sync(partnerOrHostId: MongoId, offset: number = 0, isNestedCall: boolean = false) {
		this.logger.debug('Calling getPartnerByIdOrHostId');
		const partner = await this.getPartnerByIdOrHostId(partnerOrHostId);

		if (!isNestedCall) {
			const inquiryEmails = await partner.service.getInquiryEmail(partner);
			const externalData = await partner.service.getPartnerExternalData(partner);
			partner.externalData = externalData;
			await this.partnerService.updateOne({ _id: partner.id }, { $set: { externalData } });
			await this.partnerService.updateInquiryEmails(partner, inquiryEmails);
		}

		this.logger.debug('Calling getListings');
		const listingsResponse = await this.getListings(partner.id, { offset });

		let fetchedListings = listingsResponse.listings;
		const fetchedListingsCount = fetchedListings.length;
		const total = listingsResponse.total;

		if (partner.includeListingIds?.length) {
			fetchedListings = fetchedListings.filter((listing) =>
				partner.includeListingIds.includes(listing.listingId),
			);
		}

		if (partner.excludeListingIds?.length) {
			fetchedListings = fetchedListings.filter(
				(listing) => !partner.excludeListingIds.includes(listing.listingId),
			);
		}

		let report = { created: [], updated: [], createdCount: 0, updatedCount: 0, total: 0 };

		if (!fetchedListings?.length) return report;

		const listingIds = fetchedListings.map((data) => data.listingId).filter(Boolean);
		if (listingIds.length !== fetchedListings.length) {
			this.logger.error(`Some listings have no listingId`);
			return report;
		}
		if (!listingIds.length) return report;

		const oldListings = await this.listingService.find(
			{
				listingId: { $in: listingIds },
				// provider: partner.service.name.toLowerCase(),
			},
			{ fields: ['listingId', '_id', 'id'] },
		);

		for (const fetchedListing of fetchedListings) {
			const oldListing = oldListings.find((oldListing) => oldListing.listingId === fetchedListing.listingId);
			let id: MongoId = null;
			if (!oldListing) {
				const newListing = await this.listingService.create(fetchedListing);
				await partner.service.postCreateListing(partner, newListing);
				id = newListing._id;
				report.created.push(newListing._id.toString());
				report.createdCount++;
			} else {
				const updatedAcknowledged = await this.listingService.updateMany(
					{ listingId: fetchedListing.listingId },
					{ $set: { ...fetchedListing, lastChange: new Date() } },
				);
				id = oldListing._id;
				report.updated.push(oldListing._id.toString());
				report.updatedCount += updatedAcknowledged.modifiedCount;
			}
			await partner.service.postSync(partner, id);
		}
		this.logger.debug(
			{ offset, ...report },
			`Synced listings from ${partner.service.name}. Partner: ${partner.name}`,
		);
		if (total > offset + fetchedListingsCount) {
			const nextReport = await this.sync(partner.id, offset + fetchedListingsCount, true);
			const created = _.uniq([...report.created, ...nextReport.created]);
			const updated = _.uniq([...report.updated, ...nextReport.updated]);
			report = {
				created,
				updated,
				createdCount: created.length,
				updatedCount: updated.length,
				total: created.length + updated.length,
			};
		}

		if (!isNestedCall) {
			this.listingImagesMigrationService
				.migrate([...report.created, ...report.updated], false)
				.catch((error) => this.logger.error(error));

			const listingsWithExternalParentId = await this.listingService.find({
				externalParentId: { $exists: true },
				provider: partner.service.name.toLowerCase(),
			});

			for (const listing of listingsWithExternalParentId) {
				const parentListing = await this.listingService.findOne({
					listingId: listing.externalParentId,
					provider: partner.service.name.toLowerCase(),
				});
				if (parentListing && !parentListing._id.equals(listing.parentListing as MongoId)) {
					await this.listingService.updateOne(
						{ _id: listing._id },
						{ $set: { parentListing: parentListing._id } },
					);
				}
			}
		}

		return report;
	}

	/**
	 * Input:
	 *   partnerOrHostId: MongoId
	 *   fromTime: Date
	 * Output: Promise<void>
	 */
	async syncChanges(partnerOrHostId: MongoId, fromTime: Date) {
		const partner = await this.getPartnerByIdOrHostId(partnerOrHostId);
		this.logger.log(`Syncing changes for partner ${partner.service.name}: ${partnerOrHostId}`);
		const changes = await partner.service.getChanges(partner, fromTime);
		for (const change of changes) {
			await this.syncByPropertyId(partner.id, change.propertyId);
		}
		this.logger.log(`Synced changes for partner ${partner.service.name}: ${partnerOrHostId}`);
	}

	/**
	 * Input:
	 *   req: Request
	 * Output: Promise<void>
	 */
	async syncRentalsUnitedWebhookChanges(req: Request) {
		const { DateFrom, DateTo, PropertyId, Type } = (req.query || {}) as unknown as RentalsUnitedChangeQuery;

		if (!Type) {
			throw new BadRequestException('Type is required');
		}
		if (!PropertyId) {
			throw new BadRequestException('PropertyId is required');
		}

		const [partner] = await this.getPartnersByAggregator('rentals_united');
		if (!partner) {
			throw new BadRequestException('Partner not found');
		}

		const listing = await this.listingService.findOne({
			listingId: PropertyId,
			provider: partner.service.name.toLowerCase(),
		});

		if (!listing) {
			throw new BadRequestException(`Listing for propertyId: ${PropertyId} not found`);
		}

		let calendar: CalendarDate[] = [];
		switch (Type) {
			case RentalsUnitedChangeType.PropertyAvailability:
			case RentalsUnitedChangeType.PropertyPrice:
			case RentalsUnitedChangeType.PropertyCalendar:
			case RentalsUnitedChangeType.PropertyChangeover:
				calendar = await partner.service.getAvailabilityChanges(partner, PropertyId, DateFrom, DateTo);
				await this.listingCalendarService.updateCalendar(listing._id, { calendar });
				break;
			case RentalsUnitedChangeType.PropertyMinStay:
				calendar = await partner.service.getMinStayChanges(partner, PropertyId, DateFrom, DateTo);
				await this.listingCalendarService.updateCalendar(listing._id, { calendar });
				break;
			case RentalsUnitedChangeType.PropertyStaticDetails:
				const staticDetails = await partner.service.getStaticDetailsChanges(partner, PropertyId);
				await this.listingService.updateOne({ _id: listing._id }, { $set: staticDetails });
				await this.listingImagesMigrationService.migrate([listing._id], false);
				break;

			default:
				throw new BadRequestException(`Unsupported webhook type: ${Type}`);
		}
	}

	/**
	 * Input:
	 *   aggregator: string
	 *   req: Request
	 * Output: Promise<void>
	 */
	async syncWebhookChanges(aggregator: string, req: Request) {
		switch (aggregator) {
			case 'rentals_united':
				await this.syncRentalsUnitedWebhookChanges(req);
				break;
			default:
				throw new BadRequestException(`Unsupported webhook aggregator: ${aggregator}`);
		}
	}

	/**
	 * Input: none
	 * Output: Promise<void>
	 */
	@Cron(process.env.AGGREGATOR_IMPORT_ALL_SCHEDULE || SCHEDULE_NEVER)
	async importAll() {
		this.logger.log('Start');

		if (!this.partners) await this.init();

		for (const partner of this.partners) {
			try {
				const report = await this.sync(partner.id);
				this.logger.debug(report, `Final report from ${partner.service.name}. Partner: ${partner.name}`);
				await this.partnerService.updateOne(
					{ _id: partner.id },
					{ $set: { lastSyncedAt: new Date(), lastSyncError: null } },
				);
			} catch (error) {
				this.logger.error(error);
				await this.partnerService.updateOne(
					{ _id: partner.id },
					{ $set: { lastSyncError: JSON.stringify(error, null, 4) } },
				);
			}
		}

		this.logger.log('End');
	}

	/**
	 * Input: none
	 * Output: Promise<void>
	 */
	@Cron(process.env.AGGREGATOR_IMPORT_ALL_CHANGES_SCHEDULE || SCHEDULE_NEVER)
	async importAllChanges() {
		this.logger.log('Start');

		try {
			if (!this.partners) await this.init();

			await Promise.all(
				this.partners.map(async (partner) => {
					await this.syncChanges(partner.id, this.lastSyncedAt);
				}),
			);
		} catch (error) {
			this.logger.error(error);
		}

		this.logger.log('End');
	}

	/**
	 * Input:
	 *   partnerOrHostId: MongoId
	 *   listing: Listing
	 * Output: Promise<void>
	 */
	async preDeleteListing(partnerOrHostId: MongoId, listing: Listing) {
		const partner = await this.getPartnerByIdOrHostId(partnerOrHostId);
		if (!partner) {
			this.logger.debug(`Partner ${partnerOrHostId} not found for listing ${listing.listingId}`);
			return;
		}
		return partner.service.preDeleteListing(partner, listing);
	}
}
