import { Base, BaseSchema, BaseSchemaFactory } from '@/core/base/base.schema';
import { Ref } from '@/core/decorators/ref.decorator';
import { Guest } from '@/guest/guest.schema';
import { User } from '@/user/user.schema';
import { Prop } from '@nestjs/mongoose';
import mongoose, { HydratedDocument } from 'mongoose';

export type PaymentCustomerDocument = HydratedDocument<PaymentCustomer>;

/**
 * Schema class representing payment customer records.
 * Extends the Base class to store information about customers
 * in the payment system, linking various user types to their
 * payment provider identifiers.
 *
 * Key features:
 * - Links to Stripe customer records
 * - Supports both user and guest associations
 * - Maintains legacy V3 account mappings
 * - Enables payment method management
 * - Facilitates payment processing integration
 */
@BaseSchema()
export class PaymentCustomer extends Base {
	@Prop()
	stripeCustomerId?: string;

	@Prop()
	v3AccountId?: string;

	@Ref(User)
	user?: User | mongoose.Types.ObjectId;

	@Ref(Guest)
	guest?: Guest | mongoose.Types.ObjectId;

	constructor(data?: Partial<PaymentCustomer>) {
		super(data);
		Object.assign(this, data || {});
	}
}

export const PaymentCustomerSchema = BaseSchemaFactory.createForClass(PaymentCustomer);
