import { Injectable } from '@nestjs/common';
import { AppLogger } from '../../app.logger';
import { StripeService } from '../stripe/stripe.service';
import { CustomerService } from '../customer/customer.service';
import { FilterInvoiceDto } from '../dto/list-invoices.dto';
import Stripe from 'stripe';
import { PassThrough } from 'stream';
import * as csv from '@fast-csv/format';
import { LicenseService } from '@/license/license.service';
import _ from 'lodash';

/**
 * Service class for managing payment operations.
 * Provides comprehensive functionality for handling payment
 * intents, setup intents, invoice management, and payment
 * method operations. Integrates with Stripe for payment
 * processing while coordinating with customer and license
 * services. Supports features like CSV exports and detailed
 * invoice filtering.
 */
@Injectable()
export class PaymentService {
	private readonly logger = new AppLogger(PaymentService.name);
	constructor(
		private readonly stripeService: StripeService,
		private readonly customerService: CustomerService,
		private readonly licenseService: LicenseService,
	) {}

	async createSetupIntent(userId: string) {
		const customer = await this.customerService.findOrCreateByUserId(userId);

		const intent = await this.stripeService.stripe.setupIntents.create({
			customer: customer.stripeCustomerId,
			payment_method_types: ['card'],
		});

		return {
			userId,
			clientSecret: intent.client_secret,
			created_at: new Date(),
		};
	}

	async capturePaymentIntent(paymentIntentId: string) {
		return this.stripeService.stripe.paymentIntents.capture(paymentIntentId);
	}

	async cancelPaymentIntent(paymentIntentId: string) {
		try {
			await this.stripeService.stripe.paymentIntents.cancel(paymentIntentId);
		} catch (error) {
			this.logger.error(error, 'Error cancelling payment intent');
		}
	}

	async getPaymentIntent(paymentIntentId: string) {
		const paymentIntent = await this.stripeService.stripe.paymentIntents.retrieve(paymentIntentId);
		return paymentIntent;
	}

	async getPaymentCard(paymentMethodId: string) {
		const charges = await this.stripeService.stripe.charges.list({
			payment_intent: paymentMethodId,
			expand: ['data.payment_method_details'],
		});

		return charges.data?.[0].payment_method_details?.card;
	}

	async listAllInvoices() {
		const params: Stripe.InvoiceListParams = { limit: 100 };
		const result: Stripe.Response<Stripe.ApiList<Stripe.Invoice>> = {
			data: [],
			has_more: false,
			object: 'list',
			url: '/v1/invoices',
			lastResponse: null,
		};
		do {
			const { data, has_more } = await this.stripeService.stripe.invoices.list(params);
			result.data.push(...data);
			params.starting_after = data[data.length - 1].id;
			if (!has_more) break;
		} while (true);
		return result;
	}

