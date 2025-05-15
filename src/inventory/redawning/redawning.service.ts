import { AppLogger } from '@/app.logger';
import { Inject, Injectable, forwardRef } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Axios } from 'axios';
import { _omit, _sortBy, camelCaseKeys, wait } from '@/core/utils';
import { RedawningDateParserService } from './date-parser.service';
import { Listing } from '../listing/listing.schema';
import { uuid } from '@/core/utils';
import { ListingService } from '../listing/services/listing.service';
import { InventoryV3Service } from '../inventory_v3/inventory_v3.service';
import { BusinessError } from '@/common/business-error';
import dayjs from '@/core/dayjs';
import Bottleneck from 'bottleneck';
import { Cron } from '@nestjs/schedule';
import { CalendarMigrateService } from '@/migration/services/calendar-migration.service';

const REDAWNING_UPDATE_INTERVAL = 1000 * 60 * 60 * 24 * 7; // 7 days

export type RedawningCreateReservationInput = {
	quoteId: string;
	firstName: string;
	lastName: string;
	email: string;
	notes?: string;
	homePhone?: string;
	mobilePhone?: string;
	channelReservationId?: string;
	address: {
		streetAddress?: string;
		city?: string;
		province?: string;
		postalCode?: string;
		country?: string;
	};
};

/**
 * Service class for managing RedAwning property integrations.
 * Provides comprehensive functionality for synchronizing and
 * managing property data from RedAwning's platform. Handles
 * property imports, updates, availability synchronization,
 * and booking operations while maintaining data consistency
 * between systems.
 */
@Injectable()
export class RedawningService {
	readonly logger = new AppLogger(RedawningService.name);
	axios: Axios;
	hostId: string;

	constructor(
		private readonly configService: ConfigService,
		private readonly dateParserService: RedawningDateParserService,
		private readonly inventoryV3Service: InventoryV3Service,
		@Inject(forwardRef(() => ListingService))
		private readonly listingService: ListingService,
		private readonly calendarMigrateService: CalendarMigrateService,
	) {
		this.axios = new Axios({
			baseURL: this.configService.get('REDAWNING_API_URL'),
			headers: {
				'x-api-key': this.configService.get('REDAWNING_API_KEY'),
			},
		});

		this.hostId = this.configService.get('REDAWNING_HOST_ID');

		const importListings = this.configService.get('REDAWNING_IMPORT_ALL_LISTINGS');
		if (importListings === 'true' || importListings === true) {
			wait(5000).then(() => this.importAllRedawningListings());
		}
		// wait(5000).then(() => this.fixRedawningListingToNewSchema());
		// wait(5000).then(() => this.syncAvailableDatesForAll());
		// wait(5000).then(() => this.importRedawningChanges());
		// wait(5000).then(() => this.syncLastStatusUpdate());
	}

	/**
	 * @param response any
	 * @param isArray boolean
	 * @returns any
	 */
	parseResponse(response: any, isArray: boolean = false) {
		const data = JSON.parse(response.data);

		const failed = response.status !== 200 || !data || (isArray && data.length !== 0 && !data.length);

		if (failed) {
			const message = 'Redawning Error: ' + (data?.message || data?.Message || 'Error fetching listings.');
			this.logger.warn({ response }, message);
			throw new BusinessError('INTERNAL_SERVER_ERROR', message, { data });
		}
		return camelCaseKeys(data);
	}

	/**
	 * @param limit number
	 * @param offset number
	 * @param tid string
	 * @param retry number
	 * @returns Promise<Listing[]>
	 */
	async fetchListings(limit: number = 10, offset: number = 0, tid: string, retry = 3): Promise<Listing[]> {
		try {
			const response = await this.axios.get('/listings', {
				params: {
					offset,
					limit,
					tid,
				},
			});
			const listings = this.parseResponse(response, true).map((listing) =>
				this.dateParserService.parseRedawningListing(listing),
			);

			this.logger.debug({ tid, offset, limit, listings: listings.length }, 'Fetched listings from RedAwning');
			return listings;
		} catch (error) {
			if (limit > 1) {
				const halfLimit = Math.floor(limit / 2);
				let firstHalf = [],
					secondHalf = [];
				try {
					firstHalf = await this.fetchListings(halfLimit, offset, tid, retry);
				} catch (error) {
					this.logger.warn({ tid, offset, limit, error }, 'Failed to fetch listings');
				}
				try {
					secondHalf = await this.fetchListings(limit - halfLimit, offset + halfLimit, tid, retry);
				} catch (error) {
					this.logger.warn({ tid, offset, limit, error }, 'Failed to fetch listings');
				}
				const listings = [...(firstHalf || []), ...(secondHalf || [])];
				return listings.length ? listings : null;
			}
			if (retry > 0) {
				this.logger.debug({ tid, offset, limit, retry }, 'Retrying fetching listings from RedAwning');
				return this.fetchListings(limit, offset, tid, retry - 1);
			}

			this.logger.error({ tid, offset, limit, error }, 'Failed to fetch listings');
			return null;
		}
	}

