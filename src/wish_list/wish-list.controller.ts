import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CreateWishListDto } from './dto/create-wish-list.dto';
import { WishListService } from './wish-list.service';
import mongoose from 'mongoose';
import { CurrentToken, JwtAuthGuard } from '@/nest-auth';
import { BusinessError } from '@/common/business-error';
import { JwtPayload } from '@/auth/auth.types';
import { ApiFilterQuery } from '@/core/pipes/parse-json.pipe';
import { FilterWishListDto } from './dto/filter-wish-list.dto';
import { WishList } from './wish-list.schema';
import { ListingService } from '@/inventory/listing/services/listing.service';
import { ValidObjectIdPipe } from '@/core/pipes/valid-object-id.pipe';

/**
 * Controller for managing wish list-related operations within the application.
 * This class handles incoming requests related to wish list creation, retrieval,
 * updates, and deletions, delegating the business logic to the appropriate services.
 * It serves as the entry point for wish list management functionalities, ensuring
 * that all operations are performed efficiently and securely.
 */
@Controller('wish-lists')
@ApiTags('Wish List')
@ApiBearerAuth()
export class WishListController {
	constructor(
		private readonly service: WishListService,
		private readonly listingService: ListingService,
	) {}

	@Post()
	@UseGuards(JwtAuthGuard)
	async create(@Body() dto: CreateWishListDto, @CurrentToken() token: JwtPayload) {
		const alreadyExistingWishList = await this.service.findOne({
			user: token.sub,
			listName: dto.listName,
			listing: dto.listing,
		});

		if (alreadyExistingWishList) {
			throw new BusinessError('ALREADY_EXISTS', 'Wish list already exists.');
		}

		const listing = await this.listingService.findOne({ _id: dto.listing });

		if (!listing) {
			throw new BusinessError('NOT_FOUND', 'Listing not found. Invalid listing id.');
		}

		return this.service.create({
			user: new mongoose.Types.ObjectId(token.sub),
			listing: dto.listing,
			listName: dto.listName,
		});
	}

	@Delete(':idOrListingId')
	@UseGuards(JwtAuthGuard)
	async delete(
		@Param('idOrListingId', new ValidObjectIdPipe()) idOrListingId: string,
		@CurrentToken() token: JwtPayload,
	) {
		const wishList = await this.service.findOne({
			user: token.sub,
			$or: [
				{ _id: new mongoose.Types.ObjectId(idOrListingId) },
				{ listing: new mongoose.Types.ObjectId(idOrListingId), listName: 'Favorite' },
			],
		});

		if (!wishList) {
			throw new BusinessError('NOT_FOUND', 'Wish list not found.');
		}

		return this.service._model.deleteOne({ _id: wishList._id });
	}

	@Get('my')
	@UseGuards(JwtAuthGuard)
	@ApiFilterQuery('filter', FilterWishListDto)
	async findMy(@CurrentToken() token: JwtPayload, @Query('filter') query: FilterWishListDto) {
		const where: mongoose.FilterQuery<WishList> = { user: token.sub };
		if (query.where?.listName) {
			where.listName = query.where.listName;
		}

		const [result, count] = await Promise.all([
			this.service.find(where, {
				populate: [
					{
						path: 'listing',
					},
				],
				limit: query.limit || 10,
				skip: query.skip || 0,
				sort: {
					[query.sort?.field || 'createdAt']: query.sort?.order || -1,
				},
			}),
			this.service.count(where),
		]);

		return {
			count,
			data: result,
		};
	}
}
