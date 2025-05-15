import { AppLogger } from '@/app.logger';
import { Inject, Injectable, forwardRef } from '@nestjs/common';
import { Booking, BookingStatus } from '../booking.schema';
import { V3AccountService } from '@/v3/v3-account.service';
import { PaymentService } from '@/payment/service/payment.service';
import { Listing } from '@/inventory/listing/listing.schema';
import { EmailService } from '@/email/email.service';
import dayjs, { formatSeconds } from '@/core/dayjs';
import { ConfigService } from '@nestjs/config';
import { GuestService } from '@/guest/guest.service';
import { Guest } from '@/guest/guest.schema';
import { User } from '@/user/user.schema';
import { UserService } from '@/user/user.service';
import SMSService from '@/sms/sms.service';
import { MongoId } from '@/core/types';
import { getListingStreetAddress } from '@/core/utils';

/**
 * Service class for managing booking-related communications.
 * Handles all communication aspects of the booking process,
 * including notifications for booking creation, completion,
 * cancellation, and status updates. Coordinates email and SMS
 * notifications to guests, hosts, and support staff while
 * maintaining proper communication flow and timing throughout
 * the booking lifecycle.
 */
@Injectable()
export class BookingCommunicationService {
	readonly logger = new AppLogger(BookingCommunicationService.name);

	shouldSendBookingEmailToFinance: boolean;
	manageBookingsUrl: string;
	verificationUrl: string;

	constructor(
		private readonly configService: ConfigService,
		private readonly v3AccountService: V3AccountService,
		@Inject(forwardRef(() => PaymentService))
		private readonly paymentService: PaymentService,
		private readonly emailService: EmailService,
		private readonly smsService: SMSService,
		private readonly guestService: GuestService,
		private readonly userService: UserService,
	) {
		this.shouldSendBookingEmailToFinance =
			this.configService.get('SHOULD_SEND_BOOKING_EMAIL_TO_FINANCE') === true ||
			this.configService.get('SHOULD_SEND_BOOKING_EMAIL_TO_FINANCE') === 'true';

		this.manageBookingsUrl = this.configService.get('CLIENT_URL') + '/hosts/dashboard/properties';
		this.verificationUrl = this.configService.get('CLIENT_URL') + '/settings/account-verification';
	}

	/**
	 * Determines if a booking can be requested based on the listing and account tier.
	 * @param listing - The listing to check.
	 * @param accountTier - The account tier level.
	 * @returns A boolean indicating if the booking can be requested.
	 */
	canRequestBooking(listing: Listing, accountTier: number) {
		if (!listing.requestBookingTier || !accountTier) return false;
		return listing.requestBookingTier <= accountTier;
	}

	/**
	 * Retrieves details about the accounts involved in a booking.
	 * @param booking - The booking to get account details for.
	 * @param skipHost - Whether to skip retrieving host details.
	 * @param skipAccountTier - Whether to skip retrieving account tier details.
	 * @returns A promise that resolves to an object containing account details.
	 */
	async getBookingAccountsDetails(booking: Booking, skipHost = false, skipAccountTier = false) {
		let user: User;
		if (booking.user) {
			user = await this.userService.findById(booking.user as unknown as string);
			if (!user) {
				this.logger.error(
					{ bookingId: booking.id, user: booking.user },
					'getBookingAccountsDetails: Could not find user',
				);
			}
		}
		let v3Account: any;
		if (!user && booking.v3AccountId) {
			v3Account = await this.v3AccountService.findAccountByAccountId(booking.v3AccountId);
			if (!v3Account) {
				this.logger.error(
					{ bookingId: booking.id, v3AccountId: booking.v3AccountId },
					'getBookingAccountsDetails: Could not find v3Account',
				);
			}
		}

		const host = !skipHost && (await this.userService.findById(booking.host as MongoId));
		if (!host && !skipHost) {
			this.logger.error(
				{ bookingId: booking.id, hostId: booking.hostId },
				'getBookingAccountsDetails: Could not find host',
			);
		}
		let guest: Guest;
		if (!user && !v3Account && booking.guest) {
			guest = await this.guestService.findById(booking.guest as unknown as string);
			if (!guest) {
				this.logger.error(
					{ bookingId: booking.id, guest: booking.guest },
					'getBookingAccountsDetails: Could not find guest',
				);
			}
		}
		let accountTier = user?.tier;
		if (!user && v3Account && !skipAccountTier) {
			accountTier = await this.v3AccountService.findTierByAccountId(booking.v3AccountId);
			if (!accountTier) {
				this.logger.error(
					{ bookingId: booking.id, v3AccountId: booking.v3AccountId },
					'getBookingAccountsDetails: Could not find accountTier',
				);
			}
		}

		const firstName = user?.firstName || v3Account?.first_name || guest?.firstName;
		const lastName = user?.lastName || v3Account?.last_name || guest?.lastName;

		return {
			v3Account,
			host,
			accountTier,
			guest,
			user: {
				email: user?.email || v3Account?.email_address || guest?.email,
				firstName,
				lastName,
				name: `${firstName} ${lastName}`,
				phone: {
					number: user?.phone?.number || v3Account?.phone_number || guest?.phone,
					countryCode: user?.phone?.countryCode || v3Account?.phone_country_prefix,
				},
			},
		};
	}