	async listInvoices(filter: FilterInvoiceDto) {
		const params: Stripe.InvoiceListParams = { limit: filter.limit || 10 };
		if (filter.startingAfter) {
			params.starting_after = filter.startingAfter;
		}
		if (filter.where?.subscription) {
			params.subscription = filter.where.subscription;
		}
		if (filter.where?.createdAt?.start) {
			params.created = {
				gte: Math.floor(new Date(filter.where.createdAt.start).getTime() / 1000),
			};
		}
		if (filter.where?.createdAt?.end) {
			(params.created as Stripe.RangeQueryParam).lte = Math.floor(
				new Date(filter.where.createdAt.end).getTime() / 1000,
			);
		}

		let result: Stripe.Response<Stripe.ApiList<Stripe.Invoice>>;

		if (filter.where?.email || filter.where?.invoiceNumber || filter.where?.listing) {
			result = await this.listAllInvoices();
		} else {
			result = await this.stripeService.stripe.invoices.list(params);
		}

		if (filter.where?.email) {
			result.data = result.data
				.filter((invoice) => invoice.customer_email === filter.where.email)
				.slice(0, filter.limit);
		}
		if (filter.where?.invoiceNumber) {
			result.data = result.data
				.filter((invoice) => invoice.number === filter.where.invoiceNumber)
				.slice(0, filter.limit);
		}

		for (const invoice of result.data) {
			let charges: Stripe.Charge[] = [];
			if (invoice.charge) {
				const charge = await this.stripeService.stripe.charges.retrieve(invoice.charge as string);
				charges.push(charge);
			} else if (invoice.payment_intent) {
				const { data } = await this.stripeService.stripe.charges.list({
					payment_intent: invoice.payment_intent as string,
					limit: 100,
				});
				charges = data;
			}
			(invoice as any).payment_methods = _.uniq(
				charges.map(
					(charge) => charge?.payment_method_details?.card?.brand || charge.payment_method_details?.type,
				),
			);
		}

		const subscriptions = result.data?.map((invoice) => invoice.subscription)?.filter(Boolean);

		const licenses = await this.licenseService.find(
			{
				$or: [{ subscriptionId: { $in: subscriptions } }, { currentSubscriptionId: { $in: subscriptions } }],
			},
			{ fields: ['subscriptionId', 'currentSubscriptionId', 'listing', 'createdAt'] },
		);

		const listingIdsMap = new Map<string, string[]>();
		for (const license of licenses) {
			if (license.currentSubscriptionId && license.listing) {
				const key = license.currentSubscriptionId;
				if (listingIdsMap.has(key)) {
					listingIdsMap.set(key, [...listingIdsMap.get(key), license.listing?.toString()]);
				} else {
					listingIdsMap.set(key, [license.listing?.toString()]);
				}
			}
			if (license.subscriptionId && license.subscriptionId !== license.currentSubscriptionId && license.listing) {
				const key = license.subscriptionId;
				if (listingIdsMap.has(key)) {
					listingIdsMap.set(key, [...listingIdsMap.get(key), license.listing?.toString()]);
				} else {
					listingIdsMap.set(key, [license.listing?.toString()]);
				}
			}
		}
		for (const invoice of result.data) {
			(invoice as any).listingIds = listingIdsMap.get(invoice.subscription as string);
		}
		if (filter.where?.listing) {
			result.data = result.data.filter((invoice) => (invoice as any).listingIds?.includes(filter.where.listing));
		}
		return result;
	}

	async downloadInvoicesCsv(filter: FilterInvoiceDto): Promise<PassThrough> {
		// Create a base filter without pagination for counting

		filter.limit = 50;

		// Create CSV formatter stream
		const csvStream = csv.format({
			headers: [
				'Listing IDs',
				'Invoice Number',
				'Date',
				'Billing Email',
				'Subscription ID',
				'Payment Amount',
				'Payment Type',
				'Invoice Status',
			],
		});

		// Create a PassThrough stream to pipe the CSV data
		const passThrough = new PassThrough();

		// Pipe the CSV formatter to the PassThrough stream
		csvStream.pipe(passThrough);

		let processed = 0;
		let completed = false;

		// Function to process batches
		const processBatch = async () => {
			if (completed) {
				// All batches processed, end the stream
				csvStream.end();
				return;
			}

			// Create batch filter with pagination

			try {
				// Get batch of listings

				const result = await this.listInvoices(filter);

				this.logger.log(`Processing batch: ${processed + 1} to ${processed + result.data.length}`);

				// Process each listing and write to CSV
				for (const invoice of result.data) {
					const row = {
						'Listing IDs': (invoice as any).listingIds,
						'Invoice Number': invoice.number,
						Date: new Date(invoice.created * 1000).toISOString().split('T')[0],
						'Billing Email': invoice.customer_email,
						'Subscription ID': invoice.subscription,
						'Payment Amount': `$${invoice.total / 100}`,
						'Payment Type': (invoice as any).payment_methods?.join(','),
						'Invoice Status': invoice.status,
					};
					csvStream.write(row);
				}

				// Update processed count
				processed += result.data.length;

				if (result.has_more) {
					filter.startingAfter = result.data[result.data.length - 1].id;
				} else {
					completed = true;
				}

				// Process next batch
				setImmediate(processBatch);
			} catch (error) {
				this.logger.error(`Error processing batch: ${error.message}`, error.stack);
				csvStream.end();
			}
		};

		// Start processing batches
		processBatch();

		return passThrough;
	}
}
