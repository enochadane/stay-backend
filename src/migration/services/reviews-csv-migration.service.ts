import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { ListingService } from '@/inventory/listing/services/listing.service';
import { parseFile } from 'fast-csv';
// import { wait } from '@/core/utils';
import { ReviewService } from '@/review/review.service';
import { isValidObjectId } from 'mongoose';
import _ from 'lodash';

/**
 * Service for migrating reviews from CSV files.
 * This class implements the logic to read and process review data from CSV files,
 * ensuring that all necessary information is accurately migrated into the system.
 * It promotes data integrity and consistency during the migration process,
 * facilitating smooth operations and accurate reporting.
 */
@Injectable()
export class ReviewsCSVMigrationService {
	readonly logger = new AppLogger(ReviewsCSVMigrationService.name);
	constructor(
		private readonly reviewService: ReviewService,
		private readonly listingService: ListingService,
	) {
		// wait(3000).then(() => this.migrate());
	}

	/**
	 * @returns Promise<void>
	 */
	async migrate() {
		this.logger.debug('Start');
		const rows = [];
		await new Promise<void>((resolve, reject) =>
			parseFile('./src/migration/data/reviews.csv', { headers: true })
				.on('error', (error) => reject(error))
				.on('data', (row) => rows.push(row))
				.on('end', () => resolve()),
		);
		const reviews = [];

		// const propertyUrlIndex;

		for (const row of rows) {
			const propertyUrl: string = row['Property URL on Stay'];
			const comment: string = row['Review Text'];

			if (!propertyUrl || !comment || comment === ' - ') continue;
			const listing = propertyUrl.replace(`https://staywithstay.com/property/`, '');
			if (!listing || !isValidObjectId(listing)) {
				this.logger.warn(row, 'Invalid property url');
				continue;
			}

			reviews.push({
				listing,
				comment,
				source: row['Review Originated on:'],
				reviewerName: row['Guest Name'],
				rating: row['Review Rating'],
				subject: row['Review Title'],
				created: new Date(row['Review Date']),
			});
		}

		const listings = new Set<string>();
		for (const review of reviews) {
			const listing = await this.listingService.findById(review.listing);
			if (!listing) {
				this.logger.warn(review, `Listing not found in order to create review`);
				continue;
			}
			const alreadyExistingReview = await this.reviewService.findOne({
				listing: listing.id,
				by: 'external',
				source: review.source,
				reviewerName: review.reviewerName,
			});
			const newReview = {
				listing: listing.id,
				comment: review.comment,
				by: 'external' as const,
				source: review.source,
				reviewerName: review.reviewerName,
				subject: review.subject,
				rating: _.isNaN(parseFloat(review.rating)) ? null : parseInt(review.rating),
				created: review.created,
			};
			if (alreadyExistingReview) {
				await this.reviewService.updateOne({ _id: alreadyExistingReview.id }, { $set: newReview });
			} else {
				await this.reviewService.create(newReview);
			}
			listings.add(listing.id.toString());
		}

		for (const listing of listings) {
			await this.reviewService.syncListingReviewsSummary(listing);
		}
		this.logger.debug('Completed');
	}
}
