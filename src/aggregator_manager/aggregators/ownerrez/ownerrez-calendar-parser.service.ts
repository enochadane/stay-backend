import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { OwnerRezListing } from './ownerrez.types';
import { CalendarDate, Listing } from '@/inventory/listing/listing.schema';
import dayjs from '@/core/dayjs';
import { ListingCalendarService } from '@/inventory/listing/services/listing-calendar.service';

/**
 * Service class for parsing OwnerRez calendar data.
 * Extracts and formats availability data from OwnerRez's format
 * into the platform's internal calendar model.
 */
@Injectable()
export class OwnerRezCalendarParserService {
	readonly logger = new AppLogger(OwnerRezCalendarParserService.name);

	constructor(private readonly listingCalendarService: ListingCalendarService) {}

	/**
	 * Creates a standardized log prefix in the format [OwnerRez][PartnerName][ListingID]
	 * @param partnerName Name of the partner (or "Unknown" if not provided)
	 * @param ownerRezListing The listing object or just the external ID
	 * @returns Formatted log prefix string
	 */
	private getLogPrefix(partnerName: string = 'Unknown', ownerRezListing?: OwnerRezListing | string): string {
		let externalId: string;

		if (typeof ownerRezListing === 'string') {
			externalId = ownerRezListing;
		} else if (ownerRezListing) {
			externalId = ownerRezListing.content?.externalId || ownerRezListing.externalId || 'unknown';
		} else {
			externalId = 'unknown';
		}

		return `[OwnerRez][${partnerName}][${externalId}]`;
	}