	/**
	 * Sends notifications for a newly created booking.
	 * @param booking - The booking that was created.
	 * @returns A promise that resolves when notifications are sent.
	 */
	async sendBookingCreated(booking: Booking) {
		if (booking.isInstantBooking) return;
		const { user, host, accountTier } = await this.getBookingAccountsDetails(booking);
		if (!user || !host) return;

		await Promise.allSettled([
			this.sendRequestBookingHost(booking, { user, host, accountTier }),
			this.sendBookingRequestedReceivedGuest(booking, { user }),
			this.sendBookingRequestedSupport(booking, { user, host }),
		]);
	}

	/**
	 * Sends notifications for a completed booking.
	 * @param booking - The booking that was completed.
	 * @returns A promise that resolves when notifications are sent.
	 */
	async sendBookingCompleted(booking: Booking) {
		const { user, host } = await this.getBookingAccountsDetails(booking, false, true);
		if (!user) return;

		const emailPromises = [
			this.sendBookingReceiptGuest(booking, { user, host }),
			this.sendBookingCreatedSupport(booking, this.emailService.supportEmail.email, { user, host }),
		];

		if (this.shouldSendBookingEmailToFinance) {
			emailPromises.push(
				this.sendBookingCreatedSupport(booking, this.emailService.financeEmail.email, { user, host }),
			);
		}

		if (booking.isInstantBooking) {
			emailPromises.push(this.sendInstantBookingCreatedGuest(booking, { user }));
			if (host) {
				emailPromises.push(this.sendInstantBookingCreatedHost(booking, { host }));
			}
		}

		await Promise.allSettled(emailPromises);
	}

	/**
	 * Sends notifications for a cancelled booking.
	 * @param booking - The booking that was cancelled.
	 * @returns A promise that resolves when notifications are sent.
	 */
	async sendBookingCancelled(booking: Booking) {
		const { user, host } = await this.getBookingAccountsDetails(booking, false, true);
		if (!user) return;

		await Promise.allSettled([
			host && this.sendBookingCancelledHost(booking, { user, host }),
			this.sendBookingCancelledGuest(booking, { user }),
			this.sendBookingCancelledSupport(booking, { user, host }),
		]);
	}

	/**
	 * Sends notifications when a booking request is accepted.
	 * @param booking - The booking whose request was accepted.
	 * @returns A promise that resolves when notifications are sent.
	 */
	async sendBookingRequestAccepted(booking: Booking) {
		const { user, accountTier } = await this.getBookingAccountsDetails(booking, true);
		if (!user) return;

		await this.sendBookingRequestAcceptedGuest(booking, { user, accountTier });
	}

