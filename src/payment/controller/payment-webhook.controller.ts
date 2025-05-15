import { Controller, Post, Headers, Req, Body } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequestWithRawBody } from '@/core/types';
import { AppLogger } from '@/app.logger';
import { PaymentWebhookService } from '../service/payment-webhook.service';
import { BookingPaymentService } from '../service/booking-payment.service';
import { SubscriptionService } from '../service/subscription.service';
import { SkipThrottle } from '@nestjs/throttler';

/**
 * Controller for handling payment webhook events from payment providers.
 * This class processes incoming webhook requests, validating and managing
 * payment-related events such as successful transactions, refunds, and disputes.
 * It ensures that all payment events are handled efficiently and securely,
 * promoting accurate financial tracking within the application.
 */
@Controller('payment-webhooks')
@ApiTags('Payment Webhooks')
export class PaymentWebhookController {
	private readonly logger = new AppLogger(PaymentWebhookController.name);
	constructor(
		private readonly service: PaymentWebhookService,
		private readonly bookingPaymentService: BookingPaymentService,
		private readonly subscriptionService: SubscriptionService,
	) {}

	@Post()
	@ApiOperation({ summary: 'Webhook for stripe' })
	@SkipThrottle()
	async webhook(@Headers('stripe-signature') signature: string, @Req() request: RequestWithRawBody, @Body() payload) {
		try {
			await this.service.verifyEvent(request.rawBody, signature);
			this.logger.log(payload.type, 'Webhook event');
			this.logger.log(payload);
			switch (payload.type) {
				case 'payment_intent.created':
					break;
				case 'payment_intent.succeeded':
					await this.bookingPaymentService.handlePaymentSuccess(payload.data.object);
					break;
				case 'payment_intent.payment_failed':
					await this.bookingPaymentService.handlePaymentStatusUpdate(payload.data.object);
					break;
				case 'payment_intent.processing':
					break;
				case 'payment_intent.requires_action':
					break;
				case 'payment_intent.partially_funded':
					break;
				case 'payment_intent.amount_capturable_updated':
					await this.bookingPaymentService.handlePaymentStatusUpdate(payload.data.object);
					break;
				case 'payment_intent.canceled':
					await this.bookingPaymentService.handlePaymentStatusUpdate(payload.data.object);
					break;
				case 'customer.subscription.created':
				case 'customer.subscription.updated':
					// await new Promise((resolve) => setTimeout(resolve, 5000));
					// await this.hostSubscriptionService.handleSuccessfulSubscriptionUpdated(payload);
					break;
				case 'customer.subscription.deleted':
					await this.subscriptionService.handleSubscriptionDeleted(payload);
					break;
				case 'invoice.paid':
					await this.subscriptionService.handleInvoicePaid(payload);
					break;
				case 'invoice.payment_failed':
					await this.subscriptionService.handleInvoicePaymentFailed(payload);
					break;
				default:
					this.logger.warn({ payload }, 'Webhook event not supported');
			}
			return { acknowledged: true };
		} catch (e) {
			this.logger.error(e.message, e.stack);
			return { acknowledged: false, error: e.message };
		}
	}
}
