import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { V3ReservationService } from '@/v3/v3-reservation.service';
import { _snakeCase } from '@/core/utils';
import { Booking, BookingStatus } from '@/booking/booking.schema';
import { ListingService } from '@/inventory/listing/services/listing.service';
import { BookingService } from '@/booking/booking.service';
import { SyncBookingDto } from '../dto/sync-booking.dto';
import _ from 'lodash';
import { UserService } from '@/user/user.service';

/**
 * Service for managing booking migration operations.
 * This class implements the logic to migrate booking data from one system to another,
 * ensuring that all necessary data is transferred accurately and efficiently.
 * It promotes data integrity and consistency during the migration process,
 * facilitating smooth transitions between systems.
 */
@Injectable()
export class BookingMigrationService {
	readonly logger = new AppLogger(BookingMigrationService.name);
	constructor(
		private readonly v3ReservationService: V3ReservationService,
		private readonly listingService: ListingService,
		private readonly bookingService: BookingService,
		private readonly userService: UserService,
	) {
		// this.migrate();
		// wait(5000).then(() => this.migrateHostIds(false));
	}

	/**
	 * @param where SyncBookingDto
	 * @param dry boolean
	 * @returns Promise<{total: number, alreadyMigrated: number, migrated: number, error: number, errors: string[], dry: boolean}>
	 */
	async migrate(where?: SyncBookingDto, dry = true) {
		this.logger.debug('Migrating custom bookings...');
		const queryRunner = this.v3ReservationService.dataSource.createQueryRunner();

		await queryRunner.connect();
		let query = `SELECT * FROM bookings`;

		const queryWhere = Object.keys(_.pick(where || {}, ['listingId', 'bookingId', 'hostId']))
			.map((key) => `${_snakeCase(key)} = '${where[key]}'`)
			.join(' AND ');

		if (queryWhere) {
			query += ` WHERE ${queryWhere}`;
		}

		this.logger.debug({ query }, 'query');

		const oldBookings = await queryRunner.query(query);

		this.logger.debug({ oldBookings: oldBookings.length }, 'oldBookings');
		const report = {
			total: oldBookings.length,
			alreadyMigrated: 0,
			migrated: 0,
			error: 0,
			errors: [],
			dry,
		};

		const listingIds = _.uniq(oldBookings.map((booking) => booking.listing_id));
		const bookingIds = oldBookings.map((booking) => booking.booking_id);
		const listings = await this.listingService.find(
			{
				oldListingId: { $in: listingIds },
			},
			{ populate: ['_id'] },
		);

		const statusHistories = await queryRunner.query(
			`SELECT * FROM bookings_ledger WHERE booking_id IN (${bookingIds.map((id) => `'${id}'`).join(', ')}) order by rec_id asc`,
		);

		for (const oldBooking of oldBookings) {
			oldBooking.status_history = statusHistories.filter((status) => status.booking_id === oldBooking.booking_id);

			const newListing = listings.find((listing) => listing.oldListingId === oldBooking.listing_id);
			if (!newListing) {
				this.logger.error({ oldBooking: oldBooking.booking_id }, 'Listing not found');
				continue;
			}
			oldBooking.new_listing_id = newListing._id;
		}

		const newBookingObjects = oldBookings.map(this.generateNewBookingObject);

		const prevMigratedBookings = await this.bookingService.find({
			displayId: { $in: bookingIds },
		});

		this.logger.debug('Starting migration...');
		for (const newBookingObject of newBookingObjects) {
			const prevMigratedBooking = prevMigratedBookings.find(
				(booking) => booking.displayId === newBookingObject.displayId,
			);
			if (prevMigratedBooking) {
				report.alreadyMigrated++;
				continue;
			}
			if (!newBookingObject.listing) {
				report.error++;
				report.errors.push(`Booking ${newBookingObject.displayId} has no listing`);
				continue;
			}
			if (!dry) {
				await this.bookingService.create(newBookingObject);
			}
			report.migrated++;
		}
		this.logger.debug(report, 'Migration finished');

		return report;
	}