	/**
	 * Parses OwnerRez calendar data and updates the listing with availability information.
	 *
	 * @param ownerRezListing The OwnerRez listing data containing calendar information
	 * @param listing The platform listing object to update with calendar data
	 * @param partnerName Optional partner name for log context
	 */
	parseCalendar(ownerRezListing: OwnerRezListing, listing: Listing, partnerName?: string) {
		const ownerRezCalendar = ownerRezListing.calendar[0];
		const logPrefix = this.getLogPrefix(partnerName, ownerRezListing);

		if (!ownerRezCalendar) {
			this.logger.warn(`${logPrefix} No calendar data found, using empty calendar`);
			listing.defaultCalendarDate = this.listingCalendarService.createDefaultCalendarDate([]);
			listing.calendar = this.listingCalendarService.removeDefaultsFromCalendar(listing.defaultCalendarDate, []);
			return;
		}

		// Extract and normalize calendar data
		const minStayDefault = Number(ownerRezCalendar.minStayDefault) || 1;
		const maxStayDefault = Number(ownerRezCalendar.maxStayDefault) || 365;
		const startDate = ownerRezCalendar.dateRange.beginDate;
		const lastDate = ownerRezCalendar.dateRange.endDate;
		const availabilityString = ownerRezCalendar.unitAvailabilityConfiguration.availability;
		const minStays = ownerRezCalendar.unitAvailabilityConfiguration.minStay?.split(',')?.map(Number);
		const maxStays = ownerRezCalendar.unitAvailabilityConfiguration.maxStay?.split(',')?.map(Number);

		// Safely access nightlyRates.override with proper null checks
		const nightlyOverrides = ownerRezListing.pricing?.nightlyRates?.nightlyOverrides;
		const nightlyRates = nightlyOverrides && nightlyOverrides.override ? nightlyOverrides.override : [];

		// Calculate the total number of days between start and end date
		const startDateObj = dayjs(startDate);
		const lastDateObj = dayjs(lastDate);
		const totalDays = lastDateObj.diff(startDateObj, 'day');

		// Limit calendar generation to a reasonable range (e.g., 365 days)
		// This prevents performance issues with very long date ranges
		const maxDaysToGenerate = Math.min(totalDays, 365);

		this.logger.debug(
			`${logPrefix} Parsing calendar with date range from ${startDate} to ${lastDate} (${totalDays} days, generating ${maxDaysToGenerate} days)`,
		);
		this.logger.debug(
			`${logPrefix} Default settings: minStay=${minStayDefault}, maxStay=${maxStayDefault}, availability length=${availabilityString?.length || 0}`,
		);

		if (nightlyRates && Array.isArray(nightlyRates)) {
			this.logger.debug(`${logPrefix} Found ${nightlyRates.length} nightly rate overrides`);
		}

		const calendar: CalendarDate[] = [];

		// Process only a reasonable number of days
		for (let i = 0; i < maxDaysToGenerate; i++) {
			const currentDate = startDateObj.add(i, 'day').format('YYYY-MM-DD');

			// Safely access availability data - if string is too short, default to blocked
			const blocked = i >= availabilityString.length || availabilityString[i] !== 'Y';

			// Safely access min/max stay data
			const minStay = minStays && i < minStays.length ? minStays[i] : minStayDefault;
			const maxStay = maxStays && i < maxStays.length ? maxStays[i] : maxStayDefault;

			let price: number;

			// Get standard day-of-week price
			const day = dayjs(currentDate).format('ddd').toLowerCase();
			// Safely access day-of-week price, with fallback to 0
			price = parseFloat(ownerRezListing.pricing?.nightlyRates?.[day] || '0');

			// Check if this date has a special override price
			if (Array.isArray(nightlyRates)) {
				for (const override of nightlyRates) {
					if (!override.nights || !override.nights.range) continue;

					const isInRange =
						Array.isArray(override.nights.range) &&
						override.nights.range.some((night) => {
							return currentDate >= night.min && currentDate <= night.max;
						});

					if (isInRange) {
						const originalPrice = price;
						price = parseFloat(override.amount);
						if (i === 0 || i % 30 === 0) {
							// Log sample of overrides to avoid excessive logging
							this.logger.debug(
								`${logPrefix} Price override: ${currentDate} ${originalPrice} -> ${price}`,
							);
						}
						break;
					}
				}
			} else if (
				nightlyRates &&
				typeof nightlyRates === 'object' &&
				'nights' in nightlyRates &&
				'amount' in nightlyRates
			) {
				// Handle case where override is a single object, not an array
				const override = nightlyRates as {
					amount: string;
					nights: {
						range: Array<{ min: string; max: string }> | { min: string; max: string };
					};
				};

				if (override.nights && override.nights.range) {
					const isInRange = Array.isArray(override.nights.range)
						? override.nights.range.some((night) => currentDate >= night.min && currentDate <= night.max)
						: currentDate >= override.nights.range.min && currentDate <= override.nights.range.max;

					if (isInRange) {
						const originalPrice = price;
						price = parseFloat(override.amount);
						this.logger.debug(
							`${logPrefix} Single price override: ${currentDate} ${originalPrice} -> ${price}`,
						);
					}
				}
			}

			// Ensure minimum stay respects property type (for monthly rentals, enforce 28+ days)
			// If listing description or title indicates monthly booking, ensure min stay reflects that
			let adjustedMinStay = minStay;

			// Safely extract text values handling both string and object formats
			const headlineText =
				typeof ownerRezListing.content?.adContent?.headline === 'string'
					? ownerRezListing.content?.adContent?.headline
					: ownerRezListing.content?.adContent?.headline?.text?.textValue;

			const descriptionText =
				typeof ownerRezListing.content?.adContent?.description === 'string'
					? ownerRezListing.content?.adContent?.description
					: ownerRezListing.content?.adContent?.description?.text?.textValue;

			const isMonthlyBooking =
				(headlineText || '').toLowerCase().includes('monthly') ||
				(descriptionText || '').toLowerCase().includes('monthly booking');

			if (isMonthlyBooking && adjustedMinStay < 28) {
				adjustedMinStay = 28;
				if (i === 0) {
					// Log only once per listing
					this.logger.debug(
						`${logPrefix} Property detected as monthly rental, adjusting minimum stay to 28 days`,
					);
				}
			}

			calendar.push({
				date: currentDate,
				blocked,
				source: 'ownerrez',
				minStay: adjustedMinStay,
				maxStay,
				price,
				checkInAllowed: true,
				checkOutAllowed: true,
			});
		}

		this.logger.debug(
			`${logPrefix} Generated ${calendar.length} calendar dates, ${calendar.filter((d) => !d.blocked).length} available`,
		);
		listing.defaultCalendarDate = this.listingCalendarService.createDefaultCalendarDate(calendar);

		listing.calendar = this.listingCalendarService.removeDefaultsFromCalendar(
			listing.defaultCalendarDate,
			calendar,
		);

		this.logger.debug(`${logPrefix} Final calendar: ${listing.calendar.length} dates after removing defaults`);
	}
}
