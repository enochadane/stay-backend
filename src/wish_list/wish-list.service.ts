import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseService } from '@/core';
import { AppLogger } from '@/app.logger';
import { WishList, WishListDocument } from './wish-list.schema';

/**
 * Service that handles wishlist management functionality.
 * Extends BaseService to provide CRUD operations for wishlists,
 * enabling users to save and manage their favorite listings.
 * Integrates with MongoDB for data persistence.
 */
@Injectable()
export class WishListService extends BaseService<WishList> {
	private readonly logger = new AppLogger(WishListService.name);
	constructor(
		@InjectModel(WishList.name)
		private readonly model: Model<WishListDocument>,
	) {
		super(model, WishList);
	}
}
