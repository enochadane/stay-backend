import { Inject, Injectable } from '@nestjs/common';
import Stripe from 'stripe';
import { MODULE_OPTIONS_TOKEN } from './stripe.module-definition';
import { StripeModuleOptions } from './stripe-options.interface';

/**
 * Service class for Stripe integration.
 * Provides a configured Stripe client instance for
 * interacting with the Stripe API. Manages API key
 * configuration and client options while exposing
 * the Stripe SDK functionality to the application.
 */
@Injectable()
export class StripeService {
	public readonly stripe: Stripe;
	constructor(@Inject(MODULE_OPTIONS_TOKEN) private options: StripeModuleOptions) {
		this.stripe = new Stripe(this.options.apiKey, this.options.options);
	}
}
