import { Phone } from '../../user/user.schema';

export interface PhoneOtpOptions {
	phone: Phone;
	token: string;
}

export type SmsOptions = PhoneOtpOptions;

export interface SmsService {
	send(options: SmsOptions): Promise<any>;
}
