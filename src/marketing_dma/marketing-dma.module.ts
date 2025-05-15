import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MarketingDMASchema, MarketingDMA } from './marketing-dma.schema';
import { MarketingDMAService } from './marketing-dma.service';
import { MarketingDMAController } from './marketing-dma.controller';
import { InquiryModule } from '@/inquiry/inquiry.module';
import { ListingModule } from '@/inventory/listing/listing.module';

/**
 * Module for managing marketing DMA functionalities within the application.
 * This module encapsulates all components, services, and controllers related to
 * marketing management, providing a cohesive structure for handling marketing data.
 * It promotes modularity and separation of concerns, ensuring that marketing-related
 * operations are efficiently managed and easily maintainable.
 */
@Module({
	imports: [
		MongooseModule.forFeature([{ name: MarketingDMA.name, schema: MarketingDMASchema }]),
		ListingModule,
		InquiryModule,
	],
	providers: [MarketingDMAService],
	exports: [],
	controllers: [MarketingDMAController],
})
export class MarketingDMAModule {}
