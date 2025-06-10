import { forwardRef, Module } from '@nestjs/common';
import { AggregatorManagerService } from './aggregator-manager.service';
import { AggregatorManagerController } from './aggregator-manager.controller';
import { PartnerModule } from './partner/partner.module';
import { HostawayService } from './aggregators/hostaway/hostaway.service';
import { OwnerRezService } from './aggregators/ownerrez/ownerrez.service';
import { AGGREGATOR_SERVICES } from './aggregators/aggregator.service';
import { ListingModule } from '@/inventory/listing/listing.module';
import { HostawayModule } from './aggregators/hostaway/hostaway.module';
import { OwnerRezModule } from './aggregators/ownerrez/ownerrez.module';
import { NextpaxModule } from './aggregators/nextpax/nextpax.module';
import { NextpaxService } from './aggregators/nextpax/nextpax.service';
import { RentalsUnitedModule } from './aggregators/rentals_united/rentals-united.module';
import { RentalsUnitedService } from './aggregators/rentals_united/rentals-united.service';
import { MigrationModule } from '@/migration/migration.module';
import { JuneHomesModule } from './aggregators/june_homes/june-homes.module';

// cspell:words june
/**
 * Module for managing aggregator functionalities within the application.
 * This module serves as a central point for integrating various aggregator services,
 * handling dependencies, and providing necessary configurations.
 * It encapsulates the logic related to aggregators, ensuring a clean separation
 * of concerns and promoting modular architecture.
 */
@Module({
	imports: [
		PartnerModule,
		forwardRef(() => ListingModule),
		HostawayModule,
		OwnerRezModule,
		NextpaxModule,
		RentalsUnitedModule,
		JuneHomesModule,
		MigrationModule,
	],
	providers: [
		AggregatorManagerService,
		{
			provide: AGGREGATOR_SERVICES,
			useFactory: (...args) => args,
			inject: [RentalsUnitedService, HostawayService, OwnerRezService, NextpaxService],
		},
	],
	exports: [AggregatorManagerService],
	controllers: [AggregatorManagerController],
})
export class AggregatorManagerModule {}
