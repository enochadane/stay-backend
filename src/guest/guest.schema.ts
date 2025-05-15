import { Base, BaseSchema, BaseSchemaFactory } from '@/base/base.schema';
import { Prop } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type GuestDocument = HydratedDocument<Guest>;

/**
 * Class representing a guest in the system.
 * Extends the Base class to manage guest profiles and information.
 * Stores essential guest details including contact information,
 * preferences, and booking history references. Used for managing
 * guest interactions and bookings across the platform.
 */
@BaseSchema()
export class Guest extends Base {
	@Prop()
	firstName: string;

	@Prop()
	lastName: string;

	@Prop()
	email: string;

	@Prop()
	phone: string;

	@Prop()
	type: 'checkout' | 'inquiry';

	constructor(data?: Partial<Guest>) {
		super(data);
		Object.assign(this, data || {});
	}
}

export const GuestSchema = BaseSchemaFactory.createForClass(Guest);
