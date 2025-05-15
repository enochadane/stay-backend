import { AppLogger } from '@/app.logger';
import { RedawningService } from '@/inventory/redawning/redawning.service';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import Bottleneck from 'bottleneck';
import { ListingService } from '@/inventory/listing/services/listing.service';
import { ListingStatus } from '@/inventory/listing/listing.schema';

/**
 * Script for synchronizing status records in the application.
 * This script implements the logic to update and synchronize status data,
 * ensuring that all records are accurate and up-to-date.
 * It serves as a utility for maintaining the health of the application's data,
 * facilitating smooth operations and accurate reporting.
 */

@Injectable()
export class SyncStatusService {
	readonly logger = new AppLogger(SyncStatusService.name);

	// redawningService: RedawningService;
	constructor(
		@InjectConnection() private connection: Connection,
		private readonly configService: ConfigService,
		private readonly redawningService: RedawningService,
		private readonly listingService: ListingService,
	) {
		if (configService.get('SYNC_STATUS') === 'true') {
			// this.redawningService = new RedawningService(configService, null, null, null);
			this.syncStatus();
		}
	}

	async syncStatus() {
		this.logger.log('Starting syncStatus');

		const where = { provider: 'redawning' };
		const listingCollection = this.connection.collection('listings');
		const total = await listingCollection.countDocuments(where);

		let done = 0;
		const report = {
			matching: 0,
			openButClosed: [],
			closedButOpen: [],
		};
		const limiter = new Bottleneck({
			maxConcurrent: 20,
		});

		const fetchStatus = async (listingId: string) => {
			return this.redawningService.fetchStatus(listingId);
		};

		const fetchStatusLimited = limiter.wrap(fetchStatus);

		this.logger.debug(`Syncing status for ${total} listings`);
		while (done < total) {
			const listings = await listingCollection
				.find(where)
				.limit(100)
				.skip(done)
				.project({ status: 1, _id: 1, listingId: 1 })
				.toArray();

			await Promise.all(
				listings.map(async (listing) => {
					if (!listing.listingId) {
						this.logger.warn('listingId not found');
						done++;
						return;
					}

					let status: ListingStatus;
					try {
						status = await fetchStatusLimited(listing.listingId);
					} catch (error) {
						this.logger.error(error);
						done++;
						return;
					}

					const { isSame, closeToOpen, openToClose } = this.listingService.compareStatus(
						listing.status,
						status,
					);

					if (isSame) {
						report.matching++;
					}
					if (closeToOpen) {
						report.closedButOpen.push(listing._id);
					}
					if (openToClose) {
						report.openButClosed.push(listing._id);
					}

					await this.listingService.updateStatusByListingId(listing.listingId, status, listing.status);
					done++;
				}),
			);
			this.logger.debug(
				{
					matching: report.matching,
					closedButOpen: report.closedButOpen.length,
					openButClosed: report.openButClosed.length,
				},
				`Done ${done}/${total}: ${Math.round((done * 10000) / total) / 100}%`,
			);
		}
		this.logger.log(report, 'Finished syncStatus');
	}
}
