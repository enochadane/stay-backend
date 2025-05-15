import { Prop } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { Base, BaseSchema, BaseSchemaFactory } from '@/core/base/base.schema';
import { User } from '@/user/user.schema';
import { MongoId } from '@/core/types';
import { Ref } from '@/core/decorators/ref.decorator';

export type ReferralCodeDocument = HydratedDocument<ReferralCode>;

/**
 * Schema class representing referral codes in the system.
 * Extends the Base class to store information about unique
 * referral codes and their associated metadata.
 *
 * Key features:
 * - Unique referral code generation and storage
 * - Tracks referral code creator information
 * - Stores referrer details (name, email)
 * - Supports soft deletion for code management
 * - Links to user management system
 * - Maintains referral code validity state
 */
@BaseSchema()
export class ReferralCode extends Base {
	@Prop()
	referralId: string;

	@Prop()
	firstName?: string;

	@Prop()
	lastName?: string;

	@Prop()
	email?: string;

	@Ref(User)
	createdBy?: User | MongoId;

	@Prop({ default: false })
	deleted?: boolean;

	constructor(data?: Partial<ReferralCode>) {
		super(data);
		Object.assign(this, data || {});
	}
}

export const ReferralCodeSchema = BaseSchemaFactory.createForClass(ReferralCode);
