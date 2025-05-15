import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { QueryRunner } from 'typeorm';
import { Amenity, Bathroom, Bedroom, EventAndParty, Listing } from '../../inventory/listing/listing.schema';
import { _find, getTimeZone } from '@/core/utils';
import { Cron } from '@nestjs/schedule';
import { ListingService } from '../../inventory/listing/services/listing.service';
import { V3InventoryService } from '@/v3/v3-inventory.service';
import _ from 'lodash';
import { ConfigService } from '@nestjs/config';
import { UserService } from '@/user/user.service';
import { ListingFromPriceMigrationService } from './listings-from-price.migration';
import oldAmenities from '@/constants/old.amenities.json';

// import { CalendarMigrateService } from './calendar-migration.service';

const LIMIT = 10000;

const FOREIGN_TABLES: (string | { name: string; filterByStatus: boolean })[] = [
	'addresses',
	'property_amenities',
	'property_amenity_details',
	'property_pets',
	// 'property_amenity_subdetails', // no data in v3
	'property_bathrooms',
	'property_bedrooms',
	'property_custom_amenities',
	'property_custom_amenity_details',
	'property_event_parties',
	'property_flex_check_in_check_out_days',
	'property_flex_minimum_stays',
	'property_booking_processes',
	'property_pets',
	'property_photos',
	'property_rates',
	'property_date_range_rates',
	'cancellation_policies',
	{ name: 'property_tags', filterByStatus: false },
	{ name: 'property_synced_unavailabilities', filterByStatus: false },
	{ name: 'property_unavailabilities', filterByStatus: false },
	// { name: 'property_tags', filterByStatus: false },
];

/**
 * Service for managing listings migration operations.
 * This class implements the logic to migrate listing data from one system to another,
 * ensuring that all necessary data is transferred accurately and efficiently.
 * It promotes data integrity and consistency during the migration process,
 * facilitating smooth transitions between systems.
 */
@Injectable()
export class ListingMigrationService {
	readonly logger = new AppLogger(ListingMigrationService.name);
	constructor(
		private readonly configService: ConfigService,
		private readonly v3InventoryService: V3InventoryService,
		private readonly listingService: ListingService,
		private readonly userService: UserService,
		private readonly listingFromPriceMigrationService: ListingFromPriceMigrationService,
		// private readonly calendarMigrateService: CalendarMigrateService,
	) {
		// wait(5000).then(() => this.migrate(null, false));
		// wait(5000).then(() => this.migrateHostIds(null, false));
	}

	/**
	 * @param oldListingId string
	 * @param dry boolean
	 * @returns Promise<{updated: number, migrated: number, dry: boolean}>
	 */
	@Cron(process.env.STAYAPP_IMPORT_CHANGE_SCHEDULE)
	async migrate(oldListingId?: string, dry = true) {
		this.logger.debug('Migrating custom listings...');
		const queryRunner = this.v3InventoryService.dataSource.createQueryRunner();

		await queryRunner.connect();
		const listings = await queryRunner.query(
			`SELECT * FROM property_listings WHERE ${oldListingId ? `listing_id = '${oldListingId}' AND` : ``} (provider IS NULL or provider = 'v4') AND (status = 'published' or status = 'unpublished' or status = 'draft') LIMIT ${LIMIT}`,
		);
		this.logger.debug({ listings: listings.length }, 'listings');
		const report = {
			updated: 0,
			migrated: 0,
			dry,
		};

		if (!listings.length) {
			this.logger.warn('No listings found');
			return report;
		}

		const listingIds = listings.map((listing) => listing.listing_id);
		this.logger.debug('Fetching listings details...');
		const details = await this.getListingsDetails(listingIds, queryRunner);
		this.logger.debug('Details fetched');
		const mergedData = this.mergeData(listings, details);

		const newListingObjects = mergedData.map((listing) => this.generateNewListingObject(listing));

		await this.runMigration(newListingObjects, report, dry);

		await queryRunner.release();
		return report;
	}

