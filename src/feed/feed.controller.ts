import { Controller, Get, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AppLogger } from '@/app.logger';
import { FeedService } from './feed.service';
import { Response } from 'express';

/**
 * Controller for managing feed-related operations within the application.
 * This class handles incoming requests related to feed data retrieval, updates,
 * and management, delegating the business logic to the appropriate services.
 * It serves as the entry point for feed functionalities, ensuring that all operations
 * are performed efficiently and securely.
 */
@Controller('feeds')
@ApiTags('Feed')
export class FeedController {
	private readonly logger = new AppLogger(FeedController.name);
	constructor(private readonly service: FeedService) {}

	/**
	 * Synchronizes the Klaviyo feed data.
	 * @returns A promise that resolves to the result of the synchronization.
	 */
	@Get('klaviyo/sync')
	async syncKlaviyoFeed() {
		return this.service.syncKlaviyoFeed();
	}

	/**
	 * Generates a Meta feed and streams it as CSV.
	 * @param res - The response object to stream the CSV to.
	 * @returns A promise that resolves when the streaming is complete.
	 */
	@Get('meta/create')
	async metaFeed(@Res() res: Response) {
		const csvStream = await this.service.createMetaFeedStream();
		res.contentType('text/csv');
		csvStream.pipe(res);
	}

	/**
	 * Synchronizes the Meta feed data.
	 * @returns A promise that resolves to the result of the synchronization.
	 */
	@Get('meta/sync')
	async syncMetaFeed() {
		return this.service.syncMetaFeed();
	}
}
