import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SearchService } from './services/search.service';
import {
	BoxSearchFilterDto,
	IdsSearchFilterDto,
	OldListingIdsSearchFilterDto,
	PaginationDto,
	PointSearchFilterDto,
	PointSearchWhereDto,
} from '../dto/search.dto';
import { ApiFilterQuery } from '@/core/pipes/parse-json.pipe';
import { ListingService } from './services/listing.service';
import { ValidObjectIdPipe } from '@/core/pipes/valid-object-id.pipe';
import { BusinessError } from '@/common/business-error';
import { CreateListingDto, ListingStatusDto } from './dto/listing.dto';
import { AppLogger } from '@/app.logger';
import { UpdateListingByAdminDto } from './dto/update-listing.dto';
import { User, UserRole } from '@/user/user.schema';
import { RoleGuard } from '@/auth/guards/role.guard';
import { CurrentToken, JwtAuthGuard } from '@/nest-auth';
import { JwtPayload } from '@/auth/auth.types';
import { PartnerService } from '@/aggregator_manager/partner/partner.service';
import { getSLugFilter } from '@/core/utils';

/**
 * Controller that handles property listing operations.
 * Manages endpoints for property listing CRUD operations,
 * search functionality, and integration with partner services.
 * Provides comprehensive API endpoints for managing property
 * listings within the application.
 */
@Controller('listings')
@ApiTags('Listing')
export class ListingController {
	private readonly logger = new AppLogger(ListingController.name);
	constructor(
		private readonly searchService: SearchService,
		private readonly service: ListingService,
		private readonly partnerService: PartnerService,
	) {}

	/**
	 * Searches for listings near a geographical point.
	 * @param dto - The data transfer object containing search parameters.
	 * @param token - The JWT token payload of the current user (optional).
	 * @returns A promise that resolves to the search results.
	 */
	@Get('point-search')
	@ApiFilterQuery('filter', PointSearchFilterDto)
	@UseGuards(new JwtAuthGuard(true))
	async pointSearch(@Query('filter') dto: PointSearchFilterDto, @CurrentToken() token?: JwtPayload) {
		dto.where = dto.where || ({} as PointSearchWhereDto);
		return this.searchService.pointSearch(dto, true, false, token?.sub);
	}

	/**
	 * Searches for listings near a geographical point (admin version).
	 * @param dto - The data transfer object containing search parameters.
	 * @returns A promise that resolves to the search results.
	 */
	@Get('point-search-admin')
	@ApiFilterQuery('filter', PointSearchFilterDto)
	@UseGuards(JwtAuthGuard, RoleGuard(UserRole.ADMIN, UserRole.SALE))
	async pointSearchAdmin(@Query('filter') dto: PointSearchFilterDto) {
		dto.where = dto.where || ({} as PointSearchWhereDto);
		return this.searchService.pointSearch(dto, false, true);
	}

	/**
	 * Searches for listings within a geographical box.
	 * @param dto - The data transfer object containing search parameters.
	 * @returns A promise that resolves to the search results.
	 */
	@Get('box-search')
	@ApiFilterQuery('filter', BoxSearchFilterDto)
	async boxSearch(@Query('filter') dto: BoxSearchFilterDto) {
		return this.searchService.boxSearch(dto);
	}

	/**
	 * Searches for listings by their IDs.
	 * @param dto - The data transfer object containing IDs to search for.
	 * @returns A promise that resolves to the search results.
	 */
	@Get('/ids-search')
	@ApiFilterQuery('filter', IdsSearchFilterDto)
	async idsSearch(@Query('filter') dto: IdsSearchFilterDto) {
		return this.searchService.idsSearch(dto);
	}

	/**
	 * Searches for listings by their old listing IDs.
	 * @param dto - The data transfer object containing old listing IDs to search for.
	 * @returns A promise that resolves to the search results.
	 */
	@Get('/old-listing-ids-search')
	@ApiFilterQuery('filter', OldListingIdsSearchFilterDto)
	async oldListingIdsSearch(@Query('filter') dto: OldListingIdsSearchFilterDto) {
		return this.searchService.oldListingIdsSearch(dto);
	}