	/**
	 * @param newListingObjects any[]
	 * @param report {updated: number, migrated: number}
	 * @param dry boolean
	 * @returns Promise<void>
	 */
	private async runMigration(newListingObjects: any, report: { updated: number; migrated: number }, dry = true) {
		this.logger.debug({ newListingObjects: newListingObjects.length, dry }, 'Starting migration...');
		const listingIds = newListingObjects.map((listing) => listing.oldListingId);
		const existingListings = await this.listingService.find({ oldListingId: listingIds });
		for (const newListingObject of newListingObjects) {
			const prevMigratedListing = existingListings.find(
				(listing) => listing.oldListingId === newListingObject.oldListingId,
			);
			if (prevMigratedListing) {
				if (prevMigratedListing.provider !== 'stayapp') {
					this.logger.debug(
						{ prevMigratedListing },
						`Listing provider is not stayapp. Listing is not migrated. provider: ${prevMigratedListing.provider}`,
					);
					continue;
				}
				const { isSame } = this.listingService.compareStatus(
					prevMigratedListing.status,
					newListingObject.status,
				);
				if (isSame) {
					newListingObject.statusHistory = prevMigratedListing.statusHistory;
				} else {
					newListingObject.statusHistory = [
						...prevMigratedListing.statusHistory,
						...newListingObject.statusHistory,
					];
				}

				let updates = _.omit(newListingObject, ['content', 'provider']);

				if (!dry) {
					const alreadyMigrated = prevMigratedListing.migration || {};
					for (const key in alreadyMigrated) {
						if (alreadyMigrated[key]) {
							updates = _.omit(updates, [key]);
						}
					}

					await this.listingService.updateOne(
						{ _id: prevMigratedListing.id },
						{
							$set: updates,
						},
					);
					const contentUpdates = _.omit(newListingObject.content, [
						'bedrooms',
						'bedsKing',
						'bedsQueen',
						'bedsDouble',
						'sleepingArrangements',
						'bedsAirMattress',
						'bedsBunk',
						'bedsSofa',
						'bedsTwin',
					]);

					if (!_.isEmpty(contentUpdates)) {
						await this.listingService.updateOne({ _id: prevMigratedListing.id }, [
							{
								$addFields: { content: contentUpdates },
							},
						]);
					}

					await this.listingFromPriceMigrationService.migrate([prevMigratedListing.id], false, false);
				}
				report.updated++;
				continue;
			}
			if (!dry) {
				const { _id, id } = await this.listingService.create(newListingObject);

				await this.migrateHostIds(newListingObject.hostId, false);
				await this.listingFromPriceMigrationService.migrate([_id || id], false, false);
			}

			report.migrated++;
		}

		this.logger.debug({ report, dry }, 'Migration finished');
	}

	/**
	 * @param listingIds string[]
	 * @param queryRunner QueryRunner
	 * @returns Promise<Record<string, any[]>>
	 */
	async getListingsDetails(listingIds: string[], queryRunner: QueryRunner) {
		const detail = {};
		await Promise.all(
			FOREIGN_TABLES.map(async (table) => {
				const tableName = typeof table === 'string' ? table : table.name;
				const filterByStatus = typeof table === 'string' ? true : table.filterByStatus;
				const query = `SELECT * FROM ${tableName} WHERE listing_id IN (${listingIds.map((id) => `'${id}'`).join(', ')})${filterByStatus ? " AND status = 'active'" : ''}`;
				const data = await queryRunner.query(query);
				detail[tableName] = data;
				this.logger.debug({ [tableName]: data.length }, 'Details fetched');
			}),
		);

		return detail;
	}

	/**
	 * @param listings any[]
	 * @param details Record<string, any[]>
	 * @returns any[]
	 */
	mergeData(listings, details) {
		for (const listing of listings) {
			for (const table of FOREIGN_TABLES) {
				const tableName = typeof table === 'string' ? table : table.name;
				const data = details[tableName].filter((detail) => detail.listing_id === listing.listing_id);
				listing[tableName] = data;
			}
			this.generateNewAmenityObject(listing);
		}

		return listings;
	}

