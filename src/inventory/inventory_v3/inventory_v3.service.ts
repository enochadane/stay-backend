import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { Listing } from '../listing/listing.schema';
import { _map } from '@/core/utils';
import { V3InventoryService } from '@/v3/v3-inventory.service';

/**
 * Service for managing inventory operations in the V3 context.
 * This class implements the logic to handle inventory-related functionalities,
 * including data retrieval, updates, and synchronization with external systems.
 * It promotes data integrity and consistency across the application by ensuring
 * that inventory operations are performed efficiently and accurately.
 */
@Injectable()
export class InventoryV3Service {
	readonly logger = new AppLogger(InventoryV3Service.name);
	constructor(private readonly v3InventoryService: V3InventoryService) {}

	/**
	 * Gets property listings from the PostgreSQL database by their third-party IDs.
	 * @param thirdPartyIds - The third-party IDs to search for.
	 * @returns A promise that resolves to an array of property listings.
	 */
	async getPGListingsByThirdPartyIds(thirdPartyIds: string[]) {
		if (!thirdPartyIds?.length) return [];
		try {
			const query = `SELECT * FROM property_listings WHERE third_party_id IN (${thirdPartyIds.map((tpi) => `'${tpi}'`).join(',')})`;
			this.logger.debug(query);
			const response = await this.v3InventoryService.dataSource.query(query);
			return response;
		} catch (error) {
			this.logger.warn(error);
			return [];
		}
	}

	/**
	 * Synchronizes property listings with the PostgreSQL database.
	 * @param listings - The listings to synchronize.
	 * @returns A promise that resolves when the synchronization is complete.
	 */
	async syncPGListings(listings: Listing[]) {
		const pageSize = 35;
		const oldPGListings = [];
		const listingIds = listings.map((listing) => listing.listingId);
		for (let i = 0; i < listingIds.length; i += pageSize) {
			const oldPGListingsPage = await this.getPGListingsByThirdPartyIds(
				_map(listings.slice(i, i + pageSize), 'listingId'),
			);
			oldPGListings.push(...oldPGListingsPage);
		}

		for (const listing of listings) {
			const oldPGListing = oldPGListings.find(
				(oldPGListing) => oldPGListing.third_party_id === listing.listingId,
			);
			if (oldPGListing) {
				listing.oldListingId = oldPGListing.id;
			}
		}
	}
}
