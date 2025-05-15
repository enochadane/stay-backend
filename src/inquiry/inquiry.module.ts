import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Inquiry, InquirySchema } from './inquiry.schema';
import { ListingModule } from '@/inventory/listing/listing.module';
import { InquiryService } from './inquiry.service';
import { InquiryController } from './inquiry.controller';
import { UserModule } from '@/user/user.module';
import { GuestModule } from '@/guest/guest.module';
import { EmailModule } from '@/email/email.module';
import { MergedSearchModule } from '@/inventory/merged_search/merged-search.module';
import { AggregatorManagerModule } from '@/aggregator_manager/aggregator-manager.module';

/**
 * Module for managing inquiry functionalities within the application.
 * This module encapsulates all components, services, and controllers related
 * to inquiry management, providing a cohesive structure for handling inquiry data.
 * It promotes modularity and separation of concerns, ensuring that inquiry-related
 * operations are efficiently managed and easily maintainable.
 */
@Module({
	imports: [
		MongooseModule.forFeature([{ name: Inquiry.name, schema: InquirySchema }]),
		ListingModule,
		GuestModule,
		UserModule,
		EmailModule,
		MergedSearchModule,
		AggregatorManagerModule,
	],
	providers: [InquiryService],
	exports: [InquiryService],
	controllers: [InquiryController],
})
export class InquiryModule {}
