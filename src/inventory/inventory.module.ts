import { Module } from '@nestjs/common';
import { MergedSearchModule } from './merged_search/merged-search.module';
import { ListingModule } from './listing/listing.module';
import { BookingComModule } from './booking_com/booking-com.module';

/**
 * Module that encapsulates inventory management functionality.
 * Provides services for managing inventory items, including CRUD operations
 * and integration with other modules for inventory-related business logic.
 */
@Module({
	imports: [ListingModule, BookingComModule, MergedSearchModule],
	providers: [],
	exports: [],
	controllers: [],
})
export class InventoryModule {}
