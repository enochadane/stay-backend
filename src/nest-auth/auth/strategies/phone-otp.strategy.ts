import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { Phone, User } from '../../user/user.schema';

import { PhoneOTPService } from '../phone_otp/phone-otp.service';

@Injectable()
export class PhoneOTPStrategy {
	constructor(private readonly phoneOtpService: PhoneOTPService) {}

	async validate(phone: Phone, otp: string): Promise<User> {
		const user = await this.phoneOtpService.validate(phone, otp);
		if (!user) {
			throw new HttpException(
				{
					statusCode: 400,
					messageCode: 'INVALID_OTP',
					error: 'Verification code is invalid',
				},
				HttpStatus.BAD_REQUEST,
			);
		}
		return user;
	}
}
