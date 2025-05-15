import { Base, BaseSchema, BaseSchemaFactory } from '@/base/base.schema';
import { Ref } from '@/core/decorators/ref.decorator';
import mongoose, { HydratedDocument } from 'mongoose';
import { Booking } from '../booking.schema';

export type BookingRefundDocument = HydratedDocument<BookingRefund>;

/**
 * Schema class representing booking refund records.
 * Extends the Base class to store information about
 * refunds issued for bookings. Maintains a reference
 * to the associated booking while tracking refund
 * details and status throughout the refund process.
 */
@BaseSchema()
export class BookingRefund extends Base {
	@Ref(Booking)
	booking: Booking | mongoose.Types.ObjectId;

	constructor(data?: Partial<BookingRefund>) {
		super(data);
		Object.assign(this, data || {});
	}
}

export const BookingRefundSchema = BaseSchemaFactory.createForClass(BookingRefund);
