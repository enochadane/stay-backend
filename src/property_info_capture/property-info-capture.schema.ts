import { Base, BaseSchema, BaseSchemaFactory } from '@/base/base.schema';
import { Prop } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { User } from '@/user/user.schema';
import { Ref } from '@/core/decorators/ref.decorator';
import { MongoId } from '@/core/types';
export type PropertyInfoCaptureDocument = HydratedDocument<PropertyInfoCapture>;

/**
 * Class representing property information capture data.
 * Extends the Base class to store and manage property details
 * submitted by users, including contact information and basic
 * property specifications. Used for initial property registration
 * and information gathering processes.
 */
@BaseSchema()
export class PropertyInfoCapture extends Base {
	@Ref(User)
	user?: MongoId | User;

	@Prop()
	firstName?: string;

	@Prop()
	lastName?: string;

	@Prop()
	email?: string;

	@Prop()
	phone?: string;

	@Prop()
	zipCode?: string;

	@Prop()
	bedrooms?: number;

	@Prop()
	bathrooms?: number;

	@Prop()
	propertyType?: string;

	@Prop()
	propertyAddress?: string;

	@Prop()
	maxGuests?: number;

	@Prop()
	plan?: string;

	constructor(data?: Partial<PropertyInfoCapture>) {
		super(data);
		Object.assign(this, data || {});
	}
}

export const PropertyInfoCaptureSchema = BaseSchemaFactory.createForClass(PropertyInfoCapture);
