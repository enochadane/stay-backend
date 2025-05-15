import { AppLogger } from '@/app.logger';
import { Inject, Injectable, forwardRef } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { FilterQuery, Model } from 'mongoose';
import { BaseService } from '@/core';
import { Booking, BookingDocument, BookingStatus } from '@/booking/booking.schema';
import { BusinessError } from '@/common/business-error';
import { V3AccountService } from '@/v3/v3-account.service';
import { ListingService } from '@/inventory/listing/services/listing.service';
import { MongoId } from '@/core/types';
import { Listing, ListingBookingType } from '@/inventory/listing/listing.schema';
import { CreateBookingDto, HostBookingStatus, UpdateHostBookingStatusDto } from '@/booking/dto/booking.dto';
import { QuoteService } from '@/quote/quote.service';
import { RedawningService } from '@/inventory/redawning/redawning.service';
import { Cron } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { BookingCommunicationService } from '@/booking/communication/booking-communication.service';
import { getSLugFilter } from '@/core/utils';
import { BookingRefundService } from '@/booking/refund/booking-refund.service';
import { BookingRefund } from '@/booking/refund/booking-refund.schema';
import { GuestService } from '@/guest/guest.service';
import { Guest } from '@/guest/guest.schema';
import { UserService } from '@/user/user.service';
import { User } from '@/user/user.schema';
import { Quote } from '@/quote/quote.schema';
import { BookingPaymentService } from '@/payment/service/booking-payment.service';
import { PaymentService } from '@/payment/service/payment.service';
import { AggregatorManagerService } from '@/aggregator_manager/aggregator-manager.service';

/**
 * Service responsible for managing booking operations.
 * Handles the creation, retrieval, updating, and deletion of bookings.
 * Integrates with other services to manage booking-related business logic,
 * including payment processing and user notifications.
 */
@Injectable()
export class BookingService extends BaseService<Booking> {
	readonly logger = new AppLogger(BookingService.name);

	shouldSendBookingEmailToFinance: boolean;

	constructor(
		@InjectModel(Booking.name)
		model: Model<BookingDocument>,
		private readonly configService: ConfigService,
		private readonly quoteService: QuoteService,
		@Inject(forwardRef(() => ListingService))
		private readonly listingService: ListingService,
		private readonly v3AccountService: V3AccountService,
		@Inject(forwardRef(() => BookingPaymentService))
		private readonly bookingPaymentService: BookingPaymentService,
		private readonly paymentService: PaymentService,
		private readonly redawningService: RedawningService,
		private readonly bookingCommunicationService: BookingCommunicationService,
		private readonly bookingRefundService: BookingRefundService,
		private readonly guestService: GuestService,
		private readonly userService: UserService,
		private readonly aggregatorManagerService: AggregatorManagerService,
	) {
		super(model, Booking);
		this.shouldSendBookingEmailToFinance = this.configService.get('SHOULD_SEND_BOOKING_EMAIL_TO_FINANCE');

		// wait(3000).then(() => {
		// 	this.migrateGuestBookings();
		// });
	}

	/**
	 * Finds a booking by its ID.
	 * @param id - The booking ID.
	 * @param advanceFilter - Optional filters for customizing the query.
	 * @returns A promise that resolves to the booking if found.
	 */
	async findById(
		id: MongoId,
		advanceFilter?: { skip?: number; limit?: number; sort?: any; fields?: any[]; populate?: any[] },
	): Promise<Booking> {
		return super.findOne(getSLugFilter(id, 'displayId'), advanceFilter);
	}

