import { Prop } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { Base, BaseSchema, BaseSchemaFactory } from '@/core/base/base.schema';
import { Ref } from '@/core/decorators/ref.decorator';
import { User } from '@/user/user.schema';
import { MongoId } from '@/core/types';
import { Listing } from '@/inventory/listing/listing.schema';
import { Booking } from '@/booking/booking.schema';
import { Guest } from '@/guest/guest.schema';

export type ReviewDocument = HydratedDocument<Review>;

/**
 * Class representing a review in the system.
 * Extends the Base class to manage property and booking reviews,
 * tracking ratings, comments, and relationships between guests,
 * hosts, and properties. Supports different review sources and
 * maintains review metadata.
 */
@BaseSchema()
export class Review extends Base {
	@Ref(Listing)
	listing: Listing | MongoId;

	@Ref(Booking)
	booking?: Booking | MongoId;

	@Ref(Guest)
	guest?: Guest | MongoId;

	@Ref(User)
	user?: User | MongoId;

	@Ref(User)
	host?: User | MongoId;

	@Prop()
	by: 'host' | 'guest' | 'user' | 'external';

	@Prop()
	subject?: string;

	@Prop()
	reviewerName?: string;

	@Prop()
	rating?: number;

	@Prop()
	comment?: string;

	@Prop()
	source?: string;

	@Prop({ default: false })
	deleted?: boolean;

	@Prop()
	created: Date;

	constructor(data?: Partial<Review>) {
		super(data);
		Object.assign(this, data || {});
	}
}

export const ReviewSchema = BaseSchemaFactory.createForClass(Review);
