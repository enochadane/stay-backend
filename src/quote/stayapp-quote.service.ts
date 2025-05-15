import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { CreateQuoteDto } from './dto/quote.dto';
import dayjs from '@/core/dayjs';
import { CustomRateTypes, Listing } from '../inventory/listing/listing.schema';
import { _pick, _toLower } from '@/core/utils';
import { Quote } from './quote.schema';
import { ConfigService } from '@nestjs/config';

export type NightsBreakdown = {
	nightlyBreakdown: {
		date: string;
		isWeekend: boolean;
		isWeekly: boolean;
		isMonthly: boolean;
		price: number;
	}[];
	nightsTotal: number;
	weeksTotal: number;
	monthsTotal: number;
	nights: number;
	weekendNights: number;
	weekNights: number;
};

const HST_PROVINCES = ['new brunswick', 'newfoundland and labrador', 'nova scotia', 'ontario', 'prince edward island'];

const TAX_RATES_BY_PROVINCE = {
	alberta: 0.05, // GST
	'british columbia': 0.12, // GST + PST
	manitoba: 0.12, // GST + PST
	'new brunswick': 0.15, // HST
	'newfoundland and labrador': 0.15, // HST
	'northwest territories': 0.05, // GST
	'nova scotia': 0.15, // HST
	nunavut: 0.05, // GST
	ontario: 0.13, // HST
	'prince edward island': 0.15, // HST
	quebec: 0.14975, // GST + QST
	saskatchewan: 0.11, // GST + PST
	yukon: 0.05, // GST
};

const FEE_EXCLUDED = CustomRateTypes.filter((type) => !['cleaning_fee'].includes(type));

/**
 * Service for generating and managing property stay quotes.
 * Handles complex pricing calculations including nightly rates, discounts, fees, and taxes.
 *
 * Key features:
 * - Dynamic rate calculation based on stay duration and dates
 * - Support for weekend, weekly, and monthly rates
 * - Automatic discount application for extended stays
 * - Handling of various fees (cleaning, extra guests, etc.)
 * - Tax calculation based on region and property type
 * - Flexible rate customization through custom rate types
 * - Comprehensive breakdown of all charges and fees
 */
@Injectable()
export class StayappQuoteService {
	readonly logger = new AppLogger(StayappQuoteService.name);
	STAYAPP_QUOTE_TTL: number;

	constructor(private readonly configService: ConfigService) {
		this.STAYAPP_QUOTE_TTL = this.configService.get('STAYAPP_QUOTE_TTL');
	}

	getOverlappingRates(listing: Listing, checkIn: string, checkOut: string) {
		const overlappingFlexRates = listing.calendar?.filter((calendarItem) => {
			if (!calendarItem.date) return false;

			if (calendarItem.date < checkIn) return false;
			if (calendarItem.date >= checkOut) return false;
			const priced =
				calendarItem.price ||
				calendarItem.weekendPrice ||
				calendarItem.weeklyPrice ||
				calendarItem.monthlyPrice;
			if (!priced) return false;

			return true;
		});

		return overlappingFlexRates.sort((a, b) => {
			if (a.date > b.date) return 1;
			else if (a.date < b.date) return -1;
			return 1;
		});
	}

