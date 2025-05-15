import { forwardRef, Module } from '@nestjs/common';
import { ListingMigrationService } from './services/listings-migration.service';
import { V3Module } from '@/v3/v3.module';
import { BookingMigrationService } from './services/bookings-migration.service';
import { MigrationController } from './migration.controller';
import { BookingModule } from '@/booking/booking.module';
import { ConstantsMigrationService } from './services/constants-migration.service';
import { SyncCalendarMigrationService } from './services/sync-calendar-migration.service';
import { SyncCalendarModule } from '@/sync_calendar/sync-calendar.module';
import { UserMigrationService } from './services/users-migration.service';
import { UserModule } from '@/user/user.module';
import { ListingModule } from '@/inventory/listing/listing.module';
import { ListingFromPriceMigrationService } from './services/listings-from-price.migration';
import { CalendarMigrateService } from './services/calendar-migration.service';
import { ReviewsCSVMigrationService } from './services/reviews-csv-migration.service';
import { ReviewModule } from '@/review/review.module';
import { ListingImagesMigrationService } from './services/listings-images.migration.service';
import { PictureModule } from '@/picture/picture.module';

/**
 * Module for managing migration functionalities within the application.
 * This module encapsulates all components, services, and controllers related to
 * data migration, providing a cohesive structure for handling migration operations.
 * It promotes modularity and separation of concerns, ensuring that migration-related
 * tasks are efficiently managed and easily maintainable.
 */

@Module({
	imports: [
		forwardRef(() => V3Module),
		forwardRef(() => ListingModule),
		forwardRef(() => BookingModule),
		forwardRef(() => SyncCalendarModule),
		forwardRef(() => UserModule),
		forwardRef(() => ReviewModule),
		PictureModule,
	],
	providers: [
		ListingMigrationService,
		BookingMigrationService,
		ConstantsMigrationService,
		SyncCalendarMigrationService,
		UserMigrationService,
		ListingFromPriceMigrationService,
		CalendarMigrateService,
		ReviewsCSVMigrationService,
		ListingImagesMigrationService,
	],
	exports: [CalendarMigrateService, ListingFromPriceMigrationService, ListingImagesMigrationService],
	controllers: [MigrationController],
})
export class MigrationModule {}
