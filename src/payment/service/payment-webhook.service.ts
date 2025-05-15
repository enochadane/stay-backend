import { BadRequestException, Injectable } from '@nestjs/common';
import { AppLogger } from '../../app.logger';
import { StripeService } from '../stripe/stripe.service';
import { ConfigService } from '@nestjs/config';

/**
 * Service class for handling Stripe webhook events.
 * Provides functionality for verifying and processing
 * incoming webhook events from Stripe. Ensures secure
 * handling of payment notifications by validating event
 * signatures against configured webhook secrets.
 */
@Injectable()
export class PaymentWebhookService {
	private readonly logger = new AppLogger(PaymentWebhookService.name);
	constructor(
		private readonly configService: ConfigService,
		private readonly stripeService: StripeService,
	) {}

	async verifyEvent(payload: string | Buffer, signature: string): Promise<void> {
		const webhookSecret = this.configService.get('STRIPE_WEBHOOK_SECRET_KEY');
		if (!webhookSecret) {
			return;
		}
		const verified = this.stripeService.stripe.webhooks.constructEvent(payload, signature, webhookSecret);

		if (!verified) {
			throw new BadRequestException('Invalid Stripe Signature');
		}
	}
}