	/**
	 * @param listing any
	 * @returns void
	 */
	generateNewAmenityObject(listing: any) {
		listing.amenities = _.uniqBy(
			listing.property_amenities.map((amenity) => ({
				oldRecId: amenity.rec_id,
				amenitySubCategoryKey: amenity.subcategory_locale_key,
				details: _.uniqBy(
					listing.property_amenity_details
						.filter((detail) => detail.parent_subcategory_locale_key === amenity.subcategory_locale_key)
						.map((detail) => ({
							oldRecId: detail.rec_id,
							inputType: detail.input_type,
							inputValue: detail.input_value,
							isSecret: detail.is_secret,
							amenityDetailKey: detail.amenity_detail_locale_key,
						})),
					'oldRecId',
				),
			})),
			'oldRecId',
		);
		listing.customAmenities = _.uniqBy(
			listing.property_custom_amenities.map((customAmenity) => ({
				oldRecId: customAmenity.rec_id,
				key: customAmenity.locale_key,
				name: customAmenity.name,
				details: _.uniqBy(
					listing.property_custom_amenity_details
						.filter((detail) => detail.parent_custom_amenity_locale_key === customAmenity.locale_key)
						.map((detail) => ({
							oldRecId: detail.rec_id,
							inputType: detail.input_type,
							inputValue: detail.input_value,
							isSecret: detail.is_secret,
							amenityDetailKey: detail.amenity_detail_locale_key,
						})),
					'oldRecId',
				),
			})),
			'oldRecId',
		);

		const amenitiesV4: Amenity[] = [
			...listing.amenities.map((amenity) => {
				const oldAmenity = oldAmenities.find(
					(a) => a.parent_subcategory_locale_key === amenity.amenitySubCategoryKey,
				);
				const [type, slug] = oldAmenity?.slug?.split('/') || [];
				if (!slug && !(amenity?.name || oldAmenity?.subcategory_name_en)) {
					console.warn({ amenity });
				}
				return {
					type: type || 'other',
					slug,
					name: slug ? undefined : amenity?.name || oldAmenity?.subcategory_name_en,
					description: amenity.details?.map((detail) => detail.inputValue).join('. ') || undefined,
					source: 'v3',
					sourceId: amenity?.oldRecId,
				};
			}),
			...listing.customAmenities.map((customAmenity) => {
				const oldAmenity = oldAmenities.find((a) => a.parent_subcategory_locale_key === customAmenity.key);
				const [type, slug] = oldAmenity?.slug?.split('/') || [];
				if (!slug && !customAmenity.name) {
					console.warn({ customAmenity });
				}
				return {
					type: type || 'other',
					slug,
					name: slug ? undefined : customAmenity.name,
					description: customAmenity.details?.map((detail) => detail.inputValue).join('. ') || undefined,
					source: 'v3',
					sourceId: customAmenity.oldRecId,
				};
			}),
		];
		listing.amenitiesV4 = amenitiesV4;
	}

