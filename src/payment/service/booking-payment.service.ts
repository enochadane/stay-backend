import { BadRequestException, Inject, Injectable, forwardRef } from '@nestjs/common';
import { AppLogger } from '../../app.logger';
import { StripeService } from '../stripe/stripe.service';
import { CustomerService } from '../customer/customer.service';
import { MongoId } from '@/core/types';
import Stripe from 'stripe';
import { BookingService } from '@/booking/booking.service';
import { PaymentCustomer } from '../customer/customer.schema';
import { BookingStatus } from '@/booking/booking.schema';
import { BookingCommunicationService } from '@/booking/communication/booking-communication.service';
import { PaymentFor } from '../payment.constants';

/**
 * Input class for creating booking payment intents.
 * Defines the required parameters for initializing a payment
 * intent for a booking, including identification of the
 * booking, payer details, payment amount, and configuration
 * options for payment processing and capture behavior.
 */
export class CreateBookingPaymentIntentInput {
	bookingId: MongoId;
	v3AccountId?: string;
	guest?: MongoId;
	user?: MongoId;
	amount: number;
	currency: string;
	autoCapture: boolean;
	klarna?: boolean;
	referralId?: string;
}

/**
 * Service class for managing booking-related payment operations.
 * Provides functionality for creating and managing payment intents,
 * handling payment status updates, and coordinating with Stripe
 * for payment processing. Supports various payment methods including
 * credit cards and Klarna, while managing payment states and
 * booking status synchronization.
 */
@Injectable()
export class BookingPaymentService {
	private readonly logger = new AppLogger(BookingPaymentService.name);
	constructor(
		private readonly stripeService: StripeService,
		private readonly customerService: CustomerService,
		@Inject(forwardRef(() => BookingService))
		private readonly bookingService: BookingService,
		private readonly bookingCommunicationService: BookingCommunicationService,
	) {}

	async createBookingPaymentIntent(input: CreateBookingPaymentIntentInput) {
		let customer: PaymentCustomer;
		if (input.user) {
			customer = await this.customerService.findOrCreateByUserId(input.user);
		} else if (input.v3AccountId) {
			customer = await this.customerService.findOrCreateByV3AccountId(input.v3AccountId);
		} else {
			customer = await this.customerService.findOrCreateByGuestId(input.guest);
		}

		const intent = await this.stripeService.stripe.paymentIntents.create({
			amount: Math.floor(input.amount * 100),
			currency: input.currency,
			customer: customer.stripeCustomerId,
			metadata: {
				for: PaymentFor.BOOKING,
				bookingId: input.bookingId.toString(),
				v3AccountId: input.v3AccountId,
				guest: input.guest?.toString(),
				user: input.user?.toString(),
				referralId: input.referralId?.toString(),
			},
			setup_future_usage: input.klarna ? undefined : 'off_session',
			capture_method: input.autoCapture ? 'automatic' : input.klarna ? 'automatic' : 'manual',
			payment_method_types: input.klarna ? ['klarna'] : ['card'],
		});

		return intent;
	}

	async handlePaymentSuccess(payload: Stripe.PaymentIntent) {
		if (!payload?.metadata?.bookingId) {
			this.logger.warn(payload, 'handlePaymentSuccess: No bookingId in metadata');
			return;
		}
		await this.bookingService.markPaid(payload.metadata.bookingId);
	}

	async handlePaymentStatusUpdate(payload: Stripe.PaymentIntent) {
		if (!payload?.metadata?.bookingId) {
			this.logger.error(payload, 'handlePaymentStatusUpdate: No bookingId in metadata');
			throw new BadRequestException('handlePaymentStatusUpdate: No bookingId in metadata');
		}
		const statusMap: Map<Stripe.PaymentIntent.Status, BookingStatus> = new Map([
			['canceled', BookingStatus.PAYMENT_CANCELED],
			['processing', BookingStatus.PENDING_PAYMENT],
			['requires_action', BookingStatus.PAYMENT_ACTION_REQUIRED],
			['requires_confirmation', BookingStatus.PAYMENT_ACTION_REQUIRED],
			['requires_capture', BookingStatus.PAYMENT_READY_TO_CAPTURE],
			['requires_payment_method', BookingStatus.PAYMENT_METHOD_REQUIRED],
		]);

		let status = statusMap.get(payload.status);

		if (!status) {
			this.logger.error(payload, 'handlePaymentStatusUpdate: Invalid status');
			throw new BadRequestException('handlePaymentStatusUpdate: Invalid status');
		}
		const bookingId = payload.metadata.bookingId;

		try {
			if (status === BookingStatus.PAYMENT_READY_TO_CAPTURE) {
				const booking = await this.bookingService.findById(bookingId);
				if (!booking.isInstantBooking) {
					status = BookingStatus.HOST_PENDING;
					await this.bookingCommunicationService.sendBookingCreated(booking);
				}
			}
			await this.bookingService.updateStatus(bookingId, status);
		} catch (e) {
			this.logger.error(e.message, e.stack);
		}
	}
}
