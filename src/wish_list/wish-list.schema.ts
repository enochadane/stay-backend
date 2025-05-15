import { Base, BaseSchema, BaseSchemaFactory } from '@/base/base.schema';
import { Ref } from '@/core/decorators/ref.decorator';
import { Listing } from '@/inventory/listing/listing.schema';
import { HydratedDocument } from 'mongoose';
import { User } from '@/user/user.schema';
import { MongoId } from '@/core/types';
import { Prop } from '@nestjs/mongoose';

export type WishListDocument = HydratedDocument<WishList>;

/**
 * Class representing a wish list in the system.
 * Extends the Base class to manage user-created collections of
 * favorite or saved property listings. Supports organizing listings
 * into named lists with custom metadata and sharing capabilities.
 * Used for personalized user experience and property bookmarking.
 */
@BaseSchema()
export class WishList extends Base {
	@Ref(Listing)
	listing: Listing | MongoId;

	@Ref(User)
	user: User | MongoId;

	@Prop({ default: 'Favorite' })
	listName: string;

	constructor(data?: Partial<WishList>) {
		super(data);

		Object.assign(this, data || {});
	}
}

export const WishListSchema = BaseSchemaFactory.createForClass(WishList);

WishListSchema.index({ listing: 1, user: 1, listName: 1 }, { unique: true });