	/**
	 * Creates a new booking based on the provided data.
	 * @param dto - The data transfer object containing booking details.
	 * @returns A promise that resolves to the created booking.
	 * @throws BusinessError if required fields are missing or if listing is not bookable.
	 */
	async createBooking(dto: CreateBookingDto) {
		if (!dto.v3AccountId && !dto.guest && !dto.user) {
			throw new BusinessError('REQUIRED_FIELD', 'v3AccountId, guest or user is required');
		}

		const quote = await this.quoteService.findById(dto.quoteId);

		const listing = await this.listingService.findById(quote.listing as MongoId);

		if (!listing) {
			throw new BusinessError('NOT_FOUND', 'Listing not found.', { listingId: quote.listing });
		}

		if (!listing.status?.open || !listing.status?.bookable || !listing.status?.published) {
			throw new BusinessError('NOT_FOUND', 'Listing not bookable.', { listingId: quote.listing });
		}

		// let v3Account: any, guest: Guest, user: User;
		const isInstantBooking =
			listing.provider === 'redawning' ||
			listing.provider === 'hostaway' ||
			listing.bookingType === ListingBookingType.Direct;
		// if (dto.user) {
		// 	user = await this.userService.findById(dto.user);

		// 	if (!user) {
		// 		throw new BusinessError('NOT_FOUND', 'user not found', { user: dto.user });
		// 	}
		// 	// isInstantBooking = this.canInstantBooking(listing, user.tier);
		// } else if (dto.v3AccountId) {
		// 	v3Account = await this.v3AccountService.findAccountByAccountId(dto.v3AccountId);

		// 	if (!v3Account) {
		// 		throw new BusinessError('NOT_FOUND', 'v3Account not found', { v3AccountId: dto.v3AccountId });
		// 	}
		// 	const accountTier = await this.v3AccountService.findTierByAccountId(dto.v3AccountId);

		// 	isInstantBooking = this.canInstantBooking(listing, accountTier);
		// } else {
		// 	guest = await this.guestService.findById(dto.guest);

		// 	if (!guest) {
		// 		throw new BusinessError('NOT_FOUND', 'guest not found', { guest: dto.guest });
		// 	}
		// 	isInstantBooking = this.canInstantBooking(listing, 0);
		// }

		const booking = await this.create({
			listing: quote.listing,
			quote: quote.id,
			status: BookingStatus.INIT,
			v3AccountId: dto.v3AccountId,
			user: dto.user ? new mongoose.Types.ObjectId(dto.user) : null,
			guest: dto.guest ? new mongoose.Types.ObjectId(dto.guest) : null,
			adults: quote.adults,
			children: quote.children,
			infants: quote.infants,
			checkIn: quote.checkIn,
			checkOut: quote.checkOut,
			hostId: listing.hostId,
			host: listing.host,
			quoteSnapshot: quote,
			isInstantBooking,
			listingSnapshot: listing,
			statusHistory: [
				{
					status: BookingStatus.INIT,
					createdAt: new Date(),
				},
			],
			displayId: Math.random().toString(36).slice(2, 9).toUpperCase(),
			klarna: dto.klarna,
		});

		const paymentIntent = await this.bookingPaymentService.createBookingPaymentIntent({
			amount: quote.total,
			autoCapture: isInstantBooking,
			bookingId: booking.id,
			currency: quote.currencyCode,
			v3AccountId: dto.v3AccountId,
			user: dto.user,
			guest: dto.guest,
			klarna: dto.klarna,
			referralId: dto.referralId,
		});

		booking.paymentIntentId = paymentIntent.id;
		booking.status = isInstantBooking ? BookingStatus.PENDING_PAYMENT : BookingStatus.PAYMENT_ACTION_REQUIRED;

		await this.updateOne(
			{ _id: booking.id },
			{
				$set: {
					paymentIntentId: booking.paymentIntentId,
					status: booking.status,
				},
				$push: {
					statusHistory: {
						status: booking.status,
						createdAt: new Date(),
					},
				},
			},
		);

		// await this.bookingEmailService.sendBookingCreatedEmails(booking);

		(booking as any).clientSecret = paymentIntent.client_secret;
		delete booking.listingSnapshot;
		delete booking.quoteSnapshot;
		return booking;
	}

	/**
	 * Determines if a listing can be instantly booked based on the account tier.
	 * @param listing - The listing to check.
	 * @param accountTier - The account tier level.
	 * @returns A boolean indicating if the listing can be instantly booked.
	 */
	canInstantBooking(listing: Listing, accountTier: number) {
		if (listing.provider === 'redawning') return true;
		if (!listing.instantBookingTier || !accountTier) return false;
		return listing.instantBookingTier <= accountTier;
	}

	/**
	 * Updates the status of a booking.
	 * @param id - The booking ID.
	 * @param status - The new booking status.
	 * @returns A promise that resolves when the status is updated.
	 */
	updateStatus(id: MongoId, status: BookingStatus) {
		return this.updateOne(getSLugFilter(id, 'displayId'), {
			$set: {
				status,
			},
			$push: {
				statusHistory: {
					status,
					createdAt: new Date(),
				},
			},
		});
	}

