import { forwardRef, Module } from '@nestjs/common';
import { ListingModule } from '@/inventory/listing/listing.module';
import { QuoteModule } from '@/quote/quote.module';
import { UserModule } from '@/user/user.module';
import { GuestModule } from '@/guest/guest.module';
import { NextpaxParserService } from './nextpax-parser.service';
import { NextpaxService } from './nextpax.service';
import { MigrationModule } from '@/migration/migration.module';

/**
 * Module for integrating with the NextPax aggregator service.
 * This module is responsible for handling all interactions with the NextPax API,
 * including fetching property data, managing bookings, and processing responses.
 * It provides a structured approach to manage NextPax-related functionalities
 * within the application, ensuring efficient data flow and error handling.
 */
@Module({
	imports: [
		forwardRef(() => ListingModule),
		forwardRef(() => QuoteModule),
		forwardRef(() => UserModule),
		forwardRef(() => GuestModule),
		forwardRef(() => MigrationModule),
	],
	providers: [NextpaxService, NextpaxParserService],
	exports: [NextpaxService],
	controllers: [],
})
export class NextpaxModule {}
