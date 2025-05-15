import { Base, BaseSchema, BaseSchemaFactory } from '@/base/base.schema';
import { Ref } from '@/core/decorators/ref.decorator';
import { Listing } from '@/inventory/listing/listing.schema';
import { Prop } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { Quote } from '../quote/quote.schema';
import { Guest } from '@/guest/guest.schema';
import { User } from '@/user/user.schema';
import { MongoId } from '@/core/types';

export type BookingDocument = HydratedDocument<Booking>;

/**
 * Enumeration defining the various states a booking can have in its lifecycle.
 * Represents the progression from initial creation through payment processing,
 * host approval, completion, or cancellation pathways.
 */
export enum BookingStatus {
	INIT = 'INIT',
	PENDING_PAYMENT = 'PENDING_PAYMENT',
	PAYMENT_ACTION_REQUIRED = 'PAYMENT_ACTION_REQUIRED',
	PAYMENT_METHOD_REQUIRED = 'PAYMENT_METHOD_REQUIRED',
	PAYMENT_CANCELED = 'PAYMENT_CANCELED',
	PAYMENT_READY_TO_CAPTURE = 'PAYMENT_READY_TO_CAPTURE',
	PAID = 'PAID',
	CANCELED = 'CANCELED',
	REFUNDED = 'REFUNDED',
	HOST_EXPIRED = 'HOST_EXPIRED',
	HOST_PENDING = 'HOST_PENDING',
	DECLINED = 'DECLINED',
	SYSTEM_CANCELED = 'SYSTEM_CANCELED',
}

/**
 * Booking schema representing a reservation in the system.
 * Stores comprehensive information about a stay including dates, guest details,
 * payment status, listing information, and approval status.
 * Maintains a history of status changes and captures snapshots of related entities
 * for historical reference and data integrity.
 */
@BaseSchema()
export class Booking extends Base {
	@Ref(Listing)
	listing: Listing | MongoId;

	@Ref(Quote)
	quote: Quote | MongoId;

	@Ref(User)
	user?: User | MongoId;

	@Ref(User)
	host?: User | MongoId;

	@Prop()
	v3AccountId?: string;

	@Ref(Guest)
	guest?: Guest | MongoId;

	@Prop()
	hostId: string;

	@Prop()
	hostMigrated?: boolean;

	@Prop()
	displayId: string;

	@Prop({ enum: BookingStatus, default: BookingStatus.INIT })
	status: BookingStatus;

	@Prop({ type: ['mixed'] })
	statusHistory: Array<{
		status: BookingStatus;
		createdAt: Date;
	}>;

	@Prop()
	guestMigratedAt?: Date;

	@Prop()
	checkIn: string;

	@Prop()
	checkOut: string;

	@Prop()
	paymentIntentId?: string;

	@Prop()
	adults: number;

	@Prop()
	children: number;

	@Prop()
	infants: number;

	@Prop()
	isInstantBooking: boolean;

	@Prop({ default: false })
	hostApproved?: boolean;

	@Prop({ type: 'mixed' })
	quoteSnapshot: any;

	@Prop({ type: 'mixed' })
	listingSnapshot: Listing;

	@Prop({ type: 'mixed' })
	externalReservationData?: any;

	@Prop({ type: 'mixed' })
	externalReservationError?: any;

	@Prop({ default: 'v4' })
	source?: string;

	@Prop()
	klarna?: boolean;

	constructor(data?: Partial<Booking>) {
		super(data);

		if (data && data.listingSnapshot) {
			data.listingSnapshot = new Listing(data.listingSnapshot);
		}
		if (data && data.quoteSnapshot) {
			data.quoteSnapshot = new Quote(data.quoteSnapshot);
		}
		Object.assign(this, data || {});
	}
}

export const BookingSchema = BaseSchemaFactory.createForClass(Booking);
