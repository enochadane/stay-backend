import { forwardRef, Module } from '@nestjs/common';
import { ListingModule } from '@/inventory/listing/listing.module';
import { QuoteModule } from '@/quote/quote.module';
import { UserModule } from '@/user/user.module';
import { GuestModule } from '@/guest/guest.module';
import { RentalsUnitedService } from './rentals-united.service';
import { RentalsUnitedParserService } from './rentals-united-parser.service';
import { MigrationModule } from '@/migration/migration.module';

/**
 * Module for integrating with the Rentals United aggregator service.
 * This module is designed to manage all interactions with the Rentals United API,
 * including property data retrieval, booking management, and synchronization tasks.
 * It provides a cohesive structure for handling Rentals United functionalities
 * within the application, promoting maintainability and scalability.
 */
@Module({
	imports: [
		forwardRef(() => ListingModule),
		forwardRef(() => QuoteModule),
		forwardRef(() => UserModule),
		forwardRef(() => GuestModule),
		forwardRef(() => MigrationModule),
	],
	providers: [RentalsUnitedService, RentalsUnitedParserService],
	exports: [RentalsUnitedService],
	controllers: [],
})
export class RentalsUnitedModule {}
