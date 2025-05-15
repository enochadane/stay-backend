import { Base, BaseSchema, BaseSchemaFactory } from '@/base/base.schema';
import { Ref } from '@/core/decorators/ref.decorator';
import { Guest } from '@/guest/guest.schema';
import { Listing } from '@/inventory/listing/listing.schema';
import { User } from '@/user/user.schema';
import { Prop } from '@nestjs/mongoose';
import mongoose, { HydratedDocument } from 'mongoose';

export type QuoteDocument = HydratedDocument<Quote>;

/**
 * Represents a property stay quote in the system.
 * Extends the Base class to provide core functionality while adding specialized fields
 * for tracking all aspects of a property stay quote.
 *
 * Key features:
 * - Links to associated listing, user, and guest
 * - Comprehensive pricing breakdown including:
 *   - Base rates and taxes
 *   - Service fees and custom fees
 *   - Discounts (weekly/monthly)
 *   - Night-by-night price breakdown
 * - Guest information and stay duration details
 * - Support for external quote data from different providers
 * - Time-to-live (TTL) for quote expiration
 */
@BaseSchema()
export class Quote extends Base {
	@Ref(Listing)
	listing?: Listing | mongoose.Types.ObjectId;

	@Prop()
	v3AccountId?: string;

	@Ref(User)
	user?: User | mongoose.Types.ObjectId;

	@Ref(Guest)
	guest?: Guest | mongoose.Types.ObjectId;

	@Prop()
	ttl: number;

	@Prop()
	provider: string;

	@Prop()
	matAmount: number;

	@Prop()
	baseAmount: number;

	@Prop()
	stayTaxes: number;

	@Prop({ type: ['mixed'] })
	otherFlatFees: Array<{ name: string; type: string; value: number; isPercentage: boolean }>;

	@Prop({ type: ['mixed'] })
	customFees: Array<{ name: string; value: number; type: string }>;

	@Prop({ type: ['mixed'] })
	nightlyBreakdown?: Array<{
		date: string;
		isWeekend: boolean;
		isWeekly: boolean;
		isMonthly: boolean;
		price: number;
	}>;

	@Prop()
	totalOtherFlatFees: number;

	@Prop()
	nightsTotal: number;

	@Prop()
	taxes: number;

	@Prop()
	serviceFee: number;

	@Prop()
	subTotal: number;

	@Prop()
	total: number;

	@Prop()
	currencyCode: string;

	@Prop()
	bookingDurationType: string;

	@Prop()
	guests: number;

	@Prop()
	monthlyDiscount: number;

	@Prop()
	weeklyDiscount: number;

	@Prop()
	weeksTotal: number;

	@Prop()
	monthsTotal: number;

	@Prop()
	nights: number;

	@Prop()
	weekendNights: number;

	@Prop()
	weekNights: number;

	@Prop()
	minStay: number;

	@Prop()
	checkIn: string;

	@Prop()
	checkOut: string;

	@Prop()
	children: number;

	@Prop()
	adults: number;

	@Prop()
	infants: number;

	@Prop()
	totalDiscount: number;

	@Prop()
	discountPercentage: number;

	@Prop({ type: 'mixed' })
	externalQuoteData: any;

	constructor(data?: Partial<Quote>) {
		super(data);
		Object.assign(this, data || {});
	}
}

export const QuoteSchema = BaseSchemaFactory.createForClass(Quote);
