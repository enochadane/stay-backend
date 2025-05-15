import { AppLogger } from '@/app.logger';
import { BaseService } from '@/core';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { uuid, wait } from '@/core/utils';
import { RedawningChange, RedawningChangeDocument } from './redawning-change.schema';
import { RedawningService } from './redawning.service';
import { ListingService } from '../listing/services/listing.service';
import { ConfigService } from '@nestjs/config';
import Bottleneck from 'bottleneck';
import { Cron } from '@nestjs/schedule';
import { RedawningDateParserService } from './date-parser.service';
import { CalendarMigrateService } from '@/migration/services/calendar-migration.service';

/**
 * Service for managing changes related to Redawning listings.
 * This class implements the logic to track and process changes in Redawning data,
 * ensuring that updates are handled efficiently and accurately.
 * It promotes consistency and reliability in managing Redawning listing changes
 * within the application.
 */
@Injectable()
export class RedawningChangeService extends BaseService<RedawningChange> {
	readonly logger = new AppLogger(RedawningChangeService.name);
	changesInitializedDate: string;

	constructor(
		@InjectModel(RedawningChange.name)
		model: Model<RedawningChangeDocument>,
		private readonly redawningService: RedawningService,
		private readonly listingService: ListingService,
		private readonly configService: ConfigService,
		private readonly dateParserService: RedawningDateParserService,
		private readonly calendarMigrateService: CalendarMigrateService,
	) {
		super(model, RedawningChange);
		this.changesInitializedDate = this.configService.get('REDAWNING_CHANGES_INITIALIZED_DATE');

		// wait(5000).then(() => this.importRedawningChanges());
	}

	/**
	 * @param change any
	 * @returns Promise<void>
	 */
	private async syncChange(change: any) {
		const updates: any = {
			lastChangeAt: new Date(),
			lastChangeType: change.type,
		};

		if (!change.propertyId) {
			this.logger.warn({ change }, 'No propertyId in change');
			return;
		}
		change.propertyId = change.propertyId.toString();

		await this.create({
			...change,
		});

		this.logger.log({ change }, 'Syncing change from RedAwning');
		const listing = await this.redawningService.syncRedawningListing(change.propertyId);

		switch (change.type) {
			case 'availability':
				await this.redawningService.syncAvailableDates(change.propertyId, null);
				break;
			case 'cico':
				const cico = await this.redawningService.fetchCico(change.propertyId);

				updates.cico = cico;
				break;
			case 'content':
				const content = await this.redawningService.fetchContent(change.propertyId);
				updates.content = content;
				break;
			case 'price':
				const { price, pricePeriods, feeSchedules } = await this.redawningService.fetchPrice(change.propertyId);
				updates.price = price;
				updates.pricePeriods = pricePeriods;
				updates.feeSchedules = feeSchedules;
				const { calendar, customRates } = this.dateParserService.parseCleaningFee(updates);
				updates.calendar = calendar;
				updates.customRates = customRates;
				break;
			case 'listing':
			case 'policy':
				await this.redawningService.syncRedawningListing(change.propertyId, true);
				break;
			case 'status':
				const status = await this.redawningService.fetchStatus(change.propertyId);
				await this.listingService.updateStatusByListingId(change.propertyId, status);
				break;
			default:
				this.logger.warn(`Unknown change type: ${change.type}`);
				break;
		}
		await this.listingService.updateOne({ listingId: change.propertyId }, { $set: updates });
		await this.calendarMigrateService.migrate([listing.id], false, true);
		this.logger.log({ change, updates }, 'Synced change from RedAwning');
	}

	/**
	 * @returns Promise<void>
	 */
	@Cron(process.env.REDAWNING_IMPORT_CHANGE_SCHEDULE)
	async importRedawningChanges() {
		const [lastChangedListing] = await this.listingService.find(
			{
				lastChangeAt: { $exists: true },
			},
			{ sort: { lastChangeAt: -1 }, limit: 1 },
		);

		let since: number;
		if (lastChangedListing) {
			since = Math.floor(lastChangedListing.lastChangeAt.getTime() / 1000 - 10);
		} else {
			since = Math.floor(new Date(this.changesInitializedDate).getTime() / 1000);
		}

		const tid = uuid();
		let offset = 0;
		const limit = 50;

		while (true) {
			this.logger.log({ limit, offset, tid, since }, 'Importing changes from RedAwning');

			const changes = await this.redawningService.fetchChanges(limit, offset, tid, since);

			this.logger.log({ changes: changes.length }, 'Changes found');

			if (changes.length === 0) break;

			const limiter = new Bottleneck({
				maxConcurrent: 10,
			});

			await Promise.all(changes.map((change) => limiter.schedule(() => this.syncChange(change))));

			this.logger.log({ limit, offset, tid, since, changes: changes.length }, 'Changes imported');

			await wait(1000);
			offset += changes.length;
		}
	}

	/**
	 * @returns Promise<void>
	 */
	@Cron(process.env.REDAWNING_STATUS_SYNC_SCHEDULE)
	async syncLastStatusUpdate() {
		const listings = await this.listingService.find(
			{
				provider: 'redawning',
			},
			{ sort: { lastStatusUpdate: 1 }, limit: 100, populate: ['listingId', 'status'] },
		);

		this.logger.log({ listings: listings.length }, 'Starting sync last status update for all listings');

		const limiter = new Bottleneck({
			maxConcurrent: 5,
		});

		await Promise.allSettled(
			listings.map(({ listingId, status }) =>
				limiter.schedule(async () => {
					const newStatus = await this.redawningService.fetchStatus(listingId);
					await this.listingService.updateStatusByListingId(listingId, newStatus, status);
				}),
			),
		);
		this.logger.log({ listings: listings.length }, 'Finished sync last status update for all listings');
	}
}
