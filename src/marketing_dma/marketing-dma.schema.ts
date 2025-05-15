import { Base, BaseSchema, BaseSchemaFactory } from '@/base/base.schema';
import { Prop } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type MarketingDMADocument = HydratedDocument<MarketingDMA>;

/**
 * Class representing a Designated Market Area (DMA) for marketing purposes.
 * Extends the Base class to manage geographic market segments and
 * marketing-related data. Supports targeting and analysis of property
 * listings by market area, including demographic and geographic data.
 * Used for market-specific pricing, promotions, and analytics.
 */
@BaseSchema()
export class MarketingDMA extends Base {
	@Prop()
	location: [number, number];

	@Prop()
	address: string;

	@Prop()
	radius: number;

	@Prop()
	activeListings?: number;

	@Prop()
	uniqueOwners?: number;

	@Prop()
	inquiries?: number;

	@Prop()
	inquiryStartDate?: Date;

	@Prop()
	inquiryEndDate?: Date;

	constructor(data?: Partial<MarketingDMA>) {
		super(data);
		Object.assign(this, data || {});
	}
}

export const MarketingDMASchema = BaseSchemaFactory.createForClass(MarketingDMA);
