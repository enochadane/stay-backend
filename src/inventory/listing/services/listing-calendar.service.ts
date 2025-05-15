import { AppLogger } from '@/app.logger';
import { BaseService } from '@/core';
import { Injectable } from '@nestjs/common';
import { CalendarDate, DefaultCalendarDate, Listing, ListingDocument } from '../listing.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { MongoId } from '@/core/types';
import { BusinessError } from '@/common/business-error';
import dayjs from '@/core/dayjs';
import { _isEmpty, _omit, _sortBy } from '@/core/utils';
import _ from 'lodash';
import { UpdateCalendarDto, UpdateDefaultCalendarDto } from '../dto/update-calendar.dto';
import { ListingFromPriceMigrationService } from '@/migration/services/listings-from-price.migration';

/**
 * Service class for managing property listing calendars.
 * Extends the BaseService to provide specialized functionality for
 * handling listing availability, booking dates, and calendar
 * synchronization. Supports operations for updating calendar
 * dates, managing blocked periods, and handling booking rules.
 */
@Injectable()
export class ListingCalendarService extends BaseService<Listing> {
	readonly logger = new AppLogger(ListingCalendarService.name);

	constructor(
		@InjectModel(Listing.name)
		model: Model<ListingDocument>,
		private readonly listingFromPriceMigrationService: ListingFromPriceMigrationService,
	) {
		super(model, Listing);
	}

	/**
	 * @param calendar CalendarDate[]
	 * @returns DefaultCalendarDate
	 */
	createDefaultCalendarDate(calendar: CalendarDate[]) {
		const defaultCalendarDate: DefaultCalendarDate = {} as DefaultCalendarDate;

		const valuesCounts = {
			price: {},
			weekendPrice: {},
			weeklyPrice: {},
			monthlyPrice: {},
			minStay: {},
			maxStay: {},
			checkInAllowed: {},
			checkOutAllowed: {},
			notes: {},
			bookingLeadHours: {},
			currency: {},
		};

		for (const calendarDate of calendar) {
			for (const key in valuesCounts) {
				if (!calendarDate[key] && calendarDate[key] !== 0) continue;
				const value = JSON.stringify(calendarDate[key]);
				if (valuesCounts[key][value]) {
					valuesCounts[key][value]++;
				} else {
					valuesCounts[key][value] = 1;
				}
			}
		}
		for (const key in valuesCounts) {
			const values = Object.keys(valuesCounts[key]);
			const mostAppearingValue = values.length
				? JSON.parse(values.reduce((a, b) => (valuesCounts[key][a] > valuesCounts[key][b] ? a : b)))
				: null;
			if (mostAppearingValue) {
				defaultCalendarDate[key] = mostAppearingValue;
			}
		}

		defaultCalendarDate.minStay = defaultCalendarDate.minStay || 1;
		defaultCalendarDate.maxStay = defaultCalendarDate.maxStay || 365;

		defaultCalendarDate.bookingLeadHours = defaultCalendarDate.bookingLeadHours || 0;
		defaultCalendarDate.currency = defaultCalendarDate.currency || 'USD';

		return defaultCalendarDate;
	}

	/**
	 * @param defaultCalendarDate DefaultCalendarDate
	 * @param calendar CalendarDate[]
	 * @returns CalendarDate[]
	 */
	removeDefaultsFromCalendar(defaultCalendarDate: DefaultCalendarDate = {}, calendar: CalendarDate[]) {
		const strippedCalendar: CalendarDate[] = [];
		const emptyValues = [undefined, null, '', 0];

		for (const calendarDate of calendar) {
			const strippedCalendarDate: CalendarDate = {} as CalendarDate;
			for (const key in calendarDate) {
				if (!_.isEqual(calendarDate?.[key], defaultCalendarDate?.[key])) {
					strippedCalendarDate[key] = calendarDate?.[key];
				}
			}
			if (strippedCalendarDate.notes && !strippedCalendarDate.notes.length) delete strippedCalendarDate.notes;
			if (emptyValues.includes(strippedCalendarDate.price)) delete strippedCalendarDate.price;
			if (emptyValues.includes(strippedCalendarDate.weekendPrice)) delete strippedCalendarDate.weekendPrice;
			if (emptyValues.includes(strippedCalendarDate.weeklyPrice)) delete strippedCalendarDate.weeklyPrice;
			if (emptyValues.includes(strippedCalendarDate.monthlyPrice)) delete strippedCalendarDate.monthlyPrice;
			if (emptyValues.includes(strippedCalendarDate.minStay)) delete strippedCalendarDate.minStay;
			if (emptyValues.includes(strippedCalendarDate.maxStay)) delete strippedCalendarDate.maxStay;
			if (strippedCalendarDate.checkInAllowed) delete strippedCalendarDate.checkInAllowed;
			if (strippedCalendarDate.checkOutAllowed) delete strippedCalendarDate.checkOutAllowed;
			if (
				!strippedCalendarDate.blocked &&
				Object.keys(_omit(strippedCalendarDate, ['date', 'blocked', 'source', 'sourceId', 'sourceEventId']))
					.length === 0
			) {
				continue;
			}
			if (!_isEmpty(strippedCalendarDate)) strippedCalendar.push(strippedCalendarDate);
		}

		return strippedCalendar;
	}

