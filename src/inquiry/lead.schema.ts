import { Base, BaseSchema, BaseSchemaFactory } from '@/base/base.schema';
import { Prop } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type LeadDocument = HydratedDocument<Lead>;

/**
 * Class representing a lead in the system.
 * Used to track leads submitted to external providers.
 */
@BaseSchema()
export class Lead extends Base {
	@Prop({ required: true })
	providerId: string;

	@Prop({ required: true })
	externalId: string;

	@Prop({ required: true })
	propertyId: string;

	@Prop({ required: true })
	status: string;

	@Prop({ type: Object, required: true })
	leadData: Record<string, any>;

	@Prop({ required: true })
	declare createdAt: Date;

	constructor(data?: Partial<Lead>) {
		super(data);
		Object.assign(this, data || {});
	}
}

export const LeadSchema = BaseSchemaFactory.createForClass(Lead);
