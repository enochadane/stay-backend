import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PropertyInfoCaptureSchema, PropertyInfoCapture } from './property-info-capture.schema';
import { PropertyInfoCaptureService } from './property-info-capture.service';
import { PropertyInfoCaptureController } from './property-info-capture.controller';

/**
 * Module that manages property information capture functionality.
 * Handles the storage and retrieval of property-related information,
 * integrating with MongoDB for data persistence and providing
 * necessary controllers and services for property info management.
 */
@Module({
	imports: [MongooseModule.forFeature([{ name: PropertyInfoCapture.name, schema: PropertyInfoCaptureSchema }])],
	providers: [PropertyInfoCaptureService],
	exports: [],
	controllers: [PropertyInfoCaptureController],
})
export class PropertyInfoCaptureModule {}
