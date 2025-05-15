import { UserService } from 'src/user/user.service';
import { SmsService } from './sms.service';

export interface PhoneOTPModuleOptions {
	userService: UserService;
	smsService: SmsService;
	dummyOTP: string;
	dummyPhoneRegex: string;
	sentUniversalOTP: boolean;
	defaultCountryCode?: string;
	defaultCountryCodeText?: string;
	resendReqWaiting?: number;
	maxFailedAttempts?: number;
	failedAttemptsTimeout?: number;
	digits?: number;
	expiry?: number;
	timeForSameOtp?: number;
	payloadFields?: string[];
}
