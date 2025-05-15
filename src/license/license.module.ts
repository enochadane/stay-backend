import { forwardRef, Module } from '@nestjs/common';
import { LicenseController } from './license.controller';
import { LicenseService } from './license.service';
import { PaymentModule } from '@/payment/payment.module';
import { License, LicenseSchema } from './license.schema';
import { MongooseModule } from '@nestjs/mongoose';
import { OTPModule } from '@/auth/otp/otp.module';
import { UserModule } from '@/user/user.module';
import { ListingModule } from '@/inventory/listing/listing.module';
import { EmailModule } from '@/email/email.module';

/**
 * Module for managing license functionalities within the application.
 * This module encapsulates all components, services, and controllers related
 * to license management, providing a cohesive structure for handling license data.
 * It promotes modularity and separation of concerns, ensuring that license-related
 * operations are efficiently managed and easily maintainable.
 */
@Module({
	imports: [
		MongooseModule.forFeature([{ name: License.name, schema: LicenseSchema }]),
		forwardRef(() => PaymentModule),
		OTPModule,
		UserModule,
		forwardRef(() => ListingModule),
		EmailModule,
	],
	controllers: [LicenseController],
	providers: [LicenseService],
	exports: [LicenseService],
})
export class LicenseModule {}
