import { AppLogger } from '@/app.logger';
import { Listing } from '@/inventory/listing/listing.schema';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';

@Injectable()
export class FixStatusHistoriesService {
	readonly logger = new AppLogger(FixStatusHistoriesService.name);

	constructor(
		@InjectConnection() private connection: Connection,
		private readonly configService: ConfigService,
	) {
		if (configService.get('FIX_STATUS_HISTORIES') === 'true') {
			this.fixStatusHistories();
		}
	}

	async fixStatusHistories() {
		this.logger.log('Starting fixStatusHistories');
		const maxCount = 18;
		// filter all listings with more than maxCount statusHistories
		const where = { [`statusHistory.${maxCount + 1}`]: { $exists: true } };
		const listingCollection = this.connection.collection('listings');
		const total = await listingCollection.countDocuments(where);
		const listingCursor = listingCollection.find(where);

		let done = 0;
		while (await listingCursor.hasNext()) {
			const listing: Listing = (await listingCursor.next()) as Listing;

			const statusHistory = listing.statusHistory;

			const compressedStatusHistory = [];

			for (
				let i = 0;
				i < statusHistory.length && compressedStatusHistory.length < maxCount - 1;
				i += statusHistory.length / maxCount
			) {
				compressedStatusHistory.push(statusHistory[Math.floor(i)]);
			}

			compressedStatusHistory.push(statusHistory[statusHistory.length - 1]);

			await listingCollection.updateOne(
				{ _id: listing._id },
				{ $set: { statusHistory: compressedStatusHistory } },
			);

			// if (done % 100 === 0) {
			this.logger.debug(`Done ${done}/${total}: ${Math.round((done * 10000) / total) / 100}`);
			// }
			done++;
		}
		this.logger.log('Finished fixStatusHistories');
	}
}

/**
 * Script for fixing status histories in the application.
 * This script implements the logic to update and correct status history records,
 * ensuring data integrity and consistency across the application.
 * It serves as a utility for maintaining the health of the application's data,
 * facilitating smooth operations and accurate reporting.
 */