	/**
	 * @param oldBooking any
	 * @returns Booking
	 */
	generateNewBookingObject(oldBooking: any) {
		const statusMap = {
			'payment-initialized': BookingStatus.INIT,
			'payment-pending': BookingStatus.PENDING_PAYMENT,
			'host-pending': BookingStatus.HOST_PENDING,
			'host-expired': BookingStatus.HOST_EXPIRED,
			declined: BookingStatus.DECLINED,
			refunded: BookingStatus.REFUNDED,
			canceled: BookingStatus.CANCELED,
			'payment-complete': BookingStatus.PAID,
		};

		return new Booking({
			listing: oldBooking.new_listing_id,
			hostId: oldBooking.host_id,
			v3AccountId: oldBooking.guest_id,
			source: 'v3',
			createdAt: oldBooking.created_at,
			updatedAt: oldBooking.updated_at,
			status: statusMap[oldBooking.status],
			checkIn: oldBooking.check_in_date.toISOString().slice(0, 10),
			checkOut: oldBooking.check_out_date.toISOString().slice(0, 10),
			displayId: oldBooking.booking_id,
			isInstantBooking: oldBooking.booking_method === 'direct',
			adults: oldBooking.number_of_guests,
			infants: oldBooking.number_of_infants,
			children: oldBooking.children,
			quoteSnapshot: { ...oldBooking.pricing_data, currencyCode: oldBooking.pricing_data?.currency_code },
			listingSnapshot: { ...oldBooking.listing_data, oldListingId: oldBooking.listing_id },
			externalReservationData: oldBooking.external_booking_data,
			statusHistory: oldBooking.status_history.map((status) => ({
				status: statusMap[status.status],
				createdAt: status.created_at,
			})),
		});
	}

	/**
	 * @param dry boolean
	 * @returns Promise<{done: number, total: number}>
	 */
	async migrateHostIds(dry = true) {
		this.logger.debug({ dry }, `Finding bookings to migrate v3 host ids.`);
		const bookings = await this.bookingService.find(
			{ hostId: { $ne: null }, host: null, hostMigrated: { $ne: true } },
			{ fields: ['_id', 'hostId'], sort: { hostId: 1 } },
		);
		const bookingChunks = _.chunk(bookings, 500);
		this.logger.debug({ dry }, `Found ${bookings.length} bookings to migrate host ids.`);
		let done = 0;
		let success = 0;
		let failed = 0;
		for (const bookingChunk of bookingChunks) {
			const hostIds = _.uniq(bookingChunk.map((booking) => booking.hostId));
			const users = await this.userService.find(
				{ oldAccountId: { $in: hostIds } },
				{ fields: ['id', 'oldAccountId'] },
			);

			const successIds = [];

			for (const user of users) {
				const bookingIds = bookingChunk
					.filter((booking) => booking.hostId === user.oldAccountId)
					.map((booking) => booking.id);
				if (!dry) {
					await this.bookingService.updateMany(
						{ _id: { $in: bookingIds } },
						{ $set: { host: user.id, hostMigrated: true } },
					);
				}
				successIds.push(...bookingIds);
				success += bookingIds.length;
			}
			const failedIds = bookingChunk.map((listing) => listing.id).filter((id) => !successIds.includes(id));
			if (!dry) {
				await this.bookingService.updateMany({ _id: { $in: failedIds } }, { $set: { hostMigrated: true } });
			}
			done += bookingChunk.length;
			failed += failedIds.length;
			this.logger.debug(`Host ids migration progress: ${success}:${done}/${bookings.length}`);
		}

		this.logger.debug({ done, success, failed, total: bookings.length, dry }, `Host ids migration completed.`);
		return { done, total: bookings.length };
	}
}