	/**
	 * Marks a booking as paid and processes necessary actions.
	 * @param id - The booking ID.
	 * @returns A promise that resolves when the booking is marked as paid.
	 * @throws BusinessError if the booking is not found or not in a valid status.
	 */
	async markPaid(id: MongoId) {
		const booking = await this.findById(id);
		if (!booking) {
			throw new BusinessError('NOT_FOUND', 'Booking not found.', { bookingId: id });
		}

		const validStatuses = [
			BookingStatus.HOST_PENDING,
			BookingStatus.PENDING_PAYMENT,
			BookingStatus.PAYMENT_ACTION_REQUIRED,
			BookingStatus.PAYMENT_METHOD_REQUIRED,
			BookingStatus.PAYMENT_READY_TO_CAPTURE,
		];
		if (!validStatuses.includes(booking.status)) {
			throw new BusinessError('PRE_CONDITION_FAILED', 'Booking is not in pending payment status.', {
				bookingId: id,
			});
		}

		if (!booking.isInstantBooking && !booking.hostApproved) {
			await this.updateStatus(id, BookingStatus.HOST_PENDING);
			return;
		}

		await this.updateStatus(id, BookingStatus.PAID);
		const listing = booking.listingSnapshot;
		const quote: Quote = booking.quoteSnapshot;

		await this.listingService.book(listing, booking.checkIn, booking.checkOut, booking.id);

		let v3Account: any, v3AccountAddress: any, guest: Guest, user: User;
		if (booking.user) {
			user = await this.userService.findById(booking.user as unknown as string);
		} else if (booking.guest) {
			guest = await this.guestService.findById(booking.guest as unknown as string);
		} else if (booking.v3AccountId) {
			v3Account = await this.v3AccountService.findAccountByAccountId(booking.v3AccountId);
			v3AccountAddress = await this.v3AccountService.findAddressByAccountId(booking.v3AccountId);
		}

		if (listing.provider === 'redawning') {
			try {
				const redawningReservation = await this.redawningService.createReservation({
					quoteId: quote.externalQuoteData.id,
					firstName: user.firstName || guest.firstName || v3Account.first_name,
					lastName: user.lastName || guest.lastName || v3Account.last_name,
					email: user.email || guest.email || v3Account.email_address,
					address: user.address
						? {
								city: user.address.city,
								country: user.address.country,
								streetAddress: user.address.street,
								postalCode: user.address.zip,
								province: user.address.region,
							}
						: v3AccountAddress,
				});

				await this.updateOne({ _id: booking.id }, { $set: { externalReservationData: redawningReservation } });
			} catch (error) {
				this.logger.error('Error while creating reservation in redawning', error);
				await this.updateOne({ _id: booking.id }, { $set: { externalReservationError: error } });
				// TODO handle refunds
			}
		} else if (listing.provider !== 'stayapp') {
			try {
				const externalReservationData = await this.aggregatorManagerService.createReservation(
					listing.host as MongoId,
					booking,
				);

				await this.updateOne(
					{ _id: booking.id },
					{ $set: { externalReservationData: externalReservationData } },
				);
			} catch (error) {
				this.logger.error('Error while creating reservation in redawning', error);
				await this.updateOne({ _id: booking.id }, { $set: { externalReservationError: error } });
				// TODO handle refunds
			}
		}

		await this.bookingCommunicationService.sendBookingCompleted(booking);
	}

	/**
	 * Updates the host status of a booking.
	 * @param id - The booking ID.
	 * @param dto - The data transfer object containing the new host status.
	 * @returns A promise that resolves when the host status is updated.
	 * @throws BusinessError if the booking is not found or not in a valid status.
	 */
	async updateHostStatus(id: MongoId, dto: UpdateHostBookingStatusDto) {
		const booking = await this.findById(id);
		if (!booking) {
			throw new BusinessError('NOT_FOUND', 'Booking not found.', { bookingId: id });
		}
		if (booking.host?.toString() !== dto.host.toString()) {
			throw new BusinessError('FORBIDDEN', 'Host id does not match.', {
				bookingId: id,
			});
		}

		if (booking.status !== BookingStatus.HOST_PENDING) {
			throw new BusinessError('PRE_CONDITION_FAILED', `Booking is not in ${BookingStatus.HOST_PENDING} status.`, {
				bookingId: id,
			});
		}

		if (!booking.klarna) {
			if (dto.status === HostBookingStatus.ACCEPTED) {
				await this.updateOne({ _id: id }, { $set: { hostApproved: true } });
				await this.updateStatus(id, BookingStatus.PENDING_PAYMENT);
				await this.paymentService.capturePaymentIntent(booking.paymentIntentId);
				await this.markPaid(id);
				await this.declineOtherOverlappingBookings(booking);
				await this.bookingCommunicationService.sendBookingRequestAccepted(booking);
			} else if (dto.status === HostBookingStatus.DECLINED) {
				await this.updateStatus(id, BookingStatus.DECLINED);
				await this.paymentService.cancelPaymentIntent(booking.paymentIntentId);
				await this.bookingCommunicationService.sendBookingRequestDeclined(booking);
			}
		} else {
			if (dto.status === HostBookingStatus.ACCEPTED) {
				await this.updateOne({ _id: id }, { $set: { hostApproved: true } });
				// await this.updateStatus(id, BookingStatus.PENDING_PAYMENT);
				// await this.paymentService.capturePaymentIntent(booking.paymentIntentId);
				await this.markPaid(id);
				await this.declineOtherOverlappingBookings(booking);
				await this.bookingCommunicationService.sendBookingRequestAccepted(booking);
			} else if (dto.status === HostBookingStatus.DECLINED) {
				await this.updateStatus(id, BookingStatus.DECLINED);
				// await this.paymentService.cancelPaymentIntent(booking.paymentIntentId);
				// TODO: refund
			}
		}
	}

