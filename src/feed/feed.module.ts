import { Module } from '@nestjs/common';
import { FeedService } from './feed.service';
import { FileModule } from '@/file/file.module';
import { ListingModule } from '@/inventory/listing/listing.module';
import { FeedController } from './feed.controller';

/**
 * Module for managing feed functionalities within the application.
 * This module encapsulates all components, services, and controllers related
 * to feed management, providing a cohesive structure for handling feed data.
 * It promotes modularity and separation of concerns, ensuring that feed-related
 * operations are efficiently managed and easily maintainable.
 */
@Module({
	imports: [ListingModule, FileModule],
	providers: [FeedService],
	exports: [FeedService],
	controllers: [FeedController],
})
export class FeedModule {}
