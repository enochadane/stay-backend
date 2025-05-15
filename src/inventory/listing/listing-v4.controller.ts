import { Body, Controller, Param, Patch, UseGuards, Get, Query, Delete } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ListingService } from './services/listing.service';
import { ValidObjectIdPipe } from '@/core/pipes/valid-object-id.pipe';
import { AppLogger } from '@/app.logger';
import { UpdateCalendarDto, UpdateDefaultCalendarDto } from './dto/update-calendar.dto';
import { CurrentToken, JwtAuthGuard } from '@/nest-auth';
import { ApiFilterQuery } from '@/core/pipes/parse-json.pipe';
import { BusinessError } from '@/common/business-error';
import { JwtPayload } from '@/auth/auth.types';
import { UpdateListingByAdminDto, UpdateListingByHostDto } from './dto/update-listing.dto';
import { UserRole } from '@/user/user.schema';
import { ListingStatusDto } from './dto/listing.dto';
import { ListingCalendarService } from './services/listing-calendar.service';
import { FilterHostListingDto, FilterMyListingDto } from '../dto/find-listings.dto';
import { RoleGuard } from '@/auth/guards/role.guard';
import _ from 'lodash';
import { ListingReportService } from './services/listing-report.service';
import { AggregatorManagerService } from '@/aggregator_manager/aggregator-manager.service';
import { MongoId } from '@/core/types';

/**
 * Controller for managing version 4 of property listing operations within the application.
 * This class handles incoming requests related to listing creation, retrieval, updates,
 * and deletions, delegating the business logic to the appropriate services.
 * It serves as the entry point for version 4 listing management functionalities,
 * ensuring that all operations are performed efficiently and securely.
 */
@Controller('listings-v4')
@ApiTags('Listing V4')
@ApiBearerAuth()
export class ListingV4Controller {
	private readonly logger = new AppLogger(ListingV4Controller.name);
	constructor(
		private readonly service: ListingService,
		private readonly listingCalendarService: ListingCalendarService,
		private readonly listingReportService: ListingReportService,
		private readonly aggregatorManagerService: AggregatorManagerService,
	) {}

	/**
	 * Updates the calendar for a listing.
	 * @param id - The ID of the listing to update.
	 * @param dto - The data transfer object containing calendar updates.
	 * @param token - The JWT token payload of the current user.
	 * @returns A promise that resolves to the updated calendar.
	 * @throws BusinessError if the listing is not found or the user is not authorized.
	 */
	@Patch(':id/calendar')
	@UseGuards(JwtAuthGuard)
	async updateCalendar(
		@Param('id', new ValidObjectIdPipe()) id: string,
		@Body() dto: UpdateCalendarDto,
		@CurrentToken() token: JwtPayload,
	) {
		const listing = await this.service.findById(id);
		if (!listing) {
			throw new BusinessError('NOT_FOUND', 'Listing not found', { id });
		}
		if (token.role !== UserRole.ADMIN && listing.host.toString() !== token.sub) {
			throw new BusinessError('FORBIDDEN', 'Host id does not match', { id, host: listing.host });
		}

		return this.listingCalendarService.updateCalendar(id, dto);
	}

	/**
	 * Updates the default calendar for a listing.
	 * @param id - The ID of the listing to update.
	 * @param dto - The data transfer object containing default calendar updates.
	 * @param token - The JWT token payload of the current user.
	 * @returns A promise that resolves to the updated default calendar.
	 * @throws BusinessError if the listing is not found or the user is not authorized.
	 */
	@Patch(':id/default-calendar')
	@UseGuards(JwtAuthGuard)
	async updateDefaultCalendar(
		@Param('id', new ValidObjectIdPipe()) id: string,
		@Body() dto: UpdateDefaultCalendarDto,
		@CurrentToken() token: JwtPayload,
	) {
		const listing = await this.service.findById(id);
		if (!listing) {
			throw new BusinessError('NOT_FOUND', 'Listing not found', { id });
		}
		if (token.role !== UserRole.ADMIN && listing.host.toString() !== token.sub) {
			throw new BusinessError('FORBIDDEN', 'Host id does not match', { id, host: listing.host });
		}

		return this.listingCalendarService.updateDefaultCalendar(id, dto);
	}