	/**
	 * @param listingId string
	 * @returns Promise<Listing>
	 */
	async fetchListing(listingId: string) {
		const response = await this.axios.get(`/listings/${listingId}`);
		return this.dateParserService.parseRedawningListing(this.parseResponse(response));
	}

	/**
	 * @param limit number
	 * @param offset number
	 * @param tid string
	 * @param since number
	 * @param retry number
	 * @returns Promise<any[]>
	 */
	async fetchChanges(limit: number = 10, offset: number = 0, tid: string, since: number, retry = 3) {
		try {
			const response = await this.axios.get('/changes', {
				params: {
					offset,
					limit,
					tid,
					since,
				},
			});
			return this.parseResponse(response, true);
		} catch (error) {
			this.logger.warn(error);
			if (retry > 0) {
				this.logger.debug({ tid, offset, limit, since, retry }, 'Retrying fetching changes from RedAwning');
				return this.fetchChanges(limit, offset, tid, since, retry - 1);
			}
			return [];
		}
	}

	/**
	 * @param listingId string
	 * @param checkIn string
	 * @param checkOut string
	 * @param adults number
	 * @param children number
	 * @returns Promise<any>
	 */
	async fetchQuote(listingId: string, checkIn: string, checkOut: string, adults: number = 2, children: number = 0) {
		const response = await this.axios.get(`/listings/${listingId}/quote`, {
			params: {
				checkin: checkIn,
				checkout: checkOut,
				numadults: adults,
				numchild: children,
			},
		});
		return this.parseResponse(response);
	}

	/**
	 * @param listingId string
	 * @returns Promise<any>
	 */
	async fetchPrice(listingId: string) {
		const response = await this.axios.get(`/listings/${listingId}/price`);
		return this.parseResponse(response);
	}

	/**
	 * @param listingId string
	 * @returns Promise<any>
	 */
	async fetchCico(listingId: string) {
		const response = await this.axios.get(`/listings/${listingId}/cico`);
		return this.parseResponse(response);
	}

	/**
	 * @param listingId string
	 * @returns Promise<any>
	 */
	async fetchContent(listingId: string) {
		const response = await this.axios.get(`/listings/${listingId}/content`);
		return this.parseResponse(response).content;
	}

	/**
	 * @param listingId string
	 * @returns Promise<any>
	 */
	async fetchStatus(listingId: string) {
		const response = await this.axios.get(`/listings/${listingId}/status`);
		return this.parseResponse(response);
	}

	/**
	 * @param listingId string
	 * @param range number
	 * @param startDate string
	 * @returns Promise<{date: string, numAvailable: number}[]>
	 */
	async fetchAvailabilities(
		listingId: string,
		range: number = 30,
		startDate: string,
	): Promise<
		{
			date: string;
			numAvailable: number;
		}[]
	> {
		const response = await this.axios.get(`/listings/${listingId}/availabledates`, {
			params: {
				range,
				start_date: startDate,
			},
		});
		return this.parseResponse(response, true);
	}

	/**
	 * @param listingId string
	 * @returns Promise<{period: {periodEnd: string, expires: any, notes: string[], periodStart: string, created: string, type: string, updated: string}}[]>
	 */
	async fetchUnavailabilities(listingId: string): Promise<
		{
			period: {
				periodEnd: string;
				expires: any;
				notes: string[];
				periodStart: string;
				created: string;
				type: string;
				updated: string;
			};
		}[]
	> {
		const response = await this.axios.get(`/listings/${listingId}/availability`);
		return this.parseResponse(response).availability;
	}

