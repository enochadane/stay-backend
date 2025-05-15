import { AppLogger } from '@/app.logger';
import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { RedawningService } from '../inventory/redawning/redawning.service';
import { ListingService } from '../inventory/listing/services/listing.service';
import { CreateQuoteDto } from './dto/quote.dto';
import dayjs from '@/core/dayjs';
import { Listing } from '../inventory/listing/listing.schema';
import { BusinessError } from '@/common/business-error';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { Quote, QuoteDocument } from './quote.schema';
import { ConfigService } from '@nestjs/config';
import { StayappQuoteService } from './stayapp-quote.service';
import { BaseService } from '@/core';
import { MongoId } from '@/core/types';
import { AggregatorManagerService } from '@/aggregator_manager/aggregator-manager.service';

/**
 * Service responsible for managing quote operations.
 * Handles the creation, retrieval, updating, and deletion of quotes,
 * and integrates with other services to manage quote-related business logic.
 */
@Injectable()
export class QuoteService extends BaseService<Quote> {
	readonly logger = new AppLogger(QuoteService.name);
	REDAWNING_QUOTE_TTL: number;

	constructor(
		@InjectModel(Quote.name)
		model: Model<QuoteDocument>,
		private readonly configService: ConfigService,
		@Inject(forwardRef(() => ListingService))
		private readonly listingService: ListingService,
		private readonly redawningService: RedawningService,
		private readonly aggregatorManagerService: AggregatorManagerService,
		private readonly stayappQuoteService: StayappQuoteService,
	) {
		super(model, Quote);
		this.REDAWNING_QUOTE_TTL = this.configService.get('REDAWNING_QUOTE_TTL');
	}

	getListingMinMaxStay(listing: Listing, checkIn: string) {
		const minStayCalendarDate = listing.calendar?.find((calendarItem) => {
			if (calendarItem.date !== checkIn) return false;
			if (!calendarItem.minStay) return false;
			return true;
		});
		const maxStayCalendarDate = listing.calendar?.find((calendarItem) => {
			if (calendarItem.date !== checkIn) return false;
			if (!calendarItem.maxStay) return false;
			return true;
		});

		const minStay = minStayCalendarDate?.minStay || listing.defaultCalendarDate?.minStay || 1;
		const maxStay = maxStayCalendarDate?.maxStay || listing.defaultCalendarDate?.maxStay || 365;

		return { minStay, maxStay };
	}

	getOverlappingUnavailableDate(listing: Listing, checkIn: string, checkOut: string) {
		const overlappingUnavailability = listing.calendar?.find((calendarItem) => {
			if (!calendarItem.blocked) return false;
			if (!calendarItem.date) return false;

			if (calendarItem.date >= checkOut) return false;
			if (calendarItem.date < checkIn) return false;
			return true;
		});

		return overlappingUnavailability;
	}

	canCheckInCheckOut(listing: Listing, checkIn: string, checkOut: string) {
		const checkInCalendarDate = listing.calendar?.find((calendarItem) => calendarItem.date === checkIn);
		const checkOutCalendarDate = listing.calendar?.find((calendarItem) => calendarItem.date === checkOut);
		let checkInAllowed = true,
			checkOutAllowed = true;
		if (checkInCalendarDate && checkInCalendarDate.checkInAllowed === false) {
			checkInAllowed = false;
		}
		if (checkOutCalendarDate && checkOutCalendarDate.checkOutAllowed === false) {
			checkOutAllowed = false;
		}
		return { checkInAllowed, checkOutAllowed };
	}

