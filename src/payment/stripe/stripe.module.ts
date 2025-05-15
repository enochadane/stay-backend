import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ConfigurableModuleClass } from './stripe.module-definition';
import { StripeService } from './stripe.service';

/**
 * Module that handles Stripe payment integration.
 * Extends the ConfigurableModuleClass to provide Stripe payment
 * processing capabilities. Configures Stripe services and exposes
 * them to other modules for payment processing functionality.
 */
@Module({
	providers: [StripeService],
	exports: [StripeService],
	imports: [ConfigModule],
})
export class StripeModule extends ConfigurableModuleClass {}
