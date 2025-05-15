import { MiddlewareConsumer, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ConfigurationSchema } from './config/configuration';
import { DatabaseModule } from './database/database.module';
import { InventoryModule } from './inventory/inventory.module';
import { ScheduleModule } from '@nestjs/schedule';
import { PaymentModule } from './payment/payment.module';
import { V3Module } from './v3/v3.module';
import { BookingModule } from './booking/booking.module';
import { QuoteModule } from './quote/quote.module';
import { EmailModule } from './email/email.module';
import { ReqLogMiddleware } from './middlewares/req-log.middleware';
import { GuestModule } from './guest/guest.module';
import { JwtModule } from '@nestjs/jwt';
import { MigrationModule } from './migration/migration.module';
import { ConstantModule } from './constants/constant.module';
import { SyncCalendarModule } from './sync_calendar/sync-calendar.module';
import { UserModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';
import { SMSModule } from './sms/sms.module';
import { KlaviyoModule } from './klaviyo/klaviyo.module';
import { FileModule } from './file/file.module';
import { RedirectToSessionMiddleware } from './auth/redirect-to-session.middleware';
import { ReviewModule } from './review/review.module';
import { InquiryModule } from './inquiry/inquiry.module';
import { FeedModule } from './feed/feed.module';
import { PropertyManagerRequestModule } from './property_manager_request/property-manager-request.module';
import { ReferralCodeModule } from './referral_code/referral-code.module';
import { ReferralModule } from './referral/referral.module';
import { ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerStorageRedisService } from '@nest-lab/throttler-storage-redis';
import { PictureModule } from './picture/picture.module';
import { AggregatorManagerModule } from './aggregator_manager/aggregator-manager.module';
import { LicenseModule } from './license/license.module';
import { WishListModule } from './wish_list/wish-list.module';
import { PropertyInfoCaptureModule } from './property_info_capture/property-info-capture.module';
import { MarketingDMAModule } from './marketing_dma/marketing-dma.module';
import { CustomThrottlerGuard } from './guards/custom-throttler.guard';

/**
 * Main application module that imports and configures all feature modules.
 * This is the root module of the StayInc backend application, responsible for
 * integrating all components including authentication, booking management,
 * user management, and third-party service integrations.
 */
@Module({
	imports: [
		// NestLoggerModule,
		ConfigModule.forRoot({
			isGlobal: true,
			validationSchema: ConfigurationSchema,
			validationOptions: {
				abortEarly: true,
			},
		}),
		ScheduleModule.forRoot(),
		JwtModule.register({ global: true }),
		DatabaseModule,
		InventoryModule,
		MigrationModule,
		EmailModule,
		QuoteModule,
		BookingModule,
		PaymentModule,
		V3Module,
		GuestModule,
		ConstantModule,
		SyncCalendarModule,
		UserModule,
		AuthModule,
		SMSModule,
		FileModule,
		KlaviyoModule,
		ReviewModule,
		InquiryModule,
		FeedModule,
		PropertyManagerRequestModule,
		ReferralModule,
		ReferralCodeModule,
		PictureModule,
		LicenseModule,
		ThrottlerModule.forRoot({
			throttlers: [{ limit: 10, ttl: 5000 }],
			storage:
				process.env.ENVIRONMENT === 'local'
					? undefined
					: new ThrottlerStorageRedisService({
							host: process.env.REDIS_HOST || 'redis',
						}),
		}),
		AggregatorManagerModule,
		WishListModule,
		PropertyInfoCaptureModule,
		MarketingDMAModule,
	],
	providers: [
		{
			provide: APP_GUARD,
			useClass: CustomThrottlerGuard,
		},
	],
})
export class AppModule {
	configure(consumer: MiddlewareConsumer): void {
		consumer.apply(ReqLogMiddleware).forRoutes('*path');
		consumer.apply(RedirectToSessionMiddleware).forRoutes('/auth/google/login');
	}
}