	/**
	 * @param listing any
	 * @returns Listing
	 */
	generateNewListingObject(listing: any): Listing {
		const photos = [];
		let ordinal = 1;
		let found = false;
		do {
			found = false;
			for (const size of ['original', '2xl', 'xl', 'lg', 'md', 'sm', 'thumbnail']) {
				const photo = listing.property_photos.find((p) => parseInt(p.ordinal) === ordinal && p.size === size);
				if (photo) {
					photos.push({
						oldPhotoId: photo.photo_id,
						oldRecId: photo.rec_id,
						dataType: null,
						height: null,
						order: parseInt(photo.ordinal),
						status: null,
						statusTokenId: null,
						tags: null,
						timestamp: null,
						title: photo.title_en,
						url: `${this.configService.get('ASSETS_URL')}/${photo.filename}`,
						width: null,
						size: photo.size,
					});
					ordinal++;
					found = true;
					break;
				}
			}
		} while (found);

		const latitude = parseFloat(listing.addresses[0]?.latitude);
		const longitude = parseFloat(listing.addresses[0]?.longitude);

		const checkInTime = listing.check_in_time.split(':').map((time) => parseInt(time));
		const checkOutTime = listing.check_out_time.split(':').map((time) => parseInt(time));
		const checkInStart = checkInTime[0] * 3600 + checkInTime[1] * 60 + checkInTime[2];
		const checkOut = checkOutTime[0] * 3600 + checkOutTime[1] * 60 + checkOutTime[2];

		const { timezone, timezoneOffset } = getTimeZone({ latitude, longitude }, listing.addresses[0]?.postal_code);

		const bookingProcesses = listing.property_booking_processes;

		const instantBookingTier = _find(bookingProcesses, { type: 'direct', verification_tier: 'tier-1' })
			? 1
			: _find(bookingProcesses, { type: 'direct', verification_tier: 'tier-2' })
				? 2
				: null;
		const requestBookingTier = _find(bookingProcesses, { type: 'by-request', verification_tier: 'tier-1' })
			? 1
			: _find(bookingProcesses, { type: 'by-request', verification_tier: 'tier-2' })
				? 2
				: null;

		const availability = [
			...listing.property_unavailabilities.map((unavailability) => ({
				period: {
					created: unavailability.created_at,
					updated: unavailability.updated_at,
					notes: [],
					periodStart: unavailability.delta_start.toISOString().split('T')[0],
					periodEnd: unavailability.delta_end.toISOString().split('T')[0],
					type: 'NotAvailable',
					source: unavailability.source,
					oldRecId: unavailability.rec_id,
				},
			})),
			...listing.property_synced_unavailabilities.map((synced_unavailability) => ({
				period: {
					created: synced_unavailability.created_at,
					updated: synced_unavailability.updated_at,
					notes: [],
					periodStart: synced_unavailability.delta_start.toISOString().split('T')[0],
					periodEnd: synced_unavailability.delta_end.toISOString().split('T')[0],
					type: 'NotAvailable',
					source: 'ical',
					oldRecId: synced_unavailability.rec_id,
				},
			})),
		];

		const newListing: Listing = new Listing({
			timezone,
			timezoneOffset,
			cicoTimes: {
				checkInStart,
				checkOut,
			},
			migration: {
				amenitiesV4: true,
				bedrooms: true,
				bathrooms: true,
				cancellationPolicy: true,
				useStayCancellationPolicy: true,
				additionalRules: true,
				eventsAndParties: true,
			},
			bedrooms: listing.property_bedrooms.map(
				(bedroom) =>
					new Bedroom({
						type: bedroom.bed_type_key,
						name: bedroom.display_name,
						count: parseInt(bedroom.bed_type_quantity),
						oldRecId: bedroom.rec_id,
					}),
			),
			bathrooms: listing.property_bathrooms.map(
				(bathroom) =>
					new Bathroom({
						type: bathroom.bathroom_type_key,
						name: bathroom.display_name,
						count: parseInt(bathroom.bathroom_type_quantity),
						oldRecId: bathroom.rec_id,
					}),
			),
			cancellationPolicy: listing.cancellation_policies[0]?.custom_policy,
			useStayCancellationPolicy: Boolean(listing.use_stay_cancellation_policy),
			additionalRules: listing.additional_rules,
			eventsAndParties: listing.property_event_parties.map(
				(eventParty) =>
					new EventAndParty({
						type: eventParty.event_party_locale_key,
						attendees: parseInt(eventParty.attendees),
						oldRecId: eventParty.rec_id,
					}),
			),
			roomType: listing.room_type,
			content: {
				title: listing.title,
				description: listing.description,
				propertyType: listing.property_type,
				sleepMax: parseInt(listing.max_guests),
				bedrooms: listing.property_bedrooms.length,
				bedsKing: listing.property_bedrooms
					.filter((bedroom) => bedroom.bed_type_key === 'king-bed')
					.reduce((prev, curr) => prev + parseInt(curr.bed_type_quantity), 0),
				bedsQueen: listing.property_bedrooms
					.filter((bedroom) => bedroom.bed_type_key === 'queen-bed')
					.reduce((prev, curr) => prev + parseInt(curr.bed_type_quantity), 0),
				bedsDouble: listing.property_bedrooms
					.filter((bedroom) => bedroom.bed_type_key === 'double-bed')
					.reduce((prev, curr) => prev + parseInt(curr.bed_type_quantity), 0),

				sleepingArrangements: listing.property_bedrooms.map((bedroom) => ({
					type: bedroom.bed_type_key,
					count: parseInt(bedroom.bed_type_quantity),
				})),
				bedsAirMattress: 0,
				bedsBunk: 0,
				bedsSofa: 0,
				bedsTwin: 0,
				bathrooms: listing.property_bathrooms.reduce(
					(prev, curr) => prev + parseInt(curr.bathroom_type_quantity),
					0,
				),
				location: {
					address: {
						city: listing.addresses[0]?.city,
						country: listing.addresses[0]?.country_code,
						postalCode: listing.addresses[0]?.postal_code,
						streetAddress: listing.addresses[0]?.street,
						streetAddress2: listing.addresses[0]?.street2,
						province: listing.addresses[0]?.region,
						description: listing.addresses[0]?.description,
					},
					geoCode: {
						lat: latitude,
						lng: longitude,
					},
				},
				childrenOk: listing.is_suitable_for_children,
				photos,
				amenities: [],
				handicapAccessible: false,
				kitchen: '',
				licenseCategories: undefined,
				licenses: [],
				petsAllowed: !!listing.property_pets?.length,
				pool: false,
				roomConfigurations: [],
				smokingAllowed: false,
				specialTerms: '',
				squareFeet: 0,
				timezone: null,
				view: '',
			},
			pets:
				listing.property_pets?.map((pet) => ({
					type: pet.type,
					size: pet.size,
					quantity: parseInt(pet.quantity),
					oldRecId: pet.rec_id,
				})) || [],
			price: {
				baseMinstay: listing.minimum_stay,
				bookingLeadHours: parseInt(listing.arrival_notice_days) * 24,
				currency: listing.currency_code,
				baseWeekdayPrice: parseFloat(
					listing.property_rates.find((rate) => rate.rate_key === 'nightly-rate')?.rate_value || 0,
				),
				cleaningFee: parseFloat(
					listing.property_rates.find((rate) => rate.rate_key === 'cleaning-fee')?.rate_value || 0,
				),
				baseWeekendPrice: parseFloat(
					listing.property_rates.find((rate) => rate.rate_key === 'weekend-rate')?.rate_value || 0,
				),
				baseMonthlyPrice: 0,
				baseWeeklyPrice: 0,
				blockCalendar: 0,
				depositPercent: 0,
				nightlyTax: 0,
				other: 0,
				serviceFeePercent: 0,
				taxPercent: 0,
			},
			location:
				listing.addresses[0]?.longitude && listing.addresses[0]?.latitude
					? [parseFloat(listing.addresses[0]?.longitude), parseFloat(listing.addresses[0]?.latitude)]
					: null,
			hostId: listing.host_id,
			oldListingId: listing.listing_id,
			provider: 'stayapp',
			providerType: 'platform',
			status: {
				open: listing.status === 'published' || listing.status === 'draft',
				published: listing.status === 'published',
				bookable: listing.status === 'published' || listing.status === 'unpublished',
			},
			tags: listing.property_tags.map((tag) => tag.tag),
			bookingDurationType: listing.booking_duration_type,
			futureBookingMonths: parseInt(listing.future_booking_months),
			cico: listing.property_flex_check_in_check_out_days.map((flex_check_in_check_out_days) => ({
				checkInAllowed: {
					monday: flex_check_in_check_out_days.mon_check_in,
					tuesday: flex_check_in_check_out_days.tues_check_in,
					wednesday: flex_check_in_check_out_days.wed_check_in,
					thursday: flex_check_in_check_out_days.thurs_check_in,
					friday: flex_check_in_check_out_days.fri_check_in,
					saturday: flex_check_in_check_out_days.sat_check_in,
					sunday: flex_check_in_check_out_days.sun_check_in,
				},
				checkOutAllowed: {
					monday: flex_check_in_check_out_days.mon_check_out,
					tuesday: flex_check_in_check_out_days.tues_check_out,
					wednesday: flex_check_in_check_out_days.wed_check_out,
					thursday: flex_check_in_check_out_days.thurs_check_out,
					friday: flex_check_in_check_out_days.fri_check_out,
					saturday: flex_check_in_check_out_days.sat_check_out,
					sunday: flex_check_in_check_out_days.sun_check_out,
				},
				startDate: flex_check_in_check_out_days.start_date.toISOString().split('T')[0],
				endDate: flex_check_in_check_out_days.end_date.toISOString().split('T')[0],
			})),
			availability,
			flexMinStays: listing.property_flex_minimum_stays.map((flex_minimum_stay) => ({
				startDate: flex_minimum_stay.start_date.toISOString().split('T')[0],
				endDate: flex_minimum_stay.end_date.toISOString().split('T')[0],
				status: 'active',
				createdAt: flex_minimum_stay.created_at,
				updatedAt: flex_minimum_stay.updated_at,
				oldRecId: flex_minimum_stay.rec_id,
				minStay: parseInt(flex_minimum_stay.min_days),
			})),
			flexRates: listing.property_date_range_rates.map((date_range_rate) => ({
				startDate: date_range_rate.start_date.toISOString().split('T')[0],
				endDate: date_range_rate.end_date.toISOString().split('T')[0],
				status: 'active',
				createdAt: date_range_rate.created_at,
				updatedAt: date_range_rate.updated_at,
				oldRecId: date_range_rate.rec_id,
				type: date_range_rate.rate_key === 'nightly-rate' ? 'nightly' : 'weekly',
				value: parseFloat(date_range_rate.value),
			})),
			// calendar,
			pricePeriods: listing.property_date_range_rates.map((date_range_rate) => ({
				periodStart: date_range_rate.start_date.toISOString().split('T')[0],
				periodEnd: date_range_rate.end_date.toISOString().split('T')[0],
				weekdayPrice: date_range_rate.rate_key === 'nightly-rate' ? parseFloat(date_range_rate.value) : null,
				weeklyPrice: date_range_rate.rate_key === 'nightly-rate' ? null : parseFloat(date_range_rate.value),
			})),
			customRates: listing.property_rates
				.filter((rate) =>
					[
						'host-defined-rate',
						'mat-rate',
						'monthly-discount',
						'weekly-discount',
						'security-deposit',
						'extra-guest-fee',
						'cleaning-fee',
					].includes(rate.rate_key),
				)
				.map((rate) => ({
					name: rate.name_en,
					value: parseFloat(rate.rate_value),
					type: {
						'host-defined-rate': 'host_defined',
						'extra-guest-fee': 'extra_guest_fee',
						'cleaning-fee': 'cleaning_fee',
						'mat-rate': 'mat',
						'monthly-discount': 'monthly_discount',
						'weekly-discount': 'weekly_discount',
						'security-deposit': 'security_deposit',
					}[rate.rate_key],
					isPercentage: rate.rate_type === 'percentage',
					status: 'active',
					createdAt: rate.created_at,
					updatedAt: rate.updated_at,
					oldRecId: rate.rec_id,
				})),
			instantBookingTier,
			requestBookingTier,
			statusHistory: [
				{
					open: listing.status === 'published' || listing.status === 'draft',
					published: listing.status === 'published',
					bookable: listing.status === 'published' || listing.status === 'unpublished',
					createdAt: new Date(),
				},
			],
			amenities: listing.amenities || [],
			customAmenities: listing.customAmenities || [],
			amenitiesV4: listing.amenitiesV4,
		});

		return newListing;
	}