	/**
	 * Sends notifications when a booking request is declined.
	 * @param booking - The booking whose request was declined.
	 * @returns A promise that resolves when notifications are sent.
	 */
	async sendBookingRequestDeclined(booking: Booking) {
		const { user, host, accountTier } = await this.getBookingAccountsDetails(booking);
		if (!user) return;

		await Promise.allSettled([
			this.sendBookingRequestDeclinedGuest(booking, { user, accountTier }),
			host && this.sendBookingRequestDeclinedHost(booking, { user, host }),
			this.sendBookingRequestDeclinedSupport(booking, { user, host }),
		]);
	}

	/**
	 * Sends notifications when a booking request expires.
	 * @param booking - The booking whose request expired.
	 * @returns A promise that resolves when notifications are sent.
	 */
	async sendBookingRequestExpired(booking: Booking) {
		const { user } = await this.getBookingAccountsDetails(booking, true, true);
		if (!user) return;

		await this.smsService.sendMessage(
			user.phone,
			`Hello ${user.name}, your booking request for ` +
				`${booking?.listingSnapshot?.content?.title} from ${booking.checkIn} to ${booking.checkOut} has expired.\n` +
				`We encourage you to try booking another property. Please log in to your account for more options.\n` +
				`Stay Team`,
		);
	}

	// Guest emails
	/**
	 * Sends a notification to the guest when their booking request is accepted.
	 * @param booking - The booking whose request was accepted.
	 * @param options - An object containing user and accountTier information.
	 * @returns A promise that resolves when the notification is sent.
	 */
	async sendBookingRequestAcceptedGuest(booking: Booking, { user, accountTier }) {
		const hasSufficientVerificationLevel = this.canRequestBooking(booking.listingSnapshot, accountTier);

		if (hasSufficientVerificationLevel) {
			await this.emailService.sendEmail({
				to: user.email,
				template: 'request_accepted_guest',
				data: {
					guest_first_name: user.firstName,
					property_title: booking.listingSnapshot?.content?.title,
					booking_url: `${this.configService.get('CLIENT_URL')}/bookings/${booking.displayId}`,
				},
			});
		} else {
			await this.emailService.sendEmail({
				to: user.email,
				template: 'request_accepted_guest_insufficient_verification',
				data: {
					guest_first_name: user.firstName,
					property_title: booking.listingSnapshot?.content?.title,
					booking_url: `${this.configService.get('CLIENT_URL')}/bookings/${booking.displayId}`,
					verification_url: this.verificationUrl,
				},
			});
		}
		await this.smsService.sendMessage(
			user.phone,
			`Hello ${user.name}, your booking request for ${booking?.listingSnapshot?.content?.title} from ${booking.checkIn} to ${booking.checkOut} has been approved! We're excited to host you.\n` +
				`Please log in to your account for more details. Safe travels!\n` +
				`Stay Team`,
		);
	}

	/**
	 * Sends a notification to the guest when their booking request is declined.
	 * @param booking - The booking whose request was declined.
	 * @param options - An object containing user and accountTier information.
	 * @returns A promise that resolves when the notification is sent.
	 */
	async sendBookingRequestDeclinedGuest(booking: Booking, { user, accountTier }) {
		const hasSufficientVerificationLevel = this.canRequestBooking(booking.listingSnapshot, accountTier);

		if (hasSufficientVerificationLevel) {
			await this.emailService.sendEmail({
				to: user.email,
				template: 'request_declined_guest',
				data: {
					guest_first_name: user.firstName,
				},
			});
		} else {
			await this.emailService.sendEmail({
				to: user.email,
				template: 'request_declined_guest_insufficient_verification',
				data: {
					guest_first_name: user.firstName,
					property_title: booking.listingSnapshot?.content?.title,
					verification_url: this.verificationUrl,
				},
			});
		}
		await this.smsService.sendMessage(
			user.phone,
			`Hello ${user.name}, unfortunately, your booking request for ${booking?.listingSnapshot?.content?.title} from ${booking.checkIn} to ${booking.checkOut} has been declined.\n` +
				`Please log in to your account to explore other options. We're here to help if you have any questions.\n` +
				`Stay Team`,
		);
	}

