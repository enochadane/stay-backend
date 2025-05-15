import { AppLogger } from '@/app.logger';
import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { ListingService } from '../../inventory/listing/services/listing.service';
import { CalendarDate, DayMap, DefaultCalendarDate, Listing } from '../../inventory/listing/listing.schema';
import dayjs from 'dayjs';
import { _filter, _isEmpty, _map } from '@/core/utils';
import { MongoId } from '@/core/types';
import { nextDate } from '@/core/dayjs';
import Bottleneck from 'bottleneck';
import _ from 'lodash';
import { ListingFromPriceMigrationService } from './listings-from-price.migration';
import mongoose from 'mongoose';
import { ListingCalendarService } from '@/inventory/listing/services/listing-calendar.service';

const START_DATE = '2024-08-01';
const DEFAULT_MAX_FUTURE_BOOKING_MONTHS = 12;

const MAX_CONCURRENT = 10;
const BATCH_SIZE = 50;

export interface CalendarRange extends DefaultCalendarDate {
	blocked: boolean;
	start: string;
	end: string;
	source?: string;
	sourceId?: mongoose.Types.ObjectId;
	sourceEventId?: string;
}

/**
 * Service for managing calendar migration operations.
 * This class implements the logic to migrate calendar data from one system to another,
 * ensuring that all necessary data is transferred accurately and efficiently.
 * It promotes data integrity and consistency during the migration process,
 * facilitating smooth transitions between systems.
 */
@Injectable()
export class CalendarMigrateService {
	readonly logger = new AppLogger(CalendarMigrateService.name);
	constructor(
		@Inject(forwardRef(() => ListingService))
		private readonly listingService: ListingService,
		private readonly listingCalendarService: ListingCalendarService,
		private readonly listingFromPriceMigrationService: ListingFromPriceMigrationService,
	) {
		// wait(6000)
		// 	.then(() => this.migrate(null, false, true))
		// 	.catch((error) => {
		// 		this.logger.error(error);
		// 	});
	}

	/**
	 * @param ids MongoId[]
	 * @param dry boolean
	 * @param force boolean
	 * @returns Promise<{total: number, migrated: number, error: number, errors: any[], dry: boolean}>
	 */
	async migrate(ids?: MongoId[], dry = true, force = false) {
		this.logger.debug('Started');

		const report = {
			total: 0,
			migrated: 0,
			error: 0,
			errors: [],
			dry,
		};

		const where: any = { provider: { $nin: ['hostaway', 'stayapp'] } };

		if (ids) {
			where._id = { $in: ids };
		} else if (!force) {
			where.calendarMigrated = { $ne: true };
		}
		const listingIds = await this.listingService.find(where, { fields: '_id' });
		const idsToMigrate = _map(listingIds, '_id');
		report.total = idsToMigrate.length;
		this.logger.debug({ total: report.total, dry: report.dry }, 'Total');
		const limiter = new Bottleneck({ maxConcurrent: MAX_CONCURRENT });
		const idsBatches = _.chunk(idsToMigrate, BATCH_SIZE);
		await Promise.all(idsBatches.map((ids) => limiter.schedule(() => this.runBatch(ids, dry, report))));
		this.logger.log(report, 'Report');
		return report;
	}

	/**
	 * @param ids MongoId[]
	 * @param dry boolean
	 * @param report {total: number, migrated: number, error: number, errors: any[], dry: boolean}
	 * @returns Promise<void>
	 */
	private async runBatch(
		ids: MongoId[],
		dry: boolean,
		report: {
			total: number;
			migrated: number;
			error: number;
			errors: any[];
			dry: boolean;
		},
	) {
		this.logger.debug(`Running batch`);
		const listings = await this.listingService.find(
			{ _id: { $in: ids } },
			{
				limit: BATCH_SIZE,
				fields: [
					'_id',
					'availability',
					'flexRates',
					'pricePeriods',
					'cico',
					'futureBookingMonths',
					'flexMinStays',
					'price',
					'provider',
				],
			},
		);

		this.logger.debug({ listings: listings.length }, 'Listings');

		try {
			if (!dry) {
				await this.listingService._model.bulkWrite(
					listings.map((listing) => ({
						updateOne: {
							filter: { _id: listing._id },
							update: {
								$set: {
									...this.generateCalendar(listing),
									calendarMigrated: true,
									calendarMigratedAt: new Date(),
								},
							},
						},
					})),
				);
				await this.listingFromPriceMigrationService.migrate(
					listings.map((listing) => listing._id),
					false,
				);
			}
			report.migrated += listings.length;
		} catch (error) {
			this.logger.error(error, 'Error');
		}

		this.logger.debug(
			{
				total: report.total,
				migrated: report.migrated,
				done: Math.round((report.migrated * 10000) / report.total) / 100 + '%',
			},
			'Progress',
		);
	}

