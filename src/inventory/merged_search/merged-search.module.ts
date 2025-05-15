import { Module } from '@nestjs/common';
import { MergedSearchService } from './merged-search.service';
import { MergedSearchController } from './merged-search.controller';
import { ListingModule } from '../listing/listing.module';
import { BookingComModule } from '../booking_com/booking-com.module';

/**
 * Module for managing merged search functionalities within the application.
 * This module encapsulates all components, services, and controllers related
 * to merged search operations, providing a cohesive structure for handling
 * merged search data. It promotes modularity and separation of concerns,
 * ensuring that merged search-related operations are efficiently managed
 * and easily maintainable.
 */
@Module({
	imports: [ListingModule, BookingComModule],
	providers: [MergedSearchService],
	exports: [MergedSearchService],
	controllers: [MergedSearchController],
})
export class MergedSearchModule {}
