import { Body, Controller, Param, Post, Query } from '@nestjs/common';
import { ApiQuery, ApiTags } from '@nestjs/swagger';
import { BookingMigrationService } from './services/bookings-migration.service';
import { ListingMigrationService } from './services/listings-migration.service';
import { SyncBookingDto } from './dto/sync-booking.dto';
import { ConstantsMigrationService } from './services/constants-migration.service';
import { SyncCalendarMigrationService } from './services/sync-calendar-migration.service';
import { UserMigrationService } from './services/users-migration.service';
import { CalendarMigrateService } from './services/calendar-migration.service';
import { ListingFromPriceMigrationService } from './services/listings-from-price.migration';

/**
 * Controller that handles data migration operations.
 * Manages various migration services for different entities
 * including listings, bookings, constants, sync calendars,
 * users, and listing prices. Provides endpoints for
 * executing and managing migration processes.
 */
@Controller('migrate')
@ApiTags('Migration')
export class MigrationController {
	constructor(
		private readonly listingMigrationService: ListingMigrationService,
		private readonly bookingMigrationService: BookingMigrationService,
		private readonly constantsMigrationService: ConstantsMigrationService,
		private readonly syncCalendarMigrationService: SyncCalendarMigrationService,
		private readonly userMigrationService: UserMigrationService,
		private readonly calendarMigrateService: CalendarMigrateService,
		private readonly listingFromPriceMigrationService: ListingFromPriceMigrationService,
	) {}

	/**
	 * @returns Promise<{ok: boolean}>
	 */
	@Post('constants/static-data')
	async syncConstantsData() {
		await this.constantsMigrationService.migrate();
		return { ok: true };
	}

	/**
	 * @param dry boolean
	 * @returns Promise<any>
	 */
	@Post('listings/all')
	@ApiQuery({ name: 'dry', required: false, type: Boolean, description: 'Dry run' })
	async syncAllOldListing(@Query('dry') dry: boolean) {
		return await this.listingMigrationService.migrate(null, dry);
	}

	/**
	 * @param dry boolean
	 * @returns Promise<any>
	 */
	@Post('listings/host-ids')
	@ApiQuery({ name: 'dry', required: false, type: Boolean, description: 'Dry run' })
	async syncListingsHostId(@Query('dry') dry: boolean) {
		return await this.listingMigrationService.migrateHostIds(null, dry);
	}

	/**
	 * @param oldListingId string
	 * @param dry boolean
	 * @returns Promise<any>
	 */
	@Post('listings/:oldListingId')
	@ApiQuery({ name: 'dry', required: false, type: Boolean, description: 'Dry run' })
	async syncOldListing(@Param('oldListingId') oldListingId: string, @Query('dry') dry: boolean) {
		return await this.listingMigrationService.migrate(oldListingId, dry);
	}

	/**
	 * @param dto SyncBookingDto
	 * @param dry boolean
	 * @returns Promise<any>
	 */
	@Post('bookings')
	@ApiQuery({ name: 'dry', required: false, type: Boolean, description: 'Dry run' })
	async syncAllOldBookings(@Body() dto: SyncBookingDto, @Query('dry') dry: boolean) {
		return this.bookingMigrationService.migrate(dto, dry);
	}

	/**
	 * @param dry boolean
	 * @returns Promise<any>
	 */
	@Post('sync-calendars')
	@ApiQuery({ name: 'dry', required: false, type: Boolean, description: 'Dry run' })
	async syncAllSyncCalendars(@Query('dry') dry: boolean) {
		return this.syncCalendarMigrationService.migrate(dry);
	}

	/**
	 * @param dry boolean
	 * @returns Promise<any>
	 */
	@Post('sync-users')
	@ApiQuery({ name: 'dry', required: false, type: Boolean, description: 'Dry run' })
	async syncUsers(@Query('dry') dry: boolean) {
		return this.userMigrationService.migrate(null, dry);
	}

	/**
	 * @param dry boolean
	 * @returns Promise<any>
	 */
	@Post('migrate-calendar')
	@ApiQuery({ name: 'dry', required: false, type: Boolean, description: 'Dry run' })
	async migrateCalendar(@Query('dry') dry: boolean) {
		return this.calendarMigrateService.migrate(null, dry, true);
	}

	/**
	 * @param dry boolean
	 * @returns Promise<any>
	 */
	@Post('migrate-from-price')
	@ApiQuery({ name: 'dry', required: false, type: Boolean, description: 'Dry run' })
	async migrateFromPrice(@Query('dry') dry: boolean) {
		return this.listingFromPriceMigrationService.migrate(null, dry);
	}
}
