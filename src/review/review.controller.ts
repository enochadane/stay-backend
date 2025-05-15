import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ReviewService } from '@/review/review.service';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CreateReviewDto } from './dto/create-review.dto';
import { CurrentToken, JwtAuthGuard } from '@/nest-auth';
import { ValidObjectIdPipe } from '@/core/pipes/valid-object-id.pipe';
import { JwtPayload } from '@/auth/auth.types';

/**
 * Controller for managing review-related operations within the application.
 * This class handles incoming requests related to review creation, retrieval,
 * updates, and deletions, delegating the business logic to the appropriate services.
 * It serves as the entry point for review management functionalities, ensuring
 * that all operations are performed efficiently and securely.
 */
@Controller('reviews')
@ApiTags('Review')
@ApiBearerAuth()
export class ReviewsController {
	constructor(private readonly service: ReviewService) {}

	@Post()
	@UseGuards(new JwtAuthGuard(true))
	async create(@Body() dto: CreateReviewDto, @CurrentToken() token: JwtPayload) {
		return this.service.createReview(dto, token?.sub);
	}

	@Get('/listings/:listingId')
	async findByListing(@Param('listingId', new ValidObjectIdPipe()) listingId: string) {
		return this.service.find({ listing: listingId, deleted: false });
	}
}
