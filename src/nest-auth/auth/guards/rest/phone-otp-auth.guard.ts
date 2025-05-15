import { Injectable, CanActivate, ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';
import { Request } from '../../../common/types';
import { PhoneOTPStrategy } from '../../strategies/phone-otp.strategy';

@Injectable()
export class PhoneOTPGuard implements CanActivate {
	constructor(private readonly phoneOtpStrategy: PhoneOTPStrategy) {}

	async canActivate(context: ExecutionContext): Promise<boolean> {
		const request: Request = context.switchToHttp().getRequest();
		const { phone, token } = await request.body;

		if (!phone || !token) {
			throw new HttpException(
				{
					statusCode: 401,
					messageCode: 'PHONE_NUMBER_AND_OTP_ARE_REQUIRED',
					error: 'Phone and OTP are required',
				},
				HttpStatus.UNAUTHORIZED,
			);
		}

		const user = await this.phoneOtpStrategy.validate(phone, token);
		if (user) {
			request.body.user = user;
			return true;
		} else {
			return false;
		}
	}
}
