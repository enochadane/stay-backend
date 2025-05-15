import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { Listing, ListingBookingType } from '../listing/listing.schema';
import { _toNumber, getTimeZone } from '@/core/utils';

@Injectable()
export class RedawningDateParserService {
	readonly logger = new AppLogger(RedawningDateParserService.name);

	/**
	 * Service for parsing and managing date-related operations within the Redawning context.
	 * This class implements the logic to handle date formatting, validation, and manipulation,
	 * ensuring that date data is processed correctly for various operations.
	 * It promotes consistency and accuracy in date handling across the application.
	 */

	/**
	 * @param redawningResp Listing
	 * @returns Listing
	 */
	parseCleaningFee(redawningResp: Listing): Listing {
		if (redawningResp?.price?.cleaningFee) {
			redawningResp.customRates = [];
			redawningResp.customRates.push({
				name: 'Cleaning Fee',
				value: redawningResp.price.cleaningFee,
				type: 'cleaning_fee',
				isPercentage: false,
				createdAt: new Date(),
				updatedAt: new Date(),
			});
		}

		return redawningResp;
	}

	/**
	 * @param redawningResp Listing
	 * @returns Listing
	 */
	parseRedawningListing(redawningResp: Listing): Listing {
		redawningResp.provider = 'redawning';
		redawningResp.providerType = 'pms';
		redawningResp.bookingType = ListingBookingType.Direct;
		const longitude = redawningResp.content?.location?.geoCode?.lng;
		const latitude = redawningResp.content?.location?.geoCode?.lat;

		const { timezone, timezoneOffset } = getTimeZone(
			{ latitude, longitude },
			redawningResp.content.location.address.postalCode,
		);
		redawningResp.timezoneOffset = timezoneOffset;
		redawningResp.timezone = timezone;

		redawningResp.price.bookingLeadHours = _toNumber(redawningResp.price?.bookingLeadHours || 0);

		this.parseCleaningFee(redawningResp);
		// this.parseFlexMinStays(redawningResp);

		redawningResp.instantBookingTier = 1;
		redawningResp.requestBookingTier = null;

		return redawningResp as Listing;
	}
}