	/**
	 * Cancels a booking identified by ID and an identifier.
	 * @param id - The booking ID.
	 * @param identifier - An object containing identification information.
	 * @returns A promise that resolves when the booking is canceled.
	 * @throws BusinessError if the booking is not found or cannot be canceled.
	 */
	async cancel(id: string, identifier: { v3AccountId?: string; user?: MongoId; guest?: MongoId }) {
		const where: Partial<Booking> = { ...getSLugFilter(id, 'displayId') };
		if (identifier.user) {
			where.user = identifier.user as any;
		} else if (identifier.v3AccountId) {
			where.v3AccountId = identifier.v3AccountId;
		} else if (identifier.guest) {
			where.guest = identifier.guest as any;
		}
		const booking = await this.findOne(where);
		if (!booking) {
			throw new BusinessError('NOT_FOUND', 'Booking not found.', { bookingId: id, identifier });
		}

		if (booking.status === BookingStatus.DECLINED) {
			throw new BusinessError('PRE_CONDITION_FAILED', 'Booking is already declined by the host', {
				bookingId: id,
			});
		}

		if ([BookingStatus.CANCELED, BookingStatus.HOST_EXPIRED, BookingStatus.REFUNDED].includes(booking.status)) {
			throw new BusinessError('PRE_CONDITION_FAILED', 'Booking is already canceled', {
				bookingId: id,
			});
		}

		const shouldCancelPayment =
			booking.paymentIntentId &&
			[
				BookingStatus.PENDING_PAYMENT,
				BookingStatus.PAYMENT_ACTION_REQUIRED,
				BookingStatus.PAYMENT_METHOD_REQUIRED,
				BookingStatus.PAYMENT_READY_TO_CAPTURE,
				BookingStatus.HOST_PENDING,
			].includes(booking.status);

		if (shouldCancelPayment) {
			await this.paymentService.cancelPaymentIntent(booking.paymentIntentId);
		}

		if (booking.listingSnapshot?.provider === 'redawning' && booking.externalReservationData?.reservationId) {
			await this.redawningService.cancelReservation(booking.externalReservationData.id);
		} else if (booking.listingSnapshot?.provider === 'hostaway' && booking.externalReservationData?.result?.id) {
			await this.aggregatorManagerService.cancelReservation(
				booking.listingSnapshot.host as MongoId,
				booking.externalReservationData.id,
			);
		}

		await this.listingService.deleteBooking(booking.listing as mongoose.Types.ObjectId, booking.id);
		await this.updateStatus(booking.id, BookingStatus.CANCELED);

		let refund: BookingRefund;
		if (booking.status === BookingStatus.PAID) {
			refund = await this.bookingRefundService.createRefund(booking.id);
		}

		await this.bookingCommunicationService.sendBookingCancelled(booking);

		return { refund, ok: true };
	}

	/**
	 * Declines other bookings that overlap with the specified booking.
	 * @param booking - The booking to check overlaps against.
	 * @returns A promise that resolves when overlapping bookings are declined.
	 */
	async declineOtherOverlappingBookings(booking: Booking) {
		const overlappingBookings = await this.find({
			_id: { $ne: booking.id },
			listing: booking.listing,
			status: {
				$in: [
					BookingStatus.HOST_PENDING,
					BookingStatus.PENDING_PAYMENT,
					BookingStatus.PAYMENT_ACTION_REQUIRED,
					BookingStatus.PAYMENT_METHOD_REQUIRED,
					BookingStatus.PAYMENT_READY_TO_CAPTURE,
				],
			},
			checkIn: { $lt: booking.checkOut },
			checkOut: { $gt: booking.checkIn },
		});
		for (const overlappingBooking of overlappingBookings) {
			await this.updateStatus(
				overlappingBooking.id,
				overlappingBooking.status === BookingStatus.HOST_PENDING
					? BookingStatus.DECLINED
					: BookingStatus.SYSTEM_CANCELED,
			);
			await this.paymentService.cancelPaymentIntent(overlappingBooking.paymentIntentId);
		}
	}