	/**
	 * Updates a listing by the host.
	 * @param id - The ID of the listing to update.
	 * @param dto - The data transfer object containing listing updates.
	 * @param token - The JWT token payload of the current user.
	 * @returns A promise that resolves to the result of the update operation.
	 * @throws BusinessError if the listing is not found or the user is not authorized.
	 */
	@Patch(':id')
	@UseGuards(JwtAuthGuard)
	async update(
		@Param('id', new ValidObjectIdPipe()) id: string,
		@Body() dto: UpdateListingByHostDto,
		@CurrentToken() token: JwtPayload,
	) {
		const listing = await this.service.findById(id);
		if (!listing) {
			throw new BusinessError('NOT_FOUND', 'Listing not found', { id });
		}
		if (token.role !== UserRole.ADMIN && listing.host?.toString() !== token.sub) {
			throw new BusinessError('FORBIDDEN', 'Host id does not match', { id, host: listing.host });
		}
		const updates: Record<string, any> = _.omit(dto, ['content']);

		if (dto.content) {
			for (const key in dto.content) {
				updates[`content.${key}`] = dto.content[key];
			}
		}
		return this.service.updateOne({ _id: id }, { $set: updates });
	}

	/**
	 * Updates a listing by an admin.
	 * @param id - The ID of the listing to update.
	 * @param dto - The data transfer object containing listing updates.
	 * @returns A promise that resolves to the result of the update operation.
	 * @throws BusinessError if the listing is not found.
	 */
	@Patch(':id/by-admin')
	@UseGuards(JwtAuthGuard, RoleGuard(UserRole.ADMIN, UserRole.SALE))
	async updateByAdmin(@Param('id', new ValidObjectIdPipe()) id: string, @Body() dto: UpdateListingByAdminDto) {
		const listing = await this.service.findById(id);
		if (!listing) {
			throw new BusinessError('NOT_FOUND', 'Listing not found', { id });
		}
		const updates: Record<string, any> = _.omit(dto, ['content']);

		if (dto.content) {
			for (const key in dto.content) {
				updates[`content.${key}`] = dto.content[key];
			}
		}
		return this.service.updateOne({ _id: id }, { $set: updates });
	}

	/**
	 * Updates the status of a listing.
	 * @param id - The ID of the listing to update.
	 * @param dto - The data transfer object containing status updates.
	 * @param token - The JWT token payload of the current user.
	 * @returns A promise that resolves to the updated listing status.
	 * @throws BusinessError if the listing is not found or the user is not authorized.
	 */
	@Patch(':id/status')
	@UseGuards(JwtAuthGuard)
	async updateStatus(
		@Param('id', new ValidObjectIdPipe()) id: string,
		@Body() dto: ListingStatusDto,
		@CurrentToken() token: JwtPayload,
	) {
		const listing = await this.service.findById(id);
		if (!listing) {
			throw new BusinessError('NOT_FOUND', 'Listing not found', { id });
		}
		if (token.role !== UserRole.ADMIN && listing.host?.toString() !== token.sub) {
			throw new BusinessError('FORBIDDEN', 'Host id does not match', { id, host: listing.host });
		}
		return this.service.updateStatus(id, dto);
	}

	/**
	 * Finds listings owned by the current user.
	 * @param filter - The filter criteria for listings.
	 * @param token - The JWT token payload of the current user.
	 * @returns A promise that resolves to the filtered listings.
	 */
	@Get('my')
	@UseGuards(JwtAuthGuard)
	@ApiFilterQuery('filter', FilterMyListingDto)
	async findMyListings(@Query('filter') filter: FilterMyListingDto, @CurrentToken() token: JwtPayload) {
		return this.listingReportService.findListings({
			...filter,
			where: { ...(filter.where || {}), host: token.sub },
		});
	}

	/**
	 * Finds listings owned by a specific host.
	 * @param id - The ID of the host.
	 * @param filter - The filter criteria for listings.
	 * @returns A promise that resolves to the filtered listings.
	 */
	@Get('by-host/:id')
	@ApiFilterQuery('filter', FilterHostListingDto)
	async findListingsByHost(
		@Param('id', new ValidObjectIdPipe()) id: string,
		@Query('filter') filter: FilterHostListingDto,
	) {
		return this.listingReportService.findListings({
			...filter,
			where: { ...(filter.where || {}), host: id, published: true },
		});
	}

	/**
	 * Deletes a listing.
	 * @param id - The ID of the listing to delete.
	 * @param token - The JWT token payload of the current user.
	 * @returns A promise that resolves to an object indicating success.
	 * @throws BusinessError if the listing is not found or the user is not authorized.
	 */
	@Delete(':id')
	@UseGuards(JwtAuthGuard)
	async delete(@Param('id', new ValidObjectIdPipe()) id: string, @CurrentToken() token: JwtPayload) {
		const listing = await this.service.findOne({ _id: id, deleted: false });
		if (!listing) {
			throw new BusinessError('NOT_FOUND', 'Listing not found', { id });
		}
		if (token.role !== UserRole.ADMIN && listing.host?.toString() !== token.sub) {
			throw new BusinessError('FORBIDDEN', 'Host id does not match', { id, host: listing.host });
		}
		await this.aggregatorManagerService.preDeleteListing(listing.host as MongoId, listing);
		await this.service.updateOne({ _id: listing._id }, { $set: { deleted: true } });

		return { success: true };
	}
}
