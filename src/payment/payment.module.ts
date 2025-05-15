import { Module, forwardRef } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { StripeModule } from './stripe/stripe.module';
import { MongooseModule } from '@nestjs/mongoose';
import { PaymentCustomer, PaymentCustomerSchema } from './customer/customer.schema';
import { CustomerService } from './customer/customer.service';
import { V3Module } from '@/v3/v3.module';
import { PaymentService } from './service/payment.service';
import { PaymentController } from './controller/payment.controller';
import { BookingModule } from '@/booking/booking.module';
import { GuestModule } from '@/guest/guest.module';
import { UserModule } from '@/user/user.module';
import { BookingPaymentService } from './service/booking-payment.service';
import { PaymentWebhookService } from './service/payment-webhook.service';
import { SubscriptionService } from './service/subscription.service';
import { ListingModule } from '@/inventory/listing/listing.module';
import { SubscriptionController } from './controller/subscription.controller';
import { PaymentWebhookController } from './controller/payment-webhook.controller';
import { ReferralModule } from '@/referral/referral.module';
import { OTPModule } from '@/auth/otp/otp.module';
import { LicenseModule } from '@/license/license.module';

/**
 * Module responsible for managing payment processing functionality.
 * Provides services for handling transactions, payment gateways, and
 * integrating with external payment services.
 */
@Module({
	imports: [
		MongooseModule.forFeature([{ name: PaymentCustomer.name, schema: PaymentCustomerSchema }]),
		StripeModule.forRootAsync({
			inject: [ConfigService],
			useFactory: (configService: ConfigService) => ({
				apiKey: configService.get<string>('STRIPE_SECRET_KEY'),
				options: {},
			}),
		}),
		V3Module,
		forwardRef(() => BookingModule),
		GuestModule,
		UserModule,
		forwardRef(() => ListingModule),
		LicenseModule,
		ReferralModule,
		OTPModule,
	],
	controllers: [PaymentController, SubscriptionController, PaymentWebhookController],
	providers: [CustomerService, PaymentService, BookingPaymentService, SubscriptionService, PaymentWebhookService],
	exports: [PaymentService, BookingPaymentService, SubscriptionService],
})
export class PaymentModule {}
