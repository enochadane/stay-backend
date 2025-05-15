import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PropertyManagerRequest, PropertyManagerRequestSchema } from './property-manager-request.schema';
import { PropertyManagerRequestService } from './property-manager-request.service';
import { PropertyManagerRequestController } from './property-manager-request.controller';
import { EmailModule } from '@/email/email.module';

/**
 * Module that handles property manager request functionality.
 * Manages requests from property managers, integrating with MongoDB
 * for data persistence and the Email module for notifications.
 * Provides services and controllers for processing and tracking
 * property manager applications.
 */
@Module({
	imports: [
		MongooseModule.forFeature([{ name: PropertyManagerRequest.name, schema: PropertyManagerRequestSchema }]),
		EmailModule,
	],
	providers: [PropertyManagerRequestService],
	exports: [],
	controllers: [PropertyManagerRequestController],
})
export class PropertyManagerRequestModule {}
