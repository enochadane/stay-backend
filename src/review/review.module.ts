import { forwardRef, Module } from '@nestjs/common';
import { ReviewService } from '@/review/review.service';
import { ReviewsController } from '@/review/review.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { Review, ReviewSchema } from '@/review/review.schema';
import { BookingModule } from '@/booking/booking.module';
import { ListingModule } from '@/inventory/listing/listing.module';
import { UserModule } from '@/user/user.module';

/**
 * Module for managing review functionalities within the application.
 * This module encapsulates all components, services, and controllers related to
 * review management, providing a cohesive structure for handling review data.
 * It promotes modularity and separation of concerns, ensuring that review-related
 * operations are efficiently managed and easily maintainable.
 */
@Module({
	imports: [
		MongooseModule.forFeature([{ name: Review.name, schema: ReviewSchema }]),
		forwardRef(() => BookingModule),
		forwardRef(() => ListingModule),
		forwardRef(() => UserModule),
	],
	controllers: [ReviewsController],
	providers: [ReviewService],
	exports: [ReviewService],
})
export class ReviewModule {}
