import { Base, BaseSchema, BaseSchemaFactory } from '@/core/base/base.schema';
import { Ref } from '@/core/decorators/ref.decorator';
import { User } from '@/user/user.schema';
import { Prop } from '@nestjs/mongoose';
import { Exclude, Transform } from 'class-transformer';
import mongoose, { HydratedDocument, isValidObjectId } from 'mongoose';

export type PartnerDocument = HydratedDocument<Partner>;

/**
 * Class representing a partner integration in the system.
 * Extends the Base class to manage partner-specific configurations
 * and integrations with external property management systems and
 * booking platforms. Handles authentication, API settings, and
 * synchronization preferences for each partner connection.
 */
@BaseSchema()
export class Partner extends Base {
	@Ref(User, 'User')
	@Transform(({ value }) => value && (isValidObjectId(value) ? value?.toString() : new User(value)))
	host: User | mongoose.Types.ObjectId;

	@Prop()
	aggregator: string;

	@Prop()
	name: string;

	@Prop()
	accountId: string;

	@Prop()
	@Exclude()
	secrets?: string;

	@Prop({ default: true })
	enabled?: boolean;

	@Exclude()
	memory?: Record<string, any> = {};

	@Prop({ default: [] })
	includeListingIds?: string[];

	@Prop({ default: [] })
	excludeListingIds?: string[];

	@Prop({ default: {}, type: Object })
	externalData?: Record<string, any>;

	@Prop()
	lastSyncedAt?: Date;

	@Prop()
	lastSyncError?: string;

	constructor(data?: Partial<Partner>) {
		super(data);
		Object.assign(this, data || {});
	}
}

export const PartnerSchema = BaseSchemaFactory.createForClass(Partner);

PartnerSchema.index({ name: 1 }, { unique: true });
PartnerSchema.index({ host: 1 }, { unique: true });
PartnerSchema.index({ accountId: 1 }, { unique: true });
