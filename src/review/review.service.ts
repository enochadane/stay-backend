import { Injectable } from '@nestjs/common';
import { Review, ReviewDocument } from '@/review/review.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseService } from '@/core';
import { AppLogger } from '@/app.logger';
import { CreateReviewDto } from './dto/create-review.dto';
import { BookingService } from '@/booking/booking.service';
import { UserService } from '@/user/user.service';
import { ListingService } from '@/inventory/listing/services/listing.service';
import { BusinessError } from '@/common/business-error';
import { MongoId } from '@/core/types';

/**
 * Service for managing property and booking reviews.
 * Extends BaseService to provide functionality for creating
 * and managing reviews from hosts, users, and guests.
 *
 * Key features:
 * - Review creation with validation of reviewer permissions
 * - Support for different review types (host/user/guest)
 * - Automatic listing rating calculation and updates
 * - Review summary statistics management
 * - Integration with booking and listing services
 * - Review deletion and soft-delete support
 */
@Injectable()
export class ReviewService extends BaseService<Review> {
	private readonly logger = new AppLogger(ReviewService.name);
	constructor(
		@InjectModel(Review.name)
		private readonly model: Model<ReviewDocument>,
		private readonly bookingService: BookingService,
		private readonly userService: UserService,
		private readonly listingService: ListingService,
	) {
		super(model, Review);
	}

	async createReview(dto: CreateReviewDto, userId?: MongoId) {
		const booking = await this.bookingService.findById(dto.booking);
		if (!booking) {
			throw new BusinessError('NOT_FOUND', `Booking not found with id ${dto.booking}`);
		}
		const byHost = userId && booking.host && booking.host?.toString() !== userId?.toString();
		const byUser = userId && booking.user && booking.user?.toString() !== userId?.toString();
		const byGuest = !userId && booking.guest;

		if (!byHost && !byUser && !byGuest) {
			throw new BusinessError('FORBIDDEN');
		}
		await this.create({
			by: byHost ? 'host' : byUser ? 'user' : 'guest',
			listing: booking.listing,
			rating: dto.rating,
			comment: dto.comment,
			booking: booking.id,
			guest: booking.guest,
			host: booking.host,
			user: booking.user,
			subject: dto.subject,
			created: new Date(),
		});

		await this.syncListingReviewsSummary(booking.listing as MongoId);

		return { success: true };
	}

	async syncListingReviewsSummary(listingId: MongoId) {
		const listing = await this.listingService.findById(listingId);
		if (!listing) {
			throw new BusinessError('NOT_FOUND', `Listing not found with id ${listingId}`);
		}
		const reviews = await this.find(
			{
				listing: listing.id,
				deleted: false,
			},
			{ fields: ['rating'] },
		);
		const reviewsWithRating = reviews.filter((review) => review.rating >= 1);
		const reviewsSummary = {
			numReviews: reviews.length,
			avgRating: reviewsWithRating.length
				? Math.round(
						((reviewsWithRating.reduce((acc, curr) => acc + curr.rating, 0) || 0) * 100) /
							reviewsWithRating.length,
					) / 100
				: 0,
		};
		await this.listingService.updateOne({ _id: listing.id }, { $set: { reviewsSummary } });

		return reviewsSummary;
	}
}
