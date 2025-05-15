import { Base, BaseSchema, BaseSchemaFactory } from '@/base/base.schema';
import { Prop } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type RedawningChangeDocument = HydratedDocument<RedawningChange>;

/**
 * Class representing changes in Redawning property data.
 * Extends the Base class to track modifications and updates
 * to Redawning property listings, including change types and
 * associated property information.
 */
@BaseSchema()
export class RedawningChange extends Base {
	@Prop()
	propertyId: string;

	@Prop()
	type: string;

	@Prop()
	url: string;

	constructor(data?: Partial<RedawningChange>) {
		super(data);
		Object.assign(this, data || {});
	}
}

export const RedawningChangeSchema = BaseSchemaFactory.createForClass(RedawningChange);
