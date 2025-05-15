import mongoose, { HydratedDocument } from 'mongoose';
import { Base, BaseSchema, BaseSchemaFactory } from '@/core/base/base.schema';
import { Ref } from '@/core/decorators/ref.decorator';
import { ReferralCode } from '../referral_code/referral-code.schema';
import { User } from '@/user/user.schema';

export type ReferralDocument = HydratedDocument<Referral>;

/**
 * Schema class representing referral records in the system.
 * Extends the Base class to store information about user
 * referrals and their associated referral codes.
 *
 * Key features:
 * - Links referral codes to referred users
 * - Tracks referral relationships
 * - Enforces unique referral constraints
 * - Supports referral tracking and analytics
 * - Integrates with user management system
 */
@BaseSchema()
export class Referral extends Base {
	@Ref(ReferralCode)
	referralCode: ReferralCode | mongoose.Types.ObjectId;

	@Ref(User)
	user: User | mongoose.Types.ObjectId;

	constructor(data?: Partial<Referral>) {
		super(data);
		Object.assign(this, data || {});
	}
}

export const ReferralSchema = BaseSchemaFactory.createForClass(Referral);

ReferralSchema.index({ referralCode: 1, user: 1, guest: 1 }, { unique: true });
