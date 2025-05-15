import { AppLogger } from '@/app.logger';
import { BaseService } from '@/core';
import { Injectable } from '@nestjs/common';
import { BookingRefund, BookingRefundDocument } from './booking-refund.schema';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { MongoId } from '@/core/types';

/**
 * Service class for managing booking refunds.
 * Extends BaseService to provide functionality for
 * creating and managing refund records associated
 * with bookings. Handles the creation of refund
 * entries while maintaining proper relationships
 * with the original booking records.
 */
@Injectable()
export class BookingRefundService extends BaseService<BookingRefund> {
	readonly logger = new AppLogger(BookingRefundService.name);

	constructor(
		@InjectModel(BookingRefund.name)
		model: Model<BookingRefundDocument>,
	) {
		super(model, BookingRefund);
	}

	/**
	 * Creates a new refund record for a booking.
	 * @param bookingId - The ID of the booking to create a refund for.
	 * @returns A promise that resolves to the created refund record.
	 */
	async createRefund(bookingId: MongoId): Promise<BookingRefund> {
		const refund = new BookingRefund({ booking: new mongoose.Types.ObjectId(bookingId) });
		return refund;
	}
}