	async createQuote(dto: CreateQuoteDto) {
		const listing = await this.listingService.findById(dto.listingId);
		if (!listing) {
			throw new BusinessError('INVALID_ID', 'Listing not found.');
		}

		const nights = dayjs.duration(dayjs(dto.checkOut).diff(dayjs(dto.checkIn))).asDays();

		const { minStay, maxStay } = this.getListingMinMaxStay(listing, dto.checkIn);

		if (nights < minStay) {
			throw new BusinessError('MINIMUM_STAY_NOT_MET', `Minimum stay of ${minStay} nights required.`);
		}
		if (nights > maxStay) {
			throw new BusinessError('MAXIMUM_STAY_NOT_MET', `Maximum stay can't be more than ${maxStay} nights.`);
		}

		if (listing.bookingDurationType === 'weekly' && nights % 7 !== 0) {
			throw new BusinessError('WEEKLY_BOOKING_REQUIRED');
		}

		const currentListingDate = dayjs().tz(listing.timezone).format('YYYY-MM-DD');
		if (dto.checkIn < currentListingDate) {
			throw new BusinessError(
				'INVALID_CHECKIN_DATE',
				`Check-in date cannot be in the past. Its already ${currentListingDate} at ${listing.content?.location?.address?.city}, ${listing.content?.location?.address?.country}.`,
			);
		}

		if (dto.checkIn >= dto.checkOut) {
			throw new BusinessError('INVALID_CHECKOUT_DATE', 'Check-out date must be after check-in date');
		}

		const overlappingUnavailableDate = this.getOverlappingUnavailableDate(listing, dto.checkIn, dto.checkOut);

		if (overlappingUnavailableDate) {
			throw new BusinessError('BOOKINGS_DATES_NOT_AVAILABLE');
		}

		const { checkInAllowed, checkOutAllowed } = this.canCheckInCheckOut(listing, dto.checkIn, dto.checkOut);

		if (!checkInAllowed) {
			throw new BusinessError('CHECK_IN_NOT_ALLOWED', `Check-in not allowed on ${dto.checkIn}`);
		}
		if (!checkOutAllowed) {
			throw new BusinessError('CHECK_OUT_NOT_ALLOWED', `Check-out not allowed on ${dto.checkOut}`);
		}

		const advanceNoticeHours = Math.floor(new Date(dto.checkIn).getTime() - new Date().getTime() / 1000 / 60 / 60);
		if (advanceNoticeHours < listing.price?.bookingLeadHours) {
			throw new BusinessError(
				'ADVANCE_NOTICE_NOT_MET',
				`Advance notice of ${listing.price?.bookingLeadHours} hours required.`,
			);
		}

		const guests = dto.adults + dto.children;
		if (listing.content?.sleepMax && guests > listing.content.sleepMax) {
			const extraGuestFeeRate = listing.customRates.find((rate) => rate.type === 'extra_guest_fee');
			if (!extraGuestFeeRate) {
				throw new BusinessError('MAX_GUESTS_EXCEEDED', `Max guests allowed is ${listing.content.sleepMax}`);
			}
		}

		if (dto.children > 0 && !listing.content?.childrenOk) {
			throw new BusinessError('CHILDREN_NOT_ALLOWED');
		}

		if (
			listing.futureBookingMonths &&
			dayjs(dto.checkIn).isAfter(dayjs().add(listing.futureBookingMonths, 'month'))
		) {
			throw new BusinessError(
				'BOOKING_TOO_FAR_IN_FUTURE',
				`Bookings can only be made ${listing.futureBookingMonths} months in advance.`,
			);
		}

		let quote: Quote;
		if (listing.provider === 'redawning') {
			quote = await this.generateRedawningQuote(listing, dto);
		} else if (listing.provider === 'stayapp') {
			quote = this.stayappQuoteService.generateQuote(listing, dto);
		} else {
			quote = await this.aggregatorManagerService.fetchQuote(listing._id, dto);
		}

		quote.listing = listing._id;
		quote.checkIn = dto.checkIn;
		quote.checkOut = dto.checkOut;
		quote.children = dto.children;
		quote.adults = dto.adults;
		quote.infants = dto.infants;
		quote.v3AccountId = dto.v3AccountId;
		quote.user = dto.user ? new mongoose.Types.ObjectId(dto.user) : null;
		quote.guest = dto.guest ? new mongoose.Types.ObjectId(dto.guest) : null;
		quote.minStay = minStay;
		quote.provider = listing.provider;

		return this.create(quote);
	}

	async generateRedawningQuote(listing: Listing, dto: CreateQuoteDto): Promise<Quote> {
		const externalQuoteData = await this.redawningService.fetchQuote(
			listing.listingId,
			dto.checkIn,
			dto.checkOut,
			dto.adults,
			dto.children,
		);
		const cleaningFee = externalQuoteData.cleaningFee || 0;
		const nightsTotal = externalQuoteData.rentalPrice || 0;
		const tax = externalQuoteData.tax || 0;

		// const serviceFee = (nightsTotal + cleaningFee) * 0.12;
		// Service fee already included in the rental price for Redawning
		const serviceFee = (nightsTotal + cleaningFee) * 0;

		const subTotal = nightsTotal + cleaningFee + serviceFee;

		// const stayTaxes = this.stayappQuoteService.calculateStayTaxes(
		// 	listing.content?.location?.address?.province,
		// 	serviceFee,
		// 	0,
		// );

		// Stay taxes already included in the rental price for Redawning
		const stayTaxes = 0;
		const taxes = stayTaxes + tax;
		const total = subTotal + taxes;
		const monthlyDiscount = 0;
		const weeklyDiscount = 0;
		const weeksTotal = 0;

		const otherFlatFees = [];

		if (cleaningFee) {
			otherFlatFees.push({ name: 'Cleaning Fee', type: 'cleaning_fee', value: cleaningFee, isPercentage: false });
		}
		const totalOtherFlatFees = otherFlatFees.reduce((prev, curr) => prev + curr.value, 0) || 0;

		const baseAmount = Math.max(nightsTotal - monthlyDiscount - weeklyDiscount + totalOtherFlatFees, 0);
		const breakDown = this.stayappQuoteService.getNightsBreakdown(listing, dto.checkIn, dto.checkOut);

		const quote = new Quote({
			nightsTotal,
			taxes,
			stayTaxes,
			serviceFee: Math.ceil(serviceFee * 100) / 100,
			subTotal: Math.ceil(subTotal * 100) / 100,
			total: Math.ceil(total * 100) / 100,
			currencyCode: externalQuoteData?.currency || listing.price?.currency,
			bookingDurationType: listing.bookingDurationType,
			guests: dto.adults + dto.children,
			externalQuoteData,
			ttl: this.REDAWNING_QUOTE_TTL,
			otherFlatFees,
			baseAmount,
			monthlyDiscount,
			weeklyDiscount,
			totalDiscount: monthlyDiscount + weeklyDiscount,
			discountPercentage: Math.round(((monthlyDiscount + weeklyDiscount) / nightsTotal) * 100),
			weeksTotal,
			matAmount: 0,
			customFees: [],
			totalOtherFlatFees,
			monthsTotal: 0,
			nights: breakDown.nights,
			weekendNights: breakDown.weekendNights,
			weekNights: breakDown.weekNights,
		});

		return quote;
	}

	async findById(id: MongoId) {
		const quote = await super.findById(id);
		if (!quote) {
			throw new BusinessError('NOT_FOUND', 'Quote not found.', { id });
		}

		if (quote.createdAt.getTime() / 1000 + quote.ttl < dayjs().unix()) {
			throw new BusinessError('EXPIRED_QUOTE');
		}
		return quote;
	}
}