	getNightsBreakdown(listing: Listing, checkIn: string, checkOut: string): NightsBreakdown {
		const overlappingFlexRates = this.getOverlappingRates(listing, checkIn, checkOut);
		const baseWeekdayPrice = listing.defaultCalendarDate?.price || 0;
		const baseWeekendPrice = listing.defaultCalendarDate?.weekendPrice || 0;
		const baseWeeklyPrice = listing.defaultCalendarDate?.weeklyPrice || 0;
		const baseMonthlyPrice = listing.defaultCalendarDate?.monthlyPrice || 0;

		const nights = dayjs.duration(dayjs(checkOut).diff(dayjs(checkIn))).asDays();
		const nightlyBreakdown: NightsBreakdown['nightlyBreakdown'] = [];

		let currentNight = 0;
		let weekendNights = 0;
		let nightsTotal = 0;
		let weeksTotal = 0;
		let monthsTotal = 0;
		for (let date = checkIn; date < checkOut; date = dayjs(date).add(1, 'day').format('YYYY-MM-DD')) {
			const dateRates = overlappingFlexRates?.filter((flexRate) => flexRate.date === date);
			const nightlyFlexRate = dateRates?.find((flexRate) => flexRate.price);
			const weekendFlexRate = dateRates?.find((flexRate) => flexRate.weekendPrice);
			const weeklyFlexRate = dateRates?.find((flexRate) => flexRate.weeklyPrice);
			const monthlyFlexRate = dateRates?.find((flexRate) => flexRate.monthlyPrice);

			const monthlyRate = (monthlyFlexRate?.monthlyPrice || 0) / 30 || baseMonthlyPrice;
			const weeklyRate = (weeklyFlexRate?.weeklyPrice || 0) / 7 || baseWeeklyPrice;
			const basePrice = nightlyFlexRate?.price || baseWeekdayPrice;
			const weekendRate = weekendFlexRate?.weekendPrice || baseWeekendPrice;

			const day = dayjs(date).day();
			const isMonthly = Boolean(monthlyRate && nights >= 30 && currentNight < nights - (nights % 30));
			const isWeekly = Boolean(weeklyRate && !isMonthly && nights >= 7 && currentNight < nights - (nights % 7));
			const isWeekend = Boolean(weekendRate && !isMonthly && !isWeekly && (day === 5 || day === 6)); // 5 = Friday, 6 = Saturday

			const price = isMonthly
				? monthlyRate
				: isWeekly
					? weeklyRate
					: isWeekend && !nightlyFlexRate?.price
						? weekendRate
						: basePrice;

			nightlyBreakdown.push({ date, isWeekend, isWeekly, isMonthly, price });
			currentNight++;
			nightsTotal += price;
			if (day === 5 || day === 6) weekendNights++;
			if (isWeekly) weeksTotal += price;
			if (isMonthly) monthsTotal += price;
		}

		return {
			nightlyBreakdown,
			nightsTotal,
			weeksTotal,
			monthsTotal,
			nights,
			weekendNights,
			weekNights: nights - weekendNights,
		};
	}

	calculateDiscounts(listing: Listing, breakDown: NightsBreakdown) {
		const monthlyDiscountRate = listing.customRates.find((rate) => rate.type === 'monthly_discount')?.value || 0;
		const weeklyDiscountRate = listing.customRates.find((rate) => rate.type === 'weekly_discount')?.value || 0;
		let monthlyDiscount = 0;
		let weeklyDiscount = 0;
		if (monthlyDiscountRate && breakDown.nights >= 30) {
			monthlyDiscount = -Math.ceil(breakDown.nightsTotal * monthlyDiscountRate) / 100;
		} else if (weeklyDiscountRate && breakDown.nights >= 7) {
			weeklyDiscount = -Math.ceil(breakDown.nightsTotal * weeklyDiscountRate) / 100;
		}

		return {
			monthlyDiscount,
			weeklyDiscount,
			totalDiscount: monthlyDiscount + weeklyDiscount,
			discountPercentage: Math.round(((monthlyDiscount + weeklyDiscount) / (breakDown.nightsTotal || 1)) * 100),
		};
	}

	calculateOtherFlatFees(listing: Listing) {
		const customRates = listing.customRates || [];
		const otherFlatFees = customRates.filter((rate) => !FEE_EXCLUDED.includes(rate.type));
		const otherFlatFeesTotal = otherFlatFees.reduce((prev, curr) => prev + curr.value, 0) || 0;
		return {
			otherFlatFees: otherFlatFees.map((fee) => _pick(fee, ['name', 'type', 'value', 'isPercentage'])),
			otherFlatFeesTotal,
		};
	}

	calculateExtraGuestFee(listing: Listing, dto: CreateQuoteDto) {
		const customRates = listing.customRates || [];
		const extraGuestFee = customRates.find((rate) => rate.type === 'extra_guest_fee');
		if (!extraGuestFee) return null;
		const guests = dto.adults + dto.children;
		const extraGuests = guests - listing.content?.sleepMax;
		return { name: extraGuestFee.name, value: extraGuestFee.value * extraGuests, type: 'extra_guest_fee' };
	}

