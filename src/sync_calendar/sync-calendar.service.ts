import { AppLogger } from '@/app.logger';
import { BaseService } from '@/core';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { SyncCalendar, SyncCalendarDocument } from './sync-calendar.schema';
import { ListingService } from '../inventory/listing/services/listing.service';
import ical, { VCalendar, VEvent } from 'node-ical';
import { MongoId } from '@/core/types';
import { BusinessError } from '@/common/business-error';
import { Cron } from '@nestjs/schedule';
import { nextDate } from '@/core/dayjs';
import { _sortBy } from '@/core/utils';

const MAX_RETRIES = 3;
const SYNC_FREQUENCY = 1000 * 60 * 60 * 2; // 2 hours

/**
 * Service for managing calendar synchronization operations.
 * Extends BaseService to provide functionality for syncing external
 * calendar feeds (iCal) with property listing availability.
 *
 * Key features:
 * - Periodic calendar synchronization via cron jobs
 * - iCal feed parsing and event extraction
 * - Automatic retry mechanism for failed syncs
 * - Error tracking and reporting
 * - Availability management for property listings
 * - Support for multiple calendar sources per listing
 */
@Injectable()
export class SyncCalendarService extends BaseService<SyncCalendar> {
	readonly logger = new AppLogger(SyncCalendarService.name);

	constructor(
		@InjectModel(SyncCalendar.name)
		model: Model<SyncCalendarDocument>,
		private readonly listingService: ListingService,
	) {
		super(model, SyncCalendar);
	}

	async parseUrl(url: string) {
		const webEvents = await ical.async.fromURL(url);
		const response: {
			name: string;
			events: Array<{ summary: string; start: Date; end: Date; uid: string }>;
		} = {
			name: (webEvents.vcalendar as VCalendar)?.prodid,
			events: [],
		};
		for (const k in webEvents) {
			if (webEvents.hasOwnProperty(k)) {
				const ev = webEvents[k] as VEvent;
				if (webEvents[k].type == 'VEVENT') {
					response.events.push({
						summary: ev.summary,
						start: new Date(ev.start.toISOString()),
						end: new Date(ev.end.toISOString()),
						uid: ev.uid,
					});
				}
			}
		}

		return response;
	}

	async syncCalendar(id: MongoId, calendar?: SyncCalendar, force = false) {
		calendar =
			calendar ||
			(await this.findOne({
				_id: id,
				enabled: true,
			}));
		if (!calendar) {
			throw new BusinessError('NOT_FOUND', 'Calendar not found');
		}

		if (!force && calendar.lastSyncAt && calendar.lastSyncAt.getTime() > new Date().getTime() - SYNC_FREQUENCY) {
			return { success: true, force };
		}

		const listing = await this.listingService.findById(calendar.listing as MongoId);

		if (!listing) {
			throw new BusinessError('NOT_FOUND', 'Listing not found');
		}

		let calendarData: {
			name: string;
			events: {
				summary: string;
				start: Date;
				end: Date;
				uid: string;
			}[];
		};
		try {
			calendarData = await this.parseUrl(calendar.url);
		} catch (err) {
			this.logger.error(err, `Error parsing ${calendar.name} calendar ${calendar.url}`);

			let error = err.request ? err.response?.data : err;

			if (typeof error !== 'object') {
				error = { error };
			}
			error.details = err.message || 'Error parsing calendar';

			if (calendar.retries < MAX_RETRIES - 1) {
				await this.updateOne({ _id: calendar._id }, { $set: { retries: calendar.retries + 1, error } });
			} else {
				await this.updateOne(
					{ _id: calendar._id },
					{ $set: { retries: calendar.retries + 1, error, enabled: false } },
				);
			}
			throw new BusinessError('CALENDAR_SYNC_ERROR', null, error);
		}

		let calendarDates = listing.calendar.filter(
			(availability) => availability.source !== 'ical' || availability.sourceId?.toString() !== id.toString(),
		);

		for (const event of calendarData.events) {
			for (
				let currentDate = event.start.toISOString().split('T')[0];
				currentDate < event.end.toISOString().split('T')[0];
				currentDate = nextDate(currentDate)
			) {
				const calendarDateIndex = calendarDates.findIndex((a) => a.date === currentDate);
				if (calendarDateIndex !== -1) {
					calendarDates[calendarDateIndex].blocked = true;
					calendarDates[calendarDateIndex].source = 'ical';
					calendarDates[calendarDateIndex].sourceId = new mongoose.Types.ObjectId(id.toString());
				} else {
					calendarDates.push({
						date: currentDate,
						blocked: true,
						source: 'ical',
						sourceId: new mongoose.Types.ObjectId(id.toString()),
						sourceEventId: event.uid,
						checkInAllowed: true,
						checkOutAllowed: true,
					});
				}
				calendarDates = _sortBy(calendarDates, 'date');
			}
		}

		await this.listingService.updateOne({ _id: listing._id }, { $set: { calendar: calendarDates } });

		await this.updateOne({ _id: id }, { $set: { lastSyncAt: new Date(), retries: 0, error: null } });

		return { success: true, force };
	}

	@Cron(process.env.SYNC_CALENDAR_SCHEDULE)
	async syncAllCalendars() {
		const calendars = await this.find({ enabled: true });

		this.logger.debug(`Syncing ${calendars.length} calendars`);

		for (const calendar of calendars) {
			try {
				await this.syncCalendar(calendar._id, calendar);
			} catch (error) {
				this.logger.error(error, `Error syncing calendar ${calendar.name}`);
			}
		}
	}
}
