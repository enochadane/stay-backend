import { BadRequestException, forwardRef, Inject, Injectable } from '@nestjs/common';
import { AppLogger } from '../../app.logger';
import { StripeService } from '../stripe/stripe.service';
import { CustomerService } from '../customer/customer.service';
import { MongoId } from '@/core/types';
import Stripe from 'stripe';
import { CreateLicensesSubscriptionDto } from '../../license/dto/create-licenses-subscription.dto';
import { BusinessError } from '@/common/business-error';
import { LicenseService } from '@/license/license.service';
import { SUBSCRIPTION_TYPE } from '../payment.constants';

/**
 * Service class for managing subscription operations.
 * Provides comprehensive functionality for handling Stripe
 * subscriptions, including creation, updates, cancellations,
 * and webhook event processing. Manages product and price
 * information while coordinating with customer and license
 * services. Supports features like trial periods, promotion
 * codes, and subscription lifecycle management.
 */
@Injectable()
export class SubscriptionService {
	private readonly logger = new AppLogger(SubscriptionService.name);
	constructor(
		private readonly stripeService: StripeService,
		private readonly customerService: CustomerService,
		@Inject(forwardRef(() => LicenseService))
		private readonly licenseService: LicenseService,
	) {}

	async createSubscription(dto: CreateLicensesSubscriptionDto, userId: MongoId) {
		const customer = await this.customerService.findOrCreateByUserId(userId);

		const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];
		for (const productId of dto.productIds) {
			const product = await this.getProduct(productId);
			if (!product) {
				throw new BusinessError('NOT_FOUND', 'Product not found.');
			}

			const price = await this.getPrice(product.default_price as string);

			if (!price) {
				throw new BusinessError('NOT_FOUND', 'Price not found.');
			}

			if (!price.recurring) {
				throw new BusinessError(
					'NOT_ACCEPTABLE',
					"You can't create a subscription for one time purchase product.",
				);
			}

			lineItems.push({
				price: price.id,
				quantity: 1,
				adjustable_quantity: {
					enabled: true,
					maximum: 100,
					minimum: 1,
				},
			});
		}

		const payload: Stripe.Checkout.SessionCreateParams = {
			customer: customer.stripeCustomerId,
			line_items: lineItems,
			mode: 'subscription',
			subscription_data: {
				trial_settings: {
					end_behavior: {
						missing_payment_method: 'cancel',
					},
				},
				metadata: {
					userId: userId.toString(),
					referralId: dto.referralId?.toString(),
					impact_click_id: dto.impactClickId?.toString(),
				},
			},
			metadata: {
				userId: userId.toString(),
				referralId: dto.referralId?.toString(),
				impact_click_id: dto.impactClickId?.toString(),
			},
			success_url: dto.successUrl,
			cancel_url: dto.cancelUrl,
			allow_promotion_codes: true,
		};

		try {
			const session = await this.stripeService.stripe.checkout.sessions.create(payload);
			return { url: session.url, client_secret: session.client_secret };
		} catch (error) {
			this.logger.error(error);
			throw new BadRequestException(error.message);
		}
	}

	async updateCancelSubscription(subscriptionId: string, subscriptionCancelled: boolean) {
		await this.stripeService.stripe.subscriptions.update(subscriptionId, {
			cancel_at_period_end: subscriptionCancelled,
		});

		return this.licenseService.updateMany(
			{ subscriptionId },
			{
				$set: {
					subscriptionCancelled,
				},
			},
		);
	}

	async getProduct(productId: string) {
		if (!productId) return null;
		return this.stripeService.stripe.products.retrieve(productId);
	}

	async getPrice(priceId: string) {
		if (!priceId) return null;
		return this.stripeService.stripe.prices.retrieve(priceId);
	}

	async listPrices(where: Stripe.PriceListParams) {
		const { data } = await this.stripeService.stripe.prices.list(where);
		return data;
	}

	async listSubscriptions(stripeCustomerId?: string) {
		const { data } = await this.stripeService.stripe.subscriptions.list({
			customer: stripeCustomerId,
			limit: 1000,
			status: 'active',
		});
		return data;
	}

	async listProducts() {
		const { data } = await this.stripeService.stripe.products.list({ active: true });
		return data;
	}

	async getSubscription(subscriptionId: string) {
		if (!subscriptionId) return null;
		const subscription = await this.stripeService.stripe.subscriptions.retrieve(subscriptionId, {
			expand: ['latest_invoice'],
		});
		return subscription;
	}

	async getSubscriptionProductId(subscriptionId: string, itemId: string) {
		const subscription = await this.getSubscription(subscriptionId);
		const item = subscription.items.data.find((item) => item.id === itemId);
		const productId = item.price.product as string;
		return productId;
	}

	async handleSubscriptionDeleted(payload) {
		const subscription: Stripe.Subscription = payload.data?.object;

		const latestInvoice = await this.stripeService.stripe.invoices.retrieve(subscription.latest_invoice as string);

		const lineItems = latestInvoice.lines.data;

		await this.licenseService.updateLicensesRenewal(
			{
				user: subscription?.metadata.userId,
				lineItems: lineItems.map((item) => ({
					productId: item.price.product as string,
					lineItemId: item.id,
					quantity: 0,
				})),
				subscriptionId: subscription?.id,
			},
			'cancellation',
		);
	}

	async handleInvoicePaid(payload) {
		if (payload.data?.object?.status !== 'paid') {
			this.logger.warn(payload, 'invoice is not paid');
			return;
		}

		const { userId } = payload.data?.object?.subscription_details?.metadata || {};

		const lineItems = payload.data?.object?.lines?.data || [];

		const subscriptionId = payload.data?.object?.subscription;

		for (const lineItem of lineItems) {
			const productId = lineItem.price.product;
			const product = await this.getProduct(productId);
			if (!product) {
				this.logger.warn({ productId }, 'Product not found.');
				return;
			}
			lineItem.product = product;
		}

		if (!userId) {
			this.logger.warn(payload, 'userId not found.');
			return;
		}

		await this.licenseService.updateLicensesRenewal(
			{
				user: userId,
				subscriptionId,
				lineItems: lineItems.map((lineItem) => ({
					productId: lineItem.product.id,
					lineItemId: lineItem.id,
					quantity: lineItem.quantity,
					subscriptionType: lineItem.product.metadata?.sub_type as SUBSCRIPTION_TYPE,
				})),
			},
			'renewal',
		);
	}

	async handleInvoicePaymentFailed(payload) {
		this.logger.warn(payload, 'invoice payment failed');
		const { id: subscriptionId } = payload.data?.object?.subscription_details;

		await this.licenseService.updateMany({ subscriptionId }, { $set: { paymentFailed: true } });
	}
}