	/**
	 * Expires old bookings that are in the "by request" status.
	 * @returns A promise that resolves when old bookings are expired.
	 */
	@Cron(process.env.EXPIRE_OLD_BY_REQUEST_BOOKINGS_SCHEDULE)
	async expireOldByRequestBookings() {
		this.logger.log('Expiring old by request bookings');
		const bookings = await this.find({
			status: BookingStatus.HOST_PENDING,
			createdAt: { $lt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
		});
		this.logger.log(`Found ${bookings.length} expired by request bookings`);

		for (const booking of bookings) {
			this.logger.log(`Expiring booking ${booking.id}`);
			await this.updateStatus(booking.id, BookingStatus.HOST_EXPIRED);
			await this.paymentService.cancelPaymentIntent(booking.paymentIntentId);
			await this.bookingCommunicationService.sendBookingRequestExpired(booking);
		}
	}

	/**
	 * Migrates V3 account IDs for bookings.
	 * @returns A promise that resolves when V3 account IDs are migrated.
	 */
	async migrateV3AccountIds() {
		this.logger.debug(`Finding bookings to migrate v3 account ids.`);
		const bookings = await this.find({ v3AccountId: { $ne: null }, user: null });
		this.logger.debug(`Found ${bookings.length} bookings to migrate v3 account ids.`);
		for (const booking of bookings) {
			const user = await this.userService.findOne({ oldAccountId: booking.v3AccountId });
			if (user) {
				await this.updateOne({ _id: booking.id }, { $set: { user: user.id } });
			}
		}
		this.logger.debug(`V3 account ids migration completed.`);
	}

	/**
	 * Migrates guest bookings to user bookings.
	 * @param email - Optional email to filter the migration.
	 * @returns A promise that resolves when guest bookings are migrated.
	 */
	@Cron(process.env.MIGRATE_GUEST_BOOKINGS)
	async migrateGuestBookings(email?: string) {
		this.logger.debug({ email }, `Finding guests bookings to migrate.`);
		let guests: Guest[] = [];
		if (email) {
			guests = await this.guestService.find({ email });
			if (!guests?.length) {
				this.logger.debug(`No guests found for email ${email}.`);
				return;
			}
		}
		const where: FilterQuery<BookingDocument> = {
			guest: email && guests.length ? { $in: guests.map((guest) => guest.id) } : { $ne: null },
			user: null,
		};

		const bookings = await this.find(where, { limit: 100, populate: ['guest'], sort: { guestMigratedAt: 1 } });

		this.logger.debug({ bookings: bookings.length, email }, `Starting to migrate guest bookings.`);

		let migrated = 0;

		for (const booking of bookings) {
			const guest: Guest = booking.guest as Guest;
			const user = await this.userService.findByEmail(guest?.email);

			if (user) {
				await this.updateOne({ _id: booking.id }, { $set: { user: user._id, guestMigratedAt: new Date() } });
				migrated++;
			}
		}
		this.logger.debug({ migrated }, `Guests bookings migration completed.`);
	}

	/**
	 * Gets the count of bookings by user for a specific booking.
	 * @param booking - The booking to check.
	 * @returns A promise that resolves to the count information.
	 */
	async getCountByUser(booking: Booking) {
		if (booking.user) {
			(booking as any).user.bookingsTotal = await this.count({
				user: (booking.user as User)?._id || booking?.user,
				host: booking.host,
				status: {
					$nin: [BookingStatus.CANCELED, BookingStatus.DECLINED, BookingStatus.HOST_EXPIRED],
				},
			});
		} else if (booking.guest) {
			(booking as any).guest.bookingsTotal = await this.count({
				guest: (booking.guest as Guest)._id,
				host: booking.host,
				status: {
					$nin: [BookingStatus.CANCELED, BookingStatus.DECLINED, BookingStatus.HOST_EXPIRED],
				},
			});
		} else if (booking.v3AccountId) {
			(booking as any).v3Account = await this.v3AccountService.findAccountByAccountId(booking.v3AccountId);
			(booking as any).v3Account.bookingsTotal = await this.count({
				v3AccountId: booking.v3AccountId,
				host: booking.host,
				status: {
					$nin: [BookingStatus.CANCELED, BookingStatus.DECLINED, BookingStatus.HOST_EXPIRED],
				},
			});
		}
	}
}