	calculateHostDefinedTaxes(
		listing: Listing,
		subTotal: number,
	): Array<{ name: string; value: number; type: string }> {
		const customRates = listing.customRates || [];
		const hostDefinedRates = customRates.filter((rate) => rate.type === 'host_defined');
		const hostDefinedTaxes = [];

		for (const hostDefinedRate of hostDefinedRates) {
			if (hostDefinedRate.isPercentage) {
				hostDefinedTaxes.push({ ...hostDefinedRate, value: Math.ceil(hostDefinedRate.value * subTotal) / 100 });
			} else {
				hostDefinedTaxes.push(hostDefinedRate);
			}
		}
		return hostDefinedTaxes.map((fee) => ({ ..._pick(fee, ['name', 'value']), type: 'host_defined' }));
	}

	formatRegion(region: string): string {
		const nfkdForm = region.normalize('NFKD');
		const regionAscii = Buffer.from(nfkdForm).toString('ascii');
		return _toLower(regionAscii);
	}

	calculateStayTaxes(region: string, baseAmount: number, matAmount: number) {
		const formattedRegion = this.formatRegion(region);
		const taxRate = TAX_RATES_BY_PROVINCE[formattedRegion] || 0;
		if (HST_PROVINCES.includes(formattedRegion)) {
			return Math.round((baseAmount + matAmount) * taxRate * 100) / 100;
		}
		return Math.round(baseAmount * taxRate * 100) / 100;
	}

	calculateMatAmount(listing: Listing, baseAmount: number) {
		const matRate = listing.customRates.find((rate) => rate.type === 'mat');

		if (!matRate) return 0;
		if (matRate.isPercentage) return Math.ceil(baseAmount * matRate.value) / 100;
		return matRate.value;
	}

	generateQuote(listing: Listing, dto: CreateQuoteDto): Quote {
		const breakDown = this.getNightsBreakdown(listing, dto.checkIn, dto.checkOut);
		const discounts = this.calculateDiscounts(listing, breakDown);
		const { otherFlatFeesTotal: totalOtherFlatFees, otherFlatFees } = this.calculateOtherFlatFees(listing);

		const baseAmount = Math.max(
			breakDown.nightsTotal - discounts.monthlyDiscount - discounts.weeklyDiscount + totalOtherFlatFees,
			0,
		);
		const serviceFee = baseAmount * 0.12;
		const matAmount = this.calculateMatAmount(listing, baseAmount);

		const subTotal = baseAmount + serviceFee;

		const extraGuestFee = this.calculateExtraGuestFee(listing, dto);

		const stayTaxes = this.calculateStayTaxes(listing.content?.location?.address?.province, subTotal, matAmount);

		const hostDefinedTaxes = this.calculateHostDefinedTaxes(listing, subTotal);

		const totalHostDefinedTaxes = hostDefinedTaxes.reduce((prev, curr) => prev + curr.value, 0);

		const taxes = stayTaxes + totalHostDefinedTaxes;

		const total = subTotal + matAmount + taxes;

		const quote = new Quote({
			externalQuoteData: null,
			...breakDown,
			...discounts,
			otherFlatFees,
			totalOtherFlatFees,
			baseAmount,
			customFees: [...(extraGuestFee ? [extraGuestFee] : []), ...hostDefinedTaxes],
			matAmount,
			stayTaxes,
			nightsTotal: breakDown.nightsTotal,
			taxes,
			serviceFee: Math.ceil(serviceFee * 100) / 100,
			subTotal: Math.ceil(subTotal * 100) / 100,
			total: Math.ceil(total * 100) / 100,
			currencyCode: listing.price?.currency,
			bookingDurationType: listing.bookingDurationType,
			guests: dto.adults + dto.children,
			ttl: this.STAYAPP_QUOTE_TTL,
		});

		return quote;
	}
}
