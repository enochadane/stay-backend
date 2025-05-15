import { Module } from '@nestjs/common';
import { createConfigurableDynamicRootModule } from '@golevelup/nestjs-modules';
import { MongooseModule } from '@nestjs/mongoose';
import { PhoneOTPRepository } from './phone-otp.repository';
import { PhoneOTP, PhoneOTPSchema } from './phone-otp.schema';
import { PhoneOTPService } from './phone-otp.service';

import { PHONE_OTP_MODULE_OPTIONS, PHONE_OTP_SMS_SERVICE, PHONE_OTP_USER_SERVICE } from './phone-otp.constants';
import { PhoneOTPModuleOptions } from './phone-otp.options';

@Module({
	imports: [MongooseModule.forFeature([{ name: PhoneOTP.name, schema: PhoneOTPSchema }])],
	providers: [PhoneOTPService, PhoneOTPRepository],
	exports: [PhoneOTPService],
})
export class PhoneOTPModule extends createConfigurableDynamicRootModule<PhoneOTPModule, PhoneOTPModuleOptions>(
	PHONE_OTP_MODULE_OPTIONS,
	{
		providers: [
			{
				provide: PHONE_OTP_USER_SERVICE,
				inject: [PHONE_OTP_MODULE_OPTIONS],
				useFactory: (options: PhoneOTPModuleOptions) => options.userService,
			},
			{
				provide: PHONE_OTP_SMS_SERVICE,
				inject: [PHONE_OTP_MODULE_OPTIONS],
				useFactory: (options: PhoneOTPModuleOptions) => options.smsService,
			},
		],
	},
) {}
