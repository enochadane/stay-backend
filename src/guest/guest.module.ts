import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { GuestService } from './guest.service';
import { Guest, GuestSchema } from './guest.schema';
import { GuestController } from './guest.controller';

/**
 * Module that handles guest management functionality.
 * Provides services and controllers for managing guest information,
 * integrating with MongoDB for data persistence and exposing
 * necessary endpoints for guest-related operations.
 */
@Module({
	imports: [MongooseModule.forFeature([{ name: Guest.name, schema: GuestSchema }])],
	providers: [GuestService],
	exports: [GuestService],
	controllers: [GuestController],
})
export class GuestModule {}