	/**
	 * @param listing Listing
	 * @param newCalendarDates CalendarDate[]
	 * @returns {index: number, message: string}[]
	 */
	validateCalendarDatesForUpdate(listing: Listing, newCalendarDates: CalendarDate[]) {
		const currentCalendar = listing.calendar || [];
		const errors = [];

		for (let index = 0; index < newCalendarDates.length; index++) {
			const newCalendarDate = newCalendarDates[index];
			if (!newCalendarDate.date) {
				errors.push({ index, message: 'Date is required' });
				continue;
			}
			if (dayjs(newCalendarDate.date).isBefore(dayjs().subtract(1, 'day'))) {
				errors.push({ index, message: 'Date is in the past' });
				continue;
			}
			const currentCalendarDate = currentCalendar.find((a) => a.date === newCalendarDate.date);
			if (!currentCalendarDate) {
				continue;
			}
			if (currentCalendarDate.blocked && !newCalendarDate.blocked) {
				if (currentCalendarDate.source === 'booking') {
					errors.push({ index, message: 'Date is blocked by booking' });
					continue;
				}
				if (currentCalendarDate.source === 'ical') {
					errors.push({ index, message: 'Date is blocked by ical' });
					continue;
				}
			}
		}
		return errors;
	}

	/**
	 * @param id MongoId
	 * @param dto UpdateCalendarDto
	 * @returns Promise<any>
	 */
	async updateCalendar(id: MongoId, dto: UpdateCalendarDto) {
		const listing = await this.findById(id);
		if (!listing) {
			throw new BusinessError('NOT_FOUND', 'Invalid id');
		}
		if (!dto.calendar.length) {
			throw new BusinessError('BAD_REQUEST', 'Calendar dates are required');
		}
		const errors = this.validateCalendarDatesForUpdate(listing, dto.calendar);
		if (errors.length) {
			throw new BusinessError('BAD_REQUEST', 'Invalid calendar dates', { errors });
		}

		const currentCalendar = listing.calendar || [];
		for (const newCalendarDate of dto.calendar) {
			const currentCalendarDateIndex = currentCalendar.findIndex((a) => a.date === newCalendarDate.date);
			if (currentCalendarDateIndex !== -1) {
				currentCalendar[currentCalendarDateIndex] = {
					...currentCalendar[currentCalendarDateIndex],
					...newCalendarDate,
				};
				currentCalendar[currentCalendarDateIndex] = _.omitBy(
					currentCalendar[currentCalendarDateIndex],
					_.isNil,
				) as CalendarDate;
			} else {
				currentCalendar.push(_.omitBy(newCalendarDate, _.isNil) as CalendarDate);
			}
		}
		const calendar = _sortBy(currentCalendar, 'date');
		const strippedCalendar = this.removeDefaultsFromCalendar(listing.defaultCalendarDate, calendar);
		const acknowledgment = await this.updateOne({ _id: id }, { $set: { calendar: strippedCalendar } });

		this.listingFromPriceMigrationService.migrate([listing._id], false);

		return acknowledgment;
	}

	/**
	 * @param id MongoId
	 * @param dto UpdateDefaultCalendarDto
	 * @returns Promise<any>
	 */
	async updateDefaultCalendar(id: MongoId, dto: UpdateDefaultCalendarDto) {
		if (_isEmpty(dto)) {
			throw new BusinessError('BAD_REQUEST', 'Empty update not allowed');
		}
		const listing = await this.findById(id);
		if (!listing) {
			throw new BusinessError('NOT_FOUND', 'Invalid id');
		}

		const updates = {};
		for (const key in dto) {
			updates[`defaultCalendarDate.${key}`] = dto[key];
		}
		const acknowledgment = await this.updateOne({ _id: id }, { $set: updates });

		this.listingFromPriceMigrationService.migrate([listing._id], false);

		return acknowledgment;
	}
}