	/**
	 * @param input RedawningCreateReservationInput
	 * @returns Promise<any>
	 */
	async createReservation(input: RedawningCreateReservationInput) {
		const response = await this.axios.post(`/reservations`, {
			quote_id: input.quoteId,
			first_name: input.firstName,
			last_name: input.lastName,
			email: input.email,
			notes: input.notes,
			home_phone: input.homePhone,
			mobile_phone: input.mobilePhone,
			channel_reservation_id: input.channelReservationId,
			address: {
				street_address: input.address?.streetAddress,
				city: input.address?.city,
				province: input.address?.province,
				postal_code: input.address?.postalCode,
				country: input.address?.country,
			},
		});

		const externalReservationData = this.parseResponse(response);
		externalReservationData.id = externalReservationData.reservationId;
		return externalReservationData;
	}

	/**
	 * @param reservationId string
	 * @returns Promise<any>
	 */
	async cancelReservation(reservationId: string) {
		const response = await this.axios.delete(`/reservations/${reservationId}`);
		return this.parseResponse(response);
	}

	/**
	 * @param limit number
	 * @param offset number
	 * @param tid string
	 * @returns Promise<Listing[]>
	 */
	async syncRedawningListings(limit: number = 10, offset: number = 0, tid: string = null): Promise<Listing[]> {
		const fetchedListings = await this.fetchListings(limit, offset, tid);

		if (!fetchedListings) return null;
		const listings: Listing[] = [];
		const oldListings = await this.listingService.find(
			{
				listingId: { $in: fetchedListings.map((data) => data.listingId) },
			},
			{ fields: ['listingId', '_id', 'id'] },
		);

		// await this.inventoryV3Service.syncPGListings(fetchedListings);

		const result = { created: 0, updated: 0 };
		for (const fetchedListing of fetchedListings) {
			const oldListing = oldListings.find((oldListing) => oldListing.listingId === fetchedListing.listingId);
			fetchedListing.hostId = this.hostId;
			fetchedListing.location = [
				fetchedListing.content.location.geoCode.lng,
				fetchedListing.content.location.geoCode.lat,
			];
			if (!oldListing) {
				fetchedListing.statusHistory = [
					{
						...fetchedListing.status,
						createdAt: new Date(),
					},
				];
				listings.push(await this.listingService.create(fetchedListing));
				result.created++;
				continue;
			}
			await this.listingService.updateMany(
				{ listingId: fetchedListing.listingId },
				{ $set: { ...fetchedListing, lastChange: new Date() } },
			);
			result.updated++;
			listings.push(oldListing);
		}
		this.logger.debug({ tid, offset, limit, ...result }, 'Synced listings from RedAwning');
		try {
			await this.calendarMigrateService.migrate(
				listings.map((listing) => listing._id),
				false,
				true,
			);
		} catch (error) {
			this.logger.warn({ error }, 'Error migrating calendar');
		}
		return listings;
	}

	/**
	 * @param listingId string
	 * @param force boolean
	 * @returns Promise<Listing>
	 */
	async syncRedawningListing(listingId: string, force = false) {
		const oldListing = await this.listingService.findOne({ listingId });

		if (
			!force &&
			oldListing &&
			oldListing.lastChangeAt?.getTime() > new Date().getTime() - REDAWNING_UPDATE_INTERVAL
		) {
			return oldListing;
		}

		const newListing = await this.fetchListing(listingId);

		await this.inventoryV3Service.syncPGListings([newListing]);

		newListing.hostId = this.hostId;
		newListing.location = [newListing.content.location.geoCode.lng, newListing.content.location.geoCode.lat];
		if (!oldListing) {
			newListing.statusHistory = [{ ...newListing.status, createdAt: new Date() }];
			return await this.listingService.create(newListing);
		}
		newListing.lastStatusUpdate = new Date();
		newListing.lastChangeAt = new Date();
		await this.listingService.updateMany({ listingId }, { $set: newListing });
		return newListing;
	}