	/**
	 * Sends a notification to the guest when their booking is cancelled.
	 * @param booking - The booking that was cancelled.
	 * @param options - An object containing user information.
	 * @returns A promise that resolves when the notification is sent.
	 */
	async sendBookingCancelledGuest(booking: Booking, { user }) {
		await this.emailService.sendEmail({
			to: user.email,
			template: 'request_cancelled_guest',
			data: {
				first_name: user.firstName,
				property_title: booking.listingSnapshot?.content?.title,
				date: booking.checkIn,
			},
		});
	}

	/**
	 * Sends a notification to the guest when their booking request is received.
	 * @param booking - The booking that was requested.
	 * @param options - An object containing user information.
	 * @returns A promise that resolves when the notification is sent.
	 */
	async sendBookingRequestedReceivedGuest(booking: Booking, { user }) {
		await this.emailService.sendEmail({
			to: user.email,
			template: 'booking_requested_guest',
			data: {
				first_name: user.firstName,
			},
		});
	}

	/**
	 * Sends a receipt to the guest for their booking.
	 * @param booking - The booking to send a receipt for.
	 * @param options - An object containing user and host information.
	 * @returns A promise that resolves when the receipt is sent.
	 */
	async sendBookingReceiptGuest(booking: Booking, { user, host }) {
		const listing = booking.listingSnapshot;
		const quote = booking.quoteSnapshot;
		const card = await this.paymentService.getPaymentCard(booking.paymentIntentId);

		const checkInTime = formatSeconds(listing.cicoTimes.checkInStart);
		const checkOutTime = formatSeconds(listing.cicoTimes.checkOut);

		await this.emailService.sendEmail({
			to: user.email,
			template: 'booking_receipt',
			data: {
				Date_of_receipt: dayjs().format('YYYY-MM-DD'),
				time_of_receipt: dayjs().format('h:mm A'),
				booking_id: booking.displayId,
				date_of_booking: dayjs(booking.createdAt).format('YYYY-MM-DD'),
				guest_first_name: user.firstName,
				guest_last_name: user.lastName,
				property_title: listing.content?.title,
				property_city: listing.content?.location?.address.city,
				check_in_date: booking.checkIn,
				check_out_date: booking.checkOut,
				check_in_time: checkInTime,
				check_out_time: checkOutTime,
				total_nights: quote.nights,
				type_of_property: listing.content?.propertyType?.replaceAll('-', ' ').toUpperCase(),
				total_number_of_guests: booking.adults + booking.children,
				property_address: getListingStreetAddress(listing.content?.location?.address),
				host_first_name: host?.first_name || 'Unknown',
				host_last_name: host?.last_name || 'Host',
				host_email: host?.email_address || '',
				host_phone_number: host?.phone_country_prefix + host?.phone_number,
				currency: quote.currencyCode,
				per_night_price: Math.floor((quote.nightsTotal / quote.nights) * 100) / 100,
				total_nights_charge: quote.nightsTotal,
				extra_guest_fee: quote.customFees.find((f) => f.type === 'extra_guest_fee')?.value || 0,
				cleaning_fee: quote.otherFlatFees.find((f) => f.type === 'cleaning_fee')?.value || 0,
				service_fee: quote.serviceFee,
				sales_tax: quote.taxes,
				MAT_tax: quote.matAmount,
				total_of_all_discounts: quote.monthlyDiscount + quote.weeklyDiscount,
				final_total: quote.total,
				type_of_card: card.brand,
				card_number: card.last4,
				date_of_payment: dayjs(
					booking.statusHistory.find((s) => s.status === BookingStatus.PAID)?.createdAt,
				).format('YYYY-MM-DD'),
			},
		});
	}

	/**
	 * Sends a notification to the guest for an instant booking.
	 * @param booking - The booking that was created.
	 * @param options - An object containing user information.
	 * @returns A promise that resolves when the notification is sent.
	 */
	async sendInstantBookingCreatedGuest(booking: Booking, { user }) {
		const listing = booking.listingSnapshot;

		await this.emailService.sendEmail({
			to: user.email,
			template: 'booking_created_direct_guest',
			data: {
				guest_first_name: user.firstName,
				property_title: listing.content?.title,
				check_in_date: booking.checkIn,
				check_out_date: booking.checkOut,
				listing_address: getListingStreetAddress(listing.content?.location?.address),
				check_in_time: formatSeconds(listing.cicoTimes.checkInStart),
				booking_url: `${this.configService.get('CLIENT_URL')}/bookings/${booking.displayId}`,
			},
		});
	}

