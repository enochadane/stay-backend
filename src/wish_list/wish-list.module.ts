import { Module } from '@nestjs/common';
import { WishListService } from './wish-list.service';
import { WishListController } from './wish-list.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { WishList, WishListSchema } from './wish-list.schema';
import { ListingModule } from '@/inventory/listing/listing.module';

/**
 * Module that manages wishlist functionality.
 * Provides services and controllers for handling user wishlists,
 * integrating with MongoDB for data persistence and the Listing module
 * for property-related operations. Enables users to save and manage
 * their favorite listings.
 */
@Module({
	imports: [MongooseModule.forFeature([{ name: WishList.name, schema: WishListSchema }]), ListingModule],
	controllers: [WishListController],
	providers: [WishListService],
	exports: [WishListService],
})
export class WishListModule {}