	/**
	 * @param oldAccountId string
	 * @param dry boolean
	 * @returns Promise<{done: number, total: number}>
	 */
	async migrateHostIds(oldAccountId: string, dry = true) {
		this.logger.debug({ dry }, `Finding listings to migrate v3 host ids.`);
		const listings = await this.listingService.find(
			{
				hostId: { $ne: null },
				host: null,
				hostMigrated: { $ne: true },
				...(oldAccountId ? { hostId: oldAccountId } : {}),
			},
			{ fields: ['_id', 'hostId'], sort: { hostId: 1 } },
		);
		const listingChunks = _.chunk(listings, 500);
		this.logger.debug({ dry }, `Found ${listings.length} listings to migrate host ids.`);
		let done = 0;
		let success = 0;
		let failed = 0;
		for (const listingChunk of listingChunks) {
			const hostIds = _.uniq(listingChunk.map((listing) => listing.hostId));
			const users = await this.userService.find(
				{ oldAccountId: { $in: hostIds } },
				{ fields: ['id', 'oldAccountId'] },
			);

			const successIds = [];

			for (const user of users) {
				const listings = listingChunk.filter((listing) => listing.hostId === user.oldAccountId);
				const listingIds = listings.map((listing) => listing.id);
				if (!dry)
					await this.listingService.updateMany(
						{ _id: { $in: listingIds } },
						{ $set: { host: user.id, 'migration.host': true } },
					);
				successIds.push(...listingIds);
				success += listings.length;
			}
			const failedIds = listingChunk.map((listing) => listing.id).filter((id) => !successIds.includes(id));
			if (!dry)
				await this.listingService.updateMany({ _id: { $in: failedIds } }, { $set: { 'migration.host': true } });
			done += listingChunk.length;
			failed += failedIds.length;
			this.logger.debug(`Host ids migration progress: ${success}:${done}/${listings.length}`);
		}

		this.logger.debug({ done, success, failed, total: listings.length, dry }, `Host ids migration completed.`);
		return { done, total: listings.length };
	}
}
