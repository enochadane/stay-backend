import { Module, forwardRef } from '@nestjs/common';
import { QuoteService } from './quote.service';
import { Quote, QuoteSchema } from './quote.schema';
import { MongooseModule } from '@nestjs/mongoose';
import { StayappQuoteService } from './stayapp-quote.service';
import { QuoteController } from './quote.controller';
import { ListingModule } from '@/inventory/listing/listing.module';
import { AggregatorManagerModule } from '@/aggregator_manager/aggregator-manager.module';

/**
 * Module that encapsulates quote management functionality.
 * Provides services for creating, retrieving, and managing quotes
 * related to bookings and inventory items.
 */
@Module({
	imports: [
		MongooseModule.forFeature([{ name: Quote.name, schema: QuoteSchema }]),
		forwardRef(() => ListingModule),
		forwardRef(() => AggregatorManagerModule),
	],
	providers: [QuoteService, StayappQuoteService],
	exports: [QuoteService, StayappQuoteService],
	controllers: [QuoteController],
})
export class QuoteModule {}
