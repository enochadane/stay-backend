import { forwardRef, Module } from '@nestjs/common';
import { ListingModule } from '@/inventory/listing/listing.module';
import { HostawayParserService } from './hostaway-parser.service';
import { HostawayService } from './hostaway.service';
import { QuoteModule } from '@/quote/quote.module';
import { UserModule } from '@/user/user.module';
import { GuestModule } from '@/guest/guest.module';

/**
 * Module for integrating with the Hostaway aggregator service.
 * This module contains all the necessary components, services, and controllers
 * required to interact with the Hostaway API and manage related data.
 * It facilitates the retrieval and processing of property listings and bookings
 * from Hostaway, ensuring smooth operations within the application.
 */
@Module({
	imports: [
		forwardRef(() => ListingModule),
		forwardRef(() => QuoteModule),
		forwardRef(() => UserModule),
		forwardRef(() => GuestModule),
	],
	providers: [HostawayService, HostawayParserService],
	exports: [HostawayService],
	controllers: [],
})
export class HostawayModule {}
