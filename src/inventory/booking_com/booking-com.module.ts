import { Module } from '@nestjs/common';
import { BookingComService } from './booking-com.service';
import { BookingComController } from './booking-com.controller';

/**
 * Module that handles Booking.com integration functionality.
 * Provides services and controllers for managing interactions
 * with the Booking.com platform, including property listing
 * synchronization and booking management.
 */
@Module({
	imports: [],
	providers: [BookingComService],
	exports: [BookingComService],
	controllers: [BookingComController],
})
export class BookingComModule {}
