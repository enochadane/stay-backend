import { Prop } from '@nestjs/mongoose';
import mongoose, { HydratedDocument } from 'mongoose';
import { Base, BaseSchema, BaseSchemaFactory } from '@/core/base/base.schema';
import { MongoId } from '@/core/types';
import { Listing } from '@/inventory/listing/listing.schema';
import { Ref, transformRef } from '@/core/decorators/ref.decorator';
import { User } from '@/user/user.schema';
import { SUBSCRIPTION_TYPE } from '@/payment/payment.constants';
import { Transform } from 'class-transformer';

export type LicenseDocument = HydratedDocument<License>;

export enum LicenseStatus {
	ACTIVE = 'active',
	EXPIRED = 'expired',
}

/**
 * Represents a status change entry in a license's history.
 * Tracks when a license's status changes, who made the change, and what the new status is.
 * Extends the Base class to include standard metadata like creation and update timestamps.
 */
@BaseSchema()
export class LicenseStatusHistory extends Base {
	@Ref(User)
	user: User | mongoose.Types.ObjectId;

	@Prop({ enum: LicenseStatus })
	status: LicenseStatus;

	constructor(data?: Partial<LicenseStatusHistory>) {
		super(data);
		Object.assign(this, data || {});
	}
}

export const LicenseStatusHistorySchema = BaseSchemaFactory.createForClass(LicenseStatusHistory);

/**
 * Represents a property listing license in the system.
 * Extends the Base class to provide core functionality while adding specialized fields
 * for tracking license status, subscription details, and relationships.
 *
 * Key features:
 * - Tracks subscription and product IDs for payment integration
 * - Manages license status (active/expired) with full history
 * - Links to associated listing and user
 * - Monitors subscription health (payment status, cancellation)
 * - Supports different subscription types with varying features
 */
@BaseSchema()
export class License extends Base {
	@Prop()
	subscriptionId: string;

	@Prop()
	productId: string;

	@Prop()
	lineItemId: string;

	@Prop({ enum: LicenseStatus })
	status: LicenseStatus;

	@Ref(Listing, 'Listing')
	@Transform(({ value }) => transformRef(value, Listing))
	listing?: MongoId | Listing;

	@Ref(User)
	user: MongoId | User;

	@Prop({ type: [LicenseStatusHistory], default: [] })
	@Transform(({ value }) =>
		value?.length ? value.map((v: Partial<LicenseStatusHistory>) => new LicenseStatusHistory(v)) : [],
	)
	statusHistory: LicenseStatusHistory[];

	@Prop()
	currentSubscriptionId?: string;

	@Prop({ default: false })
	paymentFailed?: boolean;

	@Prop()
	currentSubscriptionProductId?: string;

	@Prop({ type: String, enum: SUBSCRIPTION_TYPE })
	currentSubscriptionType?: SUBSCRIPTION_TYPE;

	@Prop()
	subscriptionCancelled?: boolean;

	constructor(data?: Partial<License>) {
		super(data);
		Object.assign(this, data || {});
	}
}

export const LicenseSchema = BaseSchemaFactory.createForClass(License);

// Add indexes for faster join performance with Listing
LicenseSchema.index({ listing: 1 }, { name: 'listing_index' });
LicenseSchema.index({ listing: 1, status: 1 }, { name: 'listing_status_index' });
LicenseSchema.index({ status: 1 }, { name: 'status_index' });
LicenseSchema.index({ currentSubscriptionType: 1 }, { name: 'subscription_type_index' });
LicenseSchema.index({ currentSubscriptionId: 1 }, { name: 'subscription_id_index' });
LicenseSchema.index(
	{
		listing: 1,
		status: 1,
		currentSubscriptionType: 1,
	},
	{ name: 'listing_lookup_compound_index' },
);