	/**
	 * Gets a listing by its ID.
	 * @param id - The ID of the listing to retrieve.
	 * @returns A promise that resolves to the listing if found.
	 * @throws BusinessError if the listing is not found.
	 */
	@Get(':id')
	async getById(@Param('id') id: string) {
		const listing = await this.service.findOne(getSLugFilter(id, 'listingId'), {
			populate: ['host', 'stayReviews'],
		});
		if (!listing) {
			throw new BusinessError('NOT_FOUND', 'Listing not found', { id });
		}
		listing.host = listing.host || ({} as User);
		(listing.host as User).partner = await this.partnerService.findOne({
			host: (listing.host as User)?._id,
		});
		const hostRating = await this.service.getHostRating((listing.host as User)?._id?.toString());

		(listing as any).hostRating = hostRating;
		(listing as any).stayReviews = (listing as any).stayReviews?.map((review) => ({
			...review,
			id: review._id.toString(),
			_id: undefined,
			listing: review.listing?.toString(),
			booking: review.booking?.toString(),
			guest: review.guest?.toString(),
			user: review.user?.toString(),
			host: review.host?.toString(),
		}));

		return listing;
	}

	/**
	 * Finds listings by host ID.
	 * @param hostId - The ID of the host to find listings for.
	 * @param pagination - The pagination parameters.
	 * @returns A promise that resolves to the host's listings.
	 */
	@Get('by-host-id/:hostId')
	@ApiFilterQuery('filter', PaginationDto)
	async findHostListings(@Param('hostId') hostId: string, @Query('filter') pagination: PaginationDto) {
		const listings = await this.service.find({ hostId }, pagination);
		return listings;
	}

	/**
	 * Updates the status of a listing.
	 * @param id - The ID of the listing to update.
	 * @param dto - The data transfer object containing status updates.
	 * @returns A promise that resolves to the updated listing status.
	 */
	@Patch(':id/status')
	async updateStatus(@Param('id', new ValidObjectIdPipe()) id: string, @Body() dto: ListingStatusDto) {
		return this.service.updateStatus(id, dto);
	}

	/**
	 * Toggles the message host setting for a listing.
	 * @param id - The ID of the listing to update.
	 * @param hostId - The ID of the host.
	 * @returns A promise that resolves to the updated listing.
	 */
	@Patch(':id/toggle-message-host/:hostId')
	async toggleMessageHost(@Param('id', new ValidObjectIdPipe()) id: string, @Param('hostId') hostId: string) {
		return this.service.toggleMessageHost(id, hostId);
	}

	/**
	 * Updates a listing.
	 * @param id - The ID of the listing to update.
	 * @param host - The ID of the host.
	 * @param dto - The data transfer object containing listing updates.
	 * @returns A promise that resolves to the result of the update operation.
	 * @throws BusinessError if the listing is not found or the host ID does not match.
	 */
	@Patch(':id/:host')
	async update(
		@Param('id', new ValidObjectIdPipe()) id: string,
		@Param('host') host: string,
		@Body() dto: UpdateListingByAdminDto,
	) {
		const listing = await this.service.findById(id);
		if (!listing) {
			throw new BusinessError('NOT_FOUND', 'Listing not found', { id });
		}
		if (listing.host.toString() !== host) {
			throw new BusinessError('FORBIDDEN', 'Host id does not match', { id, host });
		}
		return this.service.updateOne({ _id: id }, { $set: dto });
	}

	/**
	 * Creates a new listing.
	 * @param dto - The data transfer object containing listing details.
	 * @returns A promise that resolves when the listing is created.
	 */
	@Post()
	async create(@Body() dto: CreateListingDto) {
		// TODO: Add validation
		this.logger.debug(dto, 'Creating listing');
	}
}