	// Host emails
	/**
	 * Sends a notification to the host when a booking request is declined.
	 * @param booking - The booking whose request was declined.
	 * @param options - An object containing host and user information.
	 * @returns A promise that resolves when the notification is sent.
	 */
	async sendBookingRequestDeclinedHost(booking: Booking, { host, user }) {
		await this.emailService.sendEmail({
			to: host.email,
			template: 'request_declined_host',
			data: {
				first_name: host.firstName,
				guest_name: user.firstName + ' ' + user.lastName,
				property_title: booking.listingSnapshot?.content?.title,
			},
		});
	}

	/**
	 * Sends a notification to the host when a booking is cancelled.
	 * @param booking - The booking that was cancelled.
	 * @param options - An object containing host and user information.
	 * @returns A promise that resolves when the notification is sent.
	 */
	async sendBookingCancelledHost(booking: Booking, { host, user }) {
		await this.emailService.sendEmail({
			to: host.email,
			template: 'request_cancelled_host',
			data: {
				first_name: host.firstName,
				guest_name: user.firstName,
				property_title: booking.listingSnapshot?.content?.title,
				date: booking.checkIn,
			},
		});
	}

	/**
	 * Sends a notification to the host for an instant booking.
	 * @param booking - The booking that was created.
	 * @param options - An object containing host information.
	 * @returns A promise that resolves when the notification is sent.
	 */
	async sendInstantBookingCreatedHost(booking: Booking, { host }) {
		const listing = booking.listingSnapshot;

		await this.emailService.sendEmail({
			to: host.email,
			template: 'booking_created_direct_host',
			data: {
				host_first_name: host.firstName,
				property_title: listing.content?.title,
				check_in_date: booking.checkIn,
				check_out_date: booking.checkOut,
				listing_address: getListingStreetAddress(listing.content?.location?.address),
				check_in_time: formatSeconds(listing.cicoTimes.checkInStart),
				booking_url: `${this.configService.get('CLIENT_URL')}/bookings/${booking.displayId}`,
			},
		});
	}

	// Support emails
	/**
	 * Sends a notification to support when a booking request is declined.
	 * @param booking - The booking whose request was declined.
	 * @param options - An object containing host and user information.
	 * @returns A promise that resolves when the notification is sent.
	 */
	async sendBookingRequestDeclinedSupport(booking: Booking, { host, user }) {
		await this.emailService.sendEmail({
			to: this.emailService.supportEmail.email,
			template: 'request_declined_admin',
			data: {
				guest_name: user.firstName + ' ' + user.lastName,
				host_name: host?.first_name + ' ' + host?.last_name,
				Booking_ID: booking.displayId,
				Booking_type: booking.isInstantBooking ? 'direct' : 'by-request',
				Property_Title: booking.listingSnapshot?.content?.title,
				Property_Address: getListingStreetAddress(booking.listingSnapshot?.content?.location?.address),
				Check_in_date: booking.checkIn,
				Check_out_date: booking.checkOut,
				Booking_Date: dayjs(booking.createdAt).format('YYYY-MM-DD'),
			},
		});
	}

	/**
	 * Sends a notification to support when a booking is cancelled.
	 * @param booking - The booking that was cancelled.
	 * @param options - An object containing host and user information.
	 * @returns A promise that resolves when the notification is sent.
	 */
	async sendBookingCancelledSupport(booking: Booking, { host, user }) {
		await this.emailService.sendEmail({
			to: this.emailService.supportEmail.email,
			template: 'booking_cancelled_support',
			data: {
				host_name: host?.first_name + ' ' + host?.last_name,
				guest_name: user.firstName + ' ' + user.lastName,
				cancelled_by_name: user.firstName + ' ' + user.lastName,
				Booking_ID: booking.displayId,
				Booking_type: booking.isInstantBooking ? 'direct' : 'by-request',
				Property_Title: booking.listingSnapshot?.content?.title,
				Property_Address: getListingStreetAddress(booking.listingSnapshot?.content?.location?.address),
				Check_in_date: booking.checkIn,
				Check_out_date: booking.checkOut,
				Booking_Date: dayjs(booking.createdAt).format('YYYY-MM-DD'),
				GST_HST_number: 'N/A',
				guest_id: booking.v3AccountId,
				host_id: booking.hostId,
			},
		});
	}

