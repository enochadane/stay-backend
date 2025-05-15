import { forwardRef, Module } from '@nestjs/common';
import { ListingModule } from '@/inventory/listing/listing.module';
import { QuoteModule } from '@/quote/quote.module';
import { UserModule } from '@/user/user.module';
import { GuestModule } from '@/guest/guest.module';
import { OwnerRezParserService } from './ownerrez-parser.service';
import { OwnerRezService } from './ownerrez.service';
import { OwnerRezCalendarParserService } from './ownerrez-calendar-parser.service';

/**
 * Module for integrating with the OwnerRez aggregator service.
 * This module encapsulates the logic required to communicate with the OwnerRez API,
 * manage property listings, and handle booking operations.
 * It serves as a bridge between the application and OwnerRez, ensuring
 * seamless data synchronization and operational efficiency.
 */
@Module({
	imports: [
		forwardRef(() => ListingModule),
		forwardRef(() => QuoteModule),
		forwardRef(() => UserModule),
		forwardRef(() => GuestModule),
	],
	providers: [OwnerRezService, OwnerRezParserService, OwnerRezCalendarParserService],
	exports: [OwnerRezService],
	controllers: [],
})
export class OwnerRezModule {}
