import { AppLogger } from '@/app.logger';
import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { ListingService } from '@/inventory/listing/services/listing.service';
import { MongoId } from '@/core/types';
import { Listing } from '@/inventory/listing/listing.schema';
// import { wait } from '@/core/utils';
import Bottleneck from 'bottleneck';
import { _filter } from '@/core/utils';
import _ from 'lodash';
import { Cron } from '@nestjs/schedule';

const BATCH_SIZE = 1000;
const MAX_CONCURRENT = 100;

@Injectable()
export class ListingFromPriceMigrationService {
	readonly logger = new AppLogger(ListingFromPriceMigrationService.name);
	constructor(
		@Inject(forwardRef(() => ListingService))
		private readonly listingService: ListingService,
	) {
		// wait(7000).then(() => this.migrate(['65b0ebe5e48f9dcabe8760d1'], false));
	}

	/**
	 * @param ids MongoId[]
	 * @param dry boolean
	 * @param log boolean
	 * @returns Promise<{total: number, migrated: number, error: number, errors: any[], dry: boolean}>
	 */
	async migrate(ids?: MongoId[], dry = true, log = true) {
		if (log) this.logger.debug('Started');

		let skip = 0;
		const report = {
			total: 0,
			migrated: 0,
			error: 0,
			errors: [],
			dry,
		};
		const listings = [];
		const limiter = new Bottleneck({ maxConcurrent: MAX_CONCURRENT });
		const where = ids ? { _id: { $in: ids } } : {};
		const total = await this.listingService.count(where);
		if (log) this.logger.debug({ total }, 'Total');
		do {
			const promises = [];
			for (let i = 0; i < 10; i++) {
				promises.push(this.runBatch(listings, where, skip, limiter, dry, report, total, log));
				skip += BATCH_SIZE;
				if (skip >= total) break;
			}
			await Promise.all(promises);
			if (skip >= total) break;
		} while (true);

		if (log) this.logger.log(report, 'Report');
		return report;
	}

	/**
	 * @param listings any[]
	 * @param where {_id: {$in: MongoId[]}} | {_id?: undefined}
	 * @param skip number
	 * @param limiter Bottleneck
	 * @param dry boolean
	 * @param report {total: number, migrated: number, error: number, errors: any[], dry: boolean}
	 * @param total number
	 * @param log boolean
	 * @returns Promise<{listings: any[], skip: number}>
	 */
	private async runBatch(
		listings: any[],
		where: { _id: { $in: MongoId[] } } | { _id?: undefined },
		skip: number,
		limiter: Bottleneck,
		dry: boolean,
		report: {
			total: number;
			migrated: number;
			error: number;
			errors: any[];
			dry: boolean;
		},
		total: number,
		log = true,
	) {
		listings = await this.listingService.find(where, {
			limit: BATCH_SIZE,
			skip,
			fields: ['_id', 'calendar', 'defaultCalendarDate'],
		});

		if (log) this.logger.debug({ listings: listings.length }, 'Listings');

		await Promise.all(
			listings.map(
				limiter.wrap(async (listing) => {
					try {
						const fromPrice = this.generateFromPrice(listing);

						if (!dry) await this.listingService.updateOne({ _id: listing._id }, { $set: { fromPrice } });

						report.migrated++;
					} catch (error) {
						this.logger.error(error, 'Error');
						report.error++;
						report.errors.push({ _id: listing._id, error: error.message });
					}
				}),
			),
		);

		if (log)
			this.logger.debug(
				{ total, migrated: report.migrated, done: Math.round((report.migrated * 10000) / total) / 100 + '%' },
				'Progress',
			);
		return { listings, skip };
	}

	/**
	 * @param listing Listing
	 * @returns number
	 */
	generateFromPrice(listing: Listing) {
		const maxDate = new Date(new Date().getTime() + 1000 * 60 * 60 * 24 * 45); // 45 days from now

		const calendarPrices = _filter(
			listing.calendar
				.filter(
					(calendarDate) =>
						calendarDate?.price > 5 && new Date(calendarDate?.date)?.getTime() < maxDate.getTime(),
				)
				.map((calendarDate) => calendarDate?.price),
		);

		const averageCalendarPrice = calendarPrices?.length
			? Math.round((calendarPrices.reduce((acc, price) => acc + (price || 0), 0) / calendarPrices.length) * 100) /
				100
			: 0;
		const basePrice = listing.defaultCalendarDate?.price || averageCalendarPrice;
		const difference = Math.abs(basePrice - averageCalendarPrice);
		const minPrice = Math.min(basePrice, averageCalendarPrice);
		const maxPrice = Math.max(basePrice, averageCalendarPrice);

		if (_.isNaN(maxPrice) || _.isNaN(basePrice)) {
			console.error(`NaN`);
		}
		if (difference > minPrice * 0.5) {
			return maxPrice;
		}
		return basePrice;
	}

	/**
	 * @returns Promise<void>
	 */
	@Cron(process.env.MIGRATION_LISTINGS_FROM_PRICE_SCHEDULE || '0 0 0 1 1 1')
	async schedular() {
		await this.migrate(null, false, true);
	}
}
