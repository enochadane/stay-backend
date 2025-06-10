import { forwardRef, Module } from '@nestjs/common';
import { QuoteModule } from '@/quote/quote.module';
import { UserModule } from '@/user/user.module';
import { MongooseModule } from '@nestjs/mongoose';
import { V3Module } from '@/v3/v3.module';
import { InventoryV3Service } from '../inventory_v3/inventory_v3.service';
import { RedawningDateParserService } from '../redawning/date-parser.service';
import { RedawningChange, RedawningChangeSchema } from '../redawning/redawning-change.schema';
import { RedawningChangeService } from '../redawning/redawning-change.service';
import { RedawningController } from '../redawning/redawning-controller';
import { RedawningService } from '../redawning/redawning.service';
import { ListingController } from './listing.controller';
import { Listing, ListingSchema } from './listing.schema';
import { ListingService } from './services/listing.service';
import { SearchService } from './services/search.service';
import { MigrationModule } from '@/migration/migration.module';
import { ListingV4Controller } from './listing-v4.controller';
import { ListingCalendarService } from './services/listing-calendar.service';
import { ListingReportService } from './services/listing-report.service';
import { PartnerModule } from '@/aggregator_manager/partner/partner.module';
import { ListingReportController } from './listing-report.controller';
import { AggregatorManagerModule } from '@/aggregator_manager/aggregator-manager.module';
import { GeoReportService } from './services/geo-report.service';
import { ListingQueryBuilderService } from './services/listing-query-builder.service';
import { ListingSearchService } from './services/listing-search.service';
import { ListingReportSearchService } from './services/listing-report-search.service';
import { ListingReportQueryBuilderService } from './services/listing-report-query-builder.service';

/**
 * Module for managing property listing functionalities within the application.
 * This module encapsulates all components, services, and controllers related to
 * property listing management, providing a cohesive structure for handling listing data.
 * It promotes modularity and separation of concerns, ensuring that listing-related
 * operations are efficiently managed and easily maintainable.
 */
@Module({
	imports: [
		MongooseModule.forFeature([
			{ name: Listing.name, schema: ListingSchema },
			{ name: RedawningChange.name, schema: RedawningChangeSchema },
		]),
		forwardRef(() => V3Module),
		QuoteModule,
		forwardRef(() => UserModule),
		forwardRef(() => MigrationModule),
		forwardRef(() => PartnerModule),
		forwardRef(() => AggregatorManagerModule),
	],
	providers: [
		ListingService,
		ListingCalendarService,
		InventoryV3Service,
		SearchService,
		RedawningService,
		RedawningChangeService,
		RedawningDateParserService,
		ListingReportService,
		GeoReportService,
		ListingQueryBuilderService,
		ListingSearchService,
		ListingReportSearchService,
		ListingReportQueryBuilderService,
	],
	exports: [
		ListingService,
		ListingCalendarService,
		RedawningService,
		SearchService,
		ListingReportService,
		GeoReportService,
		ListingSearchService,
	],
	controllers: [ListingController, RedawningController, ListingV4Controller, ListingReportController],
})
export class ListingModule {}
