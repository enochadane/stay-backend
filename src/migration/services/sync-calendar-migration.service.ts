import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { V3InventoryService } from '@/v3/v3-inventory.service';
import { SyncCalendarService } from '@/sync_calendar/sync-calendar.service';
import { ListingService } from '@/inventory/listing/services/listing.service';

/**
 * Service for managing calendar synchronization during migration.
 * This class implements the logic to ensure that calendar data is accurately
 * synchronized between systems during the migration process.
 * It promotes data integrity and consistency, facilitating smooth transitions
 * between systems.
 */
@Injectable()
export class SyncCalendarMigrationService {
	readonly logger = new AppLogger(SyncCalendarMigrationService.name);
	constructor(
		private readonly v3InventoryService: V3InventoryService,
		private readonly listingService: ListingService,
		private readonly syncCalendarService: SyncCalendarService,
	) {
		// this.migrate();
	}

	/**
	 * @param dry boolean
	 * @returns Promise<{total: number, migrated: number, alreadyMigrated: number, errors: any[], failed: number, dry: boolean}>
	 */
	async migrate(dry = true) {
		const queryRunner = this.v3InventoryService.dataSource.createQueryRunner();
		await queryRunner.connect();
		const syncCalendars = await queryRunner.query(`SELECT * FROM property_synced_calendars`);
		const report = {
			total: syncCalendars.length,
			migrated: 0,
			alreadyMigrated: 0,
			errors: [],
			failed: 0,
			dry,
		};

		for (const syncCalendar of syncCalendars) {
			try {
				await this.runMigration(syncCalendar, report, dry);
			} catch (e) {
				report.errors.push({ syncCalendar, error: e });
			}
		}
		report.failed = report.total - report.migrated - report.alreadyMigrated;
		await queryRunner.release();

		this.logger.log(report, `Sync calendar migration report`);
		return report;
	}

	/**
	 * @param syncCalendar any
	 * @param report {migrated: number, alreadyMigrated: number, errors: any[]}
	 * @param dry boolean
	 * @returns Promise<void>
	 */
	async runMigration(
		syncCalendar: any,
		report: {
			migrated: number;
			alreadyMigrated: number;
			errors: any[];
		},
		dry: boolean,
	) {
		const listing = await this.listingService.findOne({ oldListingId: syncCalendar.listing_id });
		if (!listing) {
			this.logger.warn(`Listing not found for sync calendar ${syncCalendar.rec_id}`);
			report.errors.push({ syncCalendar, error: 'Listing not found' });
			return;
		}

		const alreadyMigratedSyncCalendar = await this.syncCalendarService.findOne({ oldRecId: syncCalendar.rec_id });

		if (alreadyMigratedSyncCalendar) {
			this.logger.warn(`Sync calendar ${syncCalendar.rec_id} already migrated`);
			report.alreadyMigrated++;
			return;
		}

		if (!dry) {
			await this.syncCalendarService.create({
				listing: listing._id,
				name: syncCalendar.name,
				url: syncCalendar.url,
				oldRecId: syncCalendar.rec_id,
			});
		}

		report.migrated++;
	}
}