	/**
	 * @param listing Listing
	 * @returns {availability: CalendarRange[], pricePeriods: CalendarRange[], flexRates: CalendarRange[], flexMinStays: CalendarRange[], cico: CalendarRange[]}
	 */
	mapToCalendarItems(listing: Listing) {
		const isRedawning = listing.provider === 'redawning';
		const availability: CalendarRange[] =
			listing.availability?.map((item) => ({
				blocked: true,
				start: item.period?.periodStart,
				end:
					(isRedawning || item.period?.periodEnd === item.period?.periodStart) && item.period?.periodEnd
						? nextDate(item.period?.periodEnd)
						: item.period?.periodEnd,
				createdAt: item.period?.created,
				updatedAt: item.period?.updated,
				source: item.period?.source,
				sourceEventId: item.period?.sourceEventId,
				sourceId: item.period?.sourceId,
				notes: [],
				checkInAllowed: true,
				checkOutAllowed: true,
			})) || [];
		const pricePeriods: CalendarRange[] =
			listing.pricePeriods?.map((item) => ({
				blocked: false,
				start: item.periodStart,
				end:
					(isRedawning || item.periodEnd === item.periodStart) && item.periodEnd
						? nextDate(item.periodEnd)
						: item.periodEnd,
				minStay: item.minstay,
				maxStay: item.maxstay,
				createdAt: new Date(),
				updatedAt: new Date(),
				notes: item.name ? [item.name] : [],
				price: item.weekdayPrice,
				weekendPrice: item.weekendPrice,
				weeklyPrice: item.weeklyPrice,
				monthlyPrice: item.monthlyPrice,
				checkInAllowed: true,
				checkOutAllowed: true,
			})) || [];
		const flexRates: CalendarRange[] = pricePeriods.length
			? []
			: listing.flexRates?.map((item) => ({
					blocked: false,
					start: item.startDate,
					end:
						(isRedawning || item.endDate === item.startDate) && item.endDate
							? nextDate(item.endDate)
							: item.endDate,
					createdAt: item.createdAt,
					updatedAt: item.updatedAt,
					price: item.type === 'nightly' ? item.value : null,
					weekendPrice: item.type === 'nightly' ? item.weekendValue : null,
					weeklyPrice: item.type === 'weekly' ? item.value : null,
					monthlyPrice: item.type === 'monthly' ? item.value : null,
					notes: [],
					checkInAllowed: true,
					checkOutAllowed: true,
				})) || [];
		const flexMinStays: CalendarRange[] = pricePeriods.length
			? []
			: listing.flexMinStays?.map((item) => ({
					blocked: false,
					start: item.startDate,
					end:
						(isRedawning || item.endDate === item.startDate) && item.endDate
							? nextDate(item.endDate)
							: item.endDate,
					minStay: item.minStay,
					createdAt: item.createdAt,
					updatedAt: item.updatedAt,
					notes: [],
					checkInAllowed: true,
					checkOutAllowed: true,
				})) || [];
		const cico: CalendarRange[] =
			listing.cico?.flatMap((item) => {
				const ranges: CalendarRange[] = [];
				for (
					let currentDate = item.startDate;
					isRedawning || item.startDate === item.endDate
						? currentDate < nextDate(item.endDate)
						: currentDate < item.endDate;
					currentDate = nextDate(currentDate)
				) {
					const day = dayjs(currentDate).day();
					ranges.push({
						blocked: false,
						start: currentDate,
						end: nextDate(currentDate),
						checkInAllowed: Boolean(item.checkInAllowed && item.checkInAllowed[DayMap[day]]),
						checkOutAllowed: Boolean(item.checkOutAllowed && item.checkOutAllowed[DayMap[day]]),
					});
				}
				return ranges;
			}) || [];

		return {
			availability,
			pricePeriods,
			flexRates,
			flexMinStays,
			cico,
		};
	}

	/**
	 * @param listing Listing
	 * @returns {defaultCalendarDate: DefaultCalendarDate, calendar: CalendarDate[]}
	 */
	generateCalendar(listing: Listing) {
		const { availability, pricePeriods, flexRates, flexMinStays, cico } = this.mapToCalendarItems(listing);
		const ranges = [...availability, ...pricePeriods, ...flexRates, ...flexMinStays, ...cico];

		const lastDate = dayjs()
			.add(listing.futureBookingMonths || DEFAULT_MAX_FUTURE_BOOKING_MONTHS, 'months')
			.format('YYYY-MM-DD');

		const calendar = [];

		for (let currentDate = START_DATE; currentDate < lastDate; currentDate = nextDate(currentDate)) {
			const overlappingRanges = ranges.filter((range) => range.start <= currentDate && range.end > currentDate);
			const mergedRangesCalendarDate: CalendarDate = overlappingRanges.reduce(
				(acc, range) => ({
					blocked: Boolean(range.blocked || acc.blocked),
					checkInAllowed: Boolean(acc.checkInAllowed && range.checkInAllowed),
					checkOutAllowed: Boolean(acc.checkOutAllowed && range.checkOutAllowed),
					date: currentDate,
					maxStay: acc.maxStay || range.maxStay ? Math.min(..._filter([acc.maxStay, range.maxStay])) : null,
					minStay: acc.minStay || range.minStay ? Math.max(..._filter([acc.minStay, range.minStay])) : null,
					price: range.price || acc.price,
					weekendPrice: range.weekendPrice || acc.weekendPrice,
					weeklyPrice: range.weeklyPrice || acc.weeklyPrice,
					monthlyPrice: range.monthlyPrice || acc.monthlyPrice,
					notes: _filter([...(acc.notes || []), ...(range.notes || [])]),
					source: range.source || acc.source,
					sourceEventId: range.sourceEventId || acc.sourceEventId,
					sourceId: range.sourceId || acc.sourceId,
				}),
				{ blocked: false, checkInAllowed: true, checkOutAllowed: true, date: currentDate } as CalendarDate,
			);
			const calendarDate: CalendarDate = {} as CalendarDate;
			for (const key in mergedRangesCalendarDate) {
				if (mergedRangesCalendarDate[key] !== null && mergedRangesCalendarDate[key] !== undefined) {
					calendarDate[key] = mergedRangesCalendarDate[key];
				}
			}

			if (!_isEmpty(calendarDate)) calendar.push(calendarDate);
		}

		return this.listingCalendarService.removeDefaultsFromCalendar(listing.defaultCalendarDate, calendar);
	}
}
