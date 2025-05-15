import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { InjectDataSource } from '@nestjs/typeorm';
import { Listing } from '@/inventory/listing/listing.schema';
import { v4 as uuidv4 } from 'uuid';

/**
 * Service class for managing V3 inventory operations.
 * Provides functionality for creating and updating property
 * listings in the legacy V3 system. Handles data mapping
 * between V4 and V3 listing structures, including address
 * information and listing status. Maintains compatibility
 * with legacy inventory management while supporting the
 * transition to newer versions.
 */
@Injectable()
export class V3InventoryService {
	readonly logger = new AppLogger(V3InventoryService.name);
	constructor(
		@InjectDataSource('Inventory')
		public dataSource: DataSource,
	) {}

	async createV3Listing(listing: Listing, host_id: string) {
		const listingId = uuidv4();
		const status =
			listing.status?.open && listing.status?.published && listing.status?.bookable ? 'published' : 'unpublished';
		await this.dataSource
			.createQueryBuilder()
			.insert()
			.into('property_listings')
			.values([
				{
					listing_id: listingId,
					host_id,
					status,
					title: listing.content?.title || null,
					requires_municipal_registration: false,
					currency_code: listing.price?.currency || 'USD',
					booking_duration_type: listing.bookingDurationType,
					minimum_stay: listing.defaultCalendarDate?.minStay || 1,
					max_guests: listing.content?.sleepMax,
					icalendar_export_secret: 'v4-placeholder-secret',
					third_party_id: null,
					provider: 'v4',
				},
			])
			.execute();

		await this.dataSource
			.createQueryBuilder()
			.insert()
			.into('addresses')
			.values([
				{
					listing_id: listingId,
					status: 'active',
					street: listing.content?.location?.address?.streetAddress || '',
					city: listing.content?.location?.address?.city || '',
					region: listing.content?.location?.address?.province || '',
					country_code: listing.content?.location?.address?.country || '',
					postal_code: listing.content?.location?.address?.postalCode || '',
					latitude: listing.content?.location?.geoCode?.lat || 0,
					longitude: listing.content?.location?.geoCode?.lng || 0,
					olson_timezone: null,
					street2: listing.content?.location?.address?.streetAddress2 || null,
					street3: null,
					description: listing.content?.location?.address?.description || null,
				},
			])
			.execute();

		return listingId;
	}

	async updateStatus(oldListingId: string, status: 'published' | 'unpublished') {
		await this.dataSource.query(
			`UPDATE property_listings SET status = '${status}' WHERE listing_id = '${oldListingId}'`,
		);
	}
}