	/**
	 * @returns Promise<void>
	 */
	@Cron(process.env.REDAWNING_IMPORT_ALL_SCHEDULE)
	async importAllRedawningListings() {
		const tid = uuid();
		let offset = 0;
		const limit = 35;

		this.logger.log({ tid }, 'Importing all listings from RedAwning');

		const limiter = new Bottleneck({ maxConcurrent: 5 });

		let completed = false;

		const sync = async () => {
			this.logger.debug({ limit, offset }, `Fetching listings`);
			offset += limit;
			const listings = await this.syncRedawningListings(limit, offset - limit, tid);
			this.logger.debug({ limit, offset }, `syncRedawningListings`);
			if (listings?.length === 0) {
				completed = true;
			}
		};

		const limitedSync = limiter.wrap(sync);
		await limitedSync();
		while (!completed) {
			const promises = [];
			for (let i = 0; i < 100; i++) {
				promises.push(limitedSync());
			}
			await Promise.allSettled(promises);
		}

		this.logger.log({ tid }, 'Finished importing all listings from RedAwning');
	}

	/**
	 * @param listingId string
	 * @param log boolean
	 * @returns Promise<void>
	 */
	async fixRedawningListingToNewSchema(listingId?: string, log = true) {
		const where = listingId ? { listingId, schemaUpdated: false } : { provider: 'redawning', schemaUpdated: false };
		const total = await this.listingService.count(where);
		if (log) this.logger.log({ total }, 'Starting fixing redawning listing to new schema');
		const limit = 100;
		let done = 0;
		const limiter = new Bottleneck({
			maxConcurrent: 10,
		});

		while (done < total) {
			if (log) this.logger.log({ done, limit }, 'Finding listings.');
			const listings = await this.listingService._model
				.find(where)
				.limit(limit)
				.select([
					'_id',
					'content.location',
					'pricePeriods',
					'availability',
					'cico',
					'feeSchedules',
					'cicoTimes',
					'price',
				])
				.exec();
			this.logger.log({ done, limit, listings: listings.length }, 'Found listings.');
			if (!listings?.length) break;
			// const newListings = [];
			this.logger.log({ done, limit, listings: listings.length }, 'Found listings.');
			await Promise.allSettled(
				listings.map(async (listing) => {
					this.dateParserService.parseRedawningListing(listing);
					listing.schemaUpdated = true;
					const updates = _omit(listing, ['content']);
					updates['content.location'] = listing.content?.location;
					await limiter.schedule(() =>
						this.listingService.updateOne({ _id: listing._id }, { $set: updates }),
					);
				}),
			);

			done += listings.length;
			if (log) this.logger.log({ done, total }, 'Fixed redawning listing to new schema');
		}

		if (log) this.logger.log({ total }, 'Finished fixing redawning listing to new schema');
	}

	/**
	 * @returns Promise<void>
	 */
	async syncAvailableDatesForAll() {
		const where = {
			provider: 'redawning',
			$or: [
				{ lastAvailabilityUpdate: { $exists: false } },
				{ lastAvailabilityUpdate: { $lt: dayjs().subtract(7, 'day').toDate() } },
			],
			'status.open': true,
		};
		const total = await this.listingService.count(where);
		this.logger.log({ total }, 'Starting sync available dates for all listings');
		const limit = 10;
		let done = 0;
		while (done < total) {
			const listings = await this.listingService.find(where, {
				limit,
				populate: ['listingId', 'timezoneOffset'],
			});
			await Promise.allSettled(
				listings.map((listing) => this.syncAvailableDates(listing.listingId, listing.timezoneOffset, false)),
			);
			done += listings.length;
			this.logger.log({ done, total }, 'Synced available dates');
		}

		this.logger.log({ total }, 'Finished sync available dates for all listings');
	}

