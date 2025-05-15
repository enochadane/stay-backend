import { Base, BaseSchema, BaseSchemaFactory } from '@/base/base.schema';
import { Prop } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PropertyManagerRequestDocument = HydratedDocument<PropertyManagerRequest>;

/**
 * Class representing a property manager request in the system.
 * Extends the Base class to manage requests from property managers
 * for listing their properties. Tracks essential information like
 * contact details, property counts, and request status.
 */
@BaseSchema()
export class PropertyManagerRequest extends Base {
	@Prop()
	fullName: string;

	@Prop()
	email: string;

	@Prop()
	phone: string;

	@Prop()
	numberOfProperties: number;

	@Prop()
	companyName: string;

	@Prop()
	propertyManagementSoftware?: string;

	constructor(data?: Partial<PropertyManagerRequest>) {
		super(data);
		Object.assign(this, data || {});
	}
}

export const PropertyManagerRequestSchema = BaseSchemaFactory.createForClass(PropertyManagerRequest);
