import { forwardRef, Module } from '@nestjs/common';
import { OTP, OTPSchema } from './otp.schema';
import { MongooseModule } from '@nestjs/mongoose';
import { OTPService } from './otp.service';
import { UserModule } from '@/user/user.module';
import { EmailModule } from '@/email/email.module';
import { SMSModule } from '@/sms/sms.module';
import { AuthModule } from '../auth.module';

/**
 * Module for managing One-Time Password (OTP) functionalities within the application.
 * This module encapsulates all components, services, and controllers related to OTP
 * generation, verification, and management. It promotes modularity and separation of
 * concerns, ensuring that OTP-related operations are efficiently handled and easily maintainable.
 */
@Module({
	imports: [
		MongooseModule.forFeature([{ name: OTP.name, schema: OTPSchema }]),
		UserModule,
		EmailModule,
		SMSModule,
		forwardRef(() => AuthModule),
	],
	providers: [OTPService],
	exports: [OTPService],
})
export class OTPModule {}