	/**
	 * @param listingId string
	 * @param timezoneOffset number
	 * @param log boolean
	 * @returns Promise<void>
	 */
	async syncAvailableDates(listingId: string, timezoneOffset?: number, log = true) {
		if (!listingId) {
			this.logger.warn({ listingId }, 'listingId is required');
			return;
		}
		if (!timezoneOffset || timezoneOffset !== 0) {
			const listing = await this.listingService.findOne({ listingId });
			if (!listing) {
				this.logger.warn({ listingId }, 'Listing not found');
				return;
			}
			timezoneOffset = listing.timezoneOffset;
		}
		if (log) this.logger.log({ listingId }, 'Syncing available dates from RedAwning');

		const availabilitiesA = [];
		let availabilities = [];
		try {
			availabilities = await this.fetchAvailabilities(listingId, 365, new Date().toISOString().split('T')[0]);
		} catch (error) {
			this.logger.warn({ listingId, error }, 'Error fetching availabilities from RedAwning');
			const status = await this.fetchStatus(listingId);
			await this.listingService.updateStatusByListingId(listingId, status);
			return;
		}
		availabilities = _sortBy(availabilities, 'date');

		for (const availability of availabilities) {
			if (availability.numAvailable > 0) continue;
			const lastUnAvailability = availabilitiesA[availabilitiesA.length - 1];
			const periodStart = availability.date;
			const periodEnd = availability.date;
			const isNewPeriod =
				!lastUnAvailability ||
				dayjs(lastUnAvailability.period.periodEnd).add(1, 'day').format('YYYY-MM-DD') !== periodStart;
			if (isNewPeriod) {
				availabilitiesA.push({
					period: {
						created: new Date(),
						updated: new Date(),
						periodStart,
						periodEnd,
						type: 'NotAvailable',
						source: 'redawning-availabledates',
					},
				});
				continue;
			}
			lastUnAvailability.period.periodEnd = periodEnd;
		}
		let unAvailabilities = [];
		try {
			unAvailabilities = await this.fetchUnavailabilities(listingId);
		} catch (error) {
			this.logger.warn({ listingId, error }, 'Error fetching availabilities from RedAwning');
			const status = await this.fetchStatus(listingId);
			await this.listingService.updateStatusByListingId(listingId, status);
			// return;
		}

		unAvailabilities = _sortBy(unAvailabilities, 'period.periodStart');

		const availabilitiesB = [];
		for (const { period } of unAvailabilities) {
			availabilitiesB.push({
				period: {
					...period,
					created: new Date(period.created),
					updated: new Date(period.updated),
				},
			});
		}

		// Merge availabilitiesA and availabilitiesB
		const availability = this.mergeAvailabilities(availabilitiesA, availabilitiesB);

		await this.listingService.updateOne(
			{ listingId },
			{
				$set: {
					availability,
					lastAvailabilityUpdate: new Date(),
				},
			},
		);
		if (log) this.logger.log({ listingId, count: availability.length }, 'Synced available dates from RedAwning');
	}

	/**
	 * @param availabilitiesA any[]
	 * @param availabilitiesB any[]
	 * @returns any[]
	 */
	private mergeAvailabilities(availabilitiesA: any[], availabilitiesB: any[]) {
		const availability = [];
		let i = 0,
			j = 0;
		for (; i < availabilitiesA.length && j < availabilitiesB.length; ) {
			let nextAvailability = null;
			// Pick the next availability
			if (availabilitiesA[i].period.periodStart < availabilitiesB[j].period.periodStart) {
				nextAvailability = availabilitiesA[i];
				i++;
			} else {
				nextAvailability = availabilitiesB[j];
				j++;
			}

			this.addNextAvailability(availability, nextAvailability);
		}

		for (; i < availabilitiesA.length; i++) {
			this.addNextAvailability(availability, availabilitiesA[i]);
		}
		for (; j < availabilitiesB.length; j++) {
			this.addNextAvailability(availability, availabilitiesB[j]);
		}
		return availability;
	}

	/**
	 * @param availabilities any[]
	 * @param nextAvailability any
	 * @returns void
	 */
	private addNextAvailability(availabilities, nextAvailability) {
		const lastAvailability = availabilities[availabilities.length - 1];
		if (!lastAvailability) {
			availabilities.push(nextAvailability);
			return;
		}
		// If there is a gap between the last availability and the next availability, push the last availability
		if (
			dayjs(lastAvailability.period.periodEnd).add(1, 'day').format('YYYY-MM-DD') <
			nextAvailability.period.periodStart
		) {
			availabilities.push(nextAvailability);
			return;
		}
		// If the next availability is longer than the last availability, update the last availability
		if (lastAvailability.period.periodEnd < nextAvailability.period.periodEnd) {
			lastAvailability.period.periodEnd = nextAvailability.period.periodEnd;
		}
	}
}