	/**
	 * Sends a notification to the host for a booking request.
	 * @param booking - The booking that was requested.
	 * @param options - An object containing user, host, and accountTier information.
	 * @returns A promise that resolves when the notification is sent.
	 */
	async sendRequestBookingHost(booking: Booking, { user, host, accountTier }) {
		const listing = booking.listingSnapshot;
		const hasSufficientVerificationLevel = this.canRequestBooking(booking.listingSnapshot, accountTier);

		if (hasSufficientVerificationLevel) {
			await this.emailService.sendEmail({
				to: host.email,
				template: 'booking_requested_host',
				data: {
					first_name: host.firstName,
					guest_first_name: user.firstName,
					guest_last_name: user.lastName,
					property_title: listing.content?.title,
					manage_bookings_url: this.manageBookingsUrl,
				},
			});
		} else {
			await this.emailService.sendEmail({
				to: host.email,
				template: 'booking_requested_host_insufficient_verification',
				data: {
					host_first_name: host.firstName,
					property_title: listing.content?.title,
					manage_bookings_url: this.manageBookingsUrl,
				},
			});
		}
		await this.smsService.sendMessage(
			host.phone,
			`Hello ${host.firstName} ${host.lastName},\n` +
				`You have a pending booking request for your property ${booking?.listingSnapshot?.content?.title}. Please log in to your Stay account to review and respond to the booking.\n` +
				`Note, that the request will expire in 24 hours.\n` +
				`https://staywithstay.com/hosts/dashboard/properties\n` +
				`Thank you,\n` +
				`Stay Team`,
		);
	}

	/**
	 * Sends a notification to support for a booking request.
	 * @param booking - The booking that was requested.
	 * @param options - An object containing user and host information.
	 * @returns A promise that resolves when the notification is sent.
	 */
	async sendBookingRequestedSupport(booking: Booking, { user, host }) {
		const listing = booking.listingSnapshot;
		await this.emailService.sendEmail({
			to: this.emailService.supportEmail.email,
			template: 'booking_requested_support',
			data: {
				host_name: host.firstName + ' ' + host.lastName,
				guest_name: user.name,
				Booking_ID: booking.displayId,
				Booking_type: booking.isInstantBooking ? 'direct' : 'by-request',
				Property_Title: listing.content?.title,
				Property_Address: getListingStreetAddress(listing.content?.location?.address),
				Check_in_date: booking.checkIn,
				Check_out_date: booking.checkOut,
				Booking_Date: dayjs(booking.createdAt).format('YYYY-MM-DD'),
			},
		});
	}

	/**
	 * Sends a notification to support when a booking is created.
	 * @param booking - The booking that was created.
	 * @param to - The email address to send the notification to.
	 * @param options - An object containing user and host information.
	 * @returns A promise that resolves when the notification is sent.
	 */
	async sendBookingCreatedSupport(booking: Booking, to: string, { user, host }) {
		const listing = booking.listingSnapshot;

		await this.emailService.sendEmail({
			to,
			template: 'booking_created_support',
			data: {
				host_name: host?.first_name + ' ' + host?.last_name,
				guest_name: user.firstName + ' ' + user.lastName,
				Booking_ID: booking.displayId,
				Booking_type: booking.isInstantBooking ? 'direct' : 'by-request',
				Property_Title: listing.content?.title,
				Property_Address: getListingStreetAddress(listing.content?.location?.address),
				Check_in_date: booking.checkIn,
				Check_out_date: booking.checkOut,
				Booking_Date: dayjs(booking.createdAt).format('YYYY-MM-DD'),
			},
		});
	}
}
