import { forwardRef, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SyncCalendar, SyncCalendarSchema } from './sync-calendar.schema';
import { SyncCalendarService } from './sync-calendar.service';
import { SyncCalendarController } from './sync-calendar.controller';
import { ListingModule } from '@/inventory/listing/listing.module';

/**
 * Module that manages calendar synchronization functionality.
 * Handles synchronization of calendars between different systems,
 * integrating with MongoDB for storing sync data and the Listing
 * module for property availability management. Provides services
 * for maintaining up-to-date calendar information.
 */
@Module({
	imports: [
		MongooseModule.forFeature([{ name: SyncCalendar.name, schema: SyncCalendarSchema }]),
		forwardRef(() => ListingModule),
	],
	providers: [SyncCalendarService],
	exports: [SyncCalendarService],
	controllers: [SyncCalendarController],
})
export class SyncCalendarModule {}
