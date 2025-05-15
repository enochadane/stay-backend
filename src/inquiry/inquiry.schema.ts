import { Base, BaseSchema, BaseSchemaFactory } from '@/base/base.schema';
import { Ref } from '@/core/decorators/ref.decorator';
import { Guest } from '@/guest/guest.schema';
import { Listing } from '@/inventory/listing/listing.schema';
import { User } from '@/user/user.schema';
import { Prop } from '@nestjs/mongoose';
import mongoose, { HydratedDocument } from 'mongoose';

export type InquiryDocument = HydratedDocument<Inquiry>;

/**
 * Class representing a property inquiry in the system.
 * Extends the Base class to manage guest inquiries about
 * properties. Stores essential inquiry details including
 * guest information, property details, dates, and
 * communication history while tracking inquiry status
 * and resolution.
 */
@BaseSchema()
export class Inquiry extends Base {
	@Ref(Listing)
	listing?: Listing | mongoose.Types.ObjectId;

	@Ref(User)
	host: User | mongoose.Types.ObjectId;

	@Ref(User)
	user?: User | mongoose.Types.ObjectId;

	@Ref(Guest)
	guest?: Guest | mongoose.Types.ObjectId;

	@Prop({ default: 'pending' })
	sendGridStatus?: 'pending' | 'sent' | 'failed';

	@Prop()
	guests: number;

	@Prop()
	children: number;

	@Prop()
	checkIn: string;

	@Prop()
	checkOut: string;

	@Prop()
	adults: number;

	@Prop()
	message: string;

	constructor(data?: Partial<Inquiry>) {
		super(data);
		Object.assign(this, data || {});
	}
}

export const InquirySchema = BaseSchemaFactory.createForClass(Inquiry);
