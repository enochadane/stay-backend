import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser, JwtAuthGuard, User } from '@/nest-auth';
import { SyncCalendarService } from './sync-calendar.service';
import { CreateSyncCalendarDto, UpdateSyncCalendarDto } from './dto/create-sync-calendar.dto';
import mongoose from 'mongoose';
import { ListingService } from '@/inventory/listing/services/listing.service';
import { BusinessError } from '@/common/business-error';

/**
 * Controller for managing sync calendar operations within the application.
 * This class handles incoming requests related to sync calendar creation, retrieval,
 * updates, and deletions, delegating the business logic to the appropriate services.
 * It serves as the entry point for sync calendar functionalities, ensuring that all
 * operations are performed efficiently and securely.
 */
@Controller('sync-calendars')
@ApiTags('Sync Calendars')
export class SyncCalendarController {
	constructor(
		private readonly service: SyncCalendarService,
		private readonly listingService: ListingService,
	) {}

	@Post('by-host-id/:hostId')
	async create(@Param('hostId') hostId: string, @Body() dto: CreateSyncCalendarDto) {
		const listing = await this.listingService.findById(dto.listing);
		if (!listing) {
			throw new BusinessError('NOT_FOUND', 'Listing not found');
		}
		if (listing.hostId !== hostId) {
			throw new BusinessError('FORBIDDEN', 'Listing does not belong to host');
		}
		const existingCalendar = await this.service.findOne({
			url: dto.url,
			listing: new mongoose.Types.ObjectId(dto.listing),
			enabled: true,
		});
		if (existingCalendar) {
			throw new BusinessError('CALENDAR_ALREADY_EXISTS');
		}
		return this.service.create({
			...dto,
			listing: new mongoose.Types.ObjectId(dto.listing),
		});
	}

	@Patch('/by-host-id/:hostId/:id')
	async update(@Param('hostId') hostId: string, @Param('id') id: string, @Body() dto: UpdateSyncCalendarDto) {
		const syncCalendar = await this.service.findOne({ _id: id });
		if (!syncCalendar) {
			throw new BusinessError('NOT_FOUND', 'Sync calendar not found');
		}
		const listing = await this.listingService.findOne({ _id: syncCalendar.listing });
		if (!listing) {
			throw new BusinessError('NOT_FOUND', 'Listing not found');
		}
		if (listing.hostId !== hostId) {
			throw new BusinessError('FORBIDDEN', 'Listing does not belong to host');
		}

		const existingCalendar = await this.service.findOne({
			_id: { $ne: syncCalendar._id },
			url: dto.url,
			listing: syncCalendar.listing,
			enabled: true,
		});

		if (existingCalendar) {
			throw new BusinessError('CALENDAR_ALREADY_EXISTS');
		}

		return this.service.updateOne({ _id: id }, { $set: dto });
	}

	@Post('by-host-id/:hostId/:id/sync')
	async syncCalendar(@Param('hostId') hostId: string, @Param('id') id: string) {
		const syncCalendar = await this.service.findById(id);
		if (!syncCalendar) {
			throw new BusinessError('NOT_FOUND', 'Sync calendar not found');
		}
		const listing = await this.listingService.findOne({ _id: syncCalendar.listing });
		if (!listing) {
			throw new BusinessError('NOT_FOUND', 'Listing not found');
		}
		if (listing.hostId !== hostId) {
			throw new BusinessError('FORBIDDEN', 'Listing does not belong to host');
		}
		return this.service.syncCalendar(id, syncCalendar, true);
	}

	@Get('by-host-id/:hostId/:listingId/calendars')
	async getCalendarsByListingId(@Param('hostId') hostId: string, @Param('listingId') listingId: string) {
		const listing = await this.listingService.findById(listingId);
		if (!listing) {
			throw new BusinessError('NOT_FOUND', 'Listing not found');
		}
		if (listing.hostId !== hostId) {
			throw new BusinessError('FORBIDDEN', 'Listing does not belong to host');
		}

		return this.service.find({ listing: listingId });
	}

	@UseGuards(JwtAuthGuard)
	@Get('by-host-id/:listingId/calendars')
	async getCalendarsByHostListingId(@CurrentUser() user: User, @Param('listingId') listingId: string) {
		const listing = await this.listingService.findById(listingId);
		if (!listing) {
			throw new BusinessError('NOT_FOUND', 'Listing not found');
		}
		if (listing.host.toString() !== user.id.toString()) {
			throw new BusinessError(
				'FORBIDDEN',
				`Listing does not belong to host ${listing.host.toString()} - ${user.id.toString()}`,
			);
		}

		return this.service.find({ listing: listingId });
	}

	@UseGuards(JwtAuthGuard)
	@Post()
	async create_by_host_id(@CurrentUser() user: User, @Body() dto: CreateSyncCalendarDto) {
		const hostId = user.id.toString();
		const listing = await this.listingService.findById(dto.listing);
		if (!listing) {
			throw new BusinessError('NOT_FOUND', 'Listing not found');
		}
		console.log(listing.host.toString(), hostId);
		if (listing.host.toString() !== hostId) {
			throw new BusinessError('FORBIDDEN', 'Listing does not belong to host');
		}
		const existingCalendar = await this.service.findOne({
			url: dto.url,
			listing: new mongoose.Types.ObjectId(dto.listing),
			enabled: true,
		});
		if (existingCalendar) {
			throw new BusinessError('CALENDAR_ALREADY_EXISTS');
		}
		return this.service.create({
			...dto,
			listing: new mongoose.Types.ObjectId(dto.listing),
		});
	}
}
