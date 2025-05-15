import { Module } from '@nestjs/common';
import { FixStatusHistoriesService } from './fix-status-histories';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { DatabaseModule } from '@/database/database.module';
import { SyncStatusService } from './sync-status';
import { InventoryModule } from '@/inventory/inventory.module';

@Module({
	imports: [
		ConfigModule.forRoot({
			isGlobal: true,
		}),
		ScheduleModule.forRoot(),
		InventoryModule,
		DatabaseModule,
	],
	providers: [FixStatusHistoriesService, SyncStatusService],
	exports: [],
	controllers: [],
})
export class ScriptsModule {
	/**
	 * Module for managing script functionalities within the application.
	 * This module encapsulates all components and services related to script execution,
	 * providing a cohesive structure for handling various utility scripts.
	 * It promotes modularity and separation of concerns, ensuring that script-related
	 * operations are efficiently managed and easily maintainable.
	 */
}
