import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';
import { Request } from 'express';

/**
 * Strategy for handling JWT authentication during OTP resend operations.
 * This class implements the necessary logic to validate JWT tokens and
 * ensure that only authorized users can request OTP resends. It promotes
 * security and integrity within the application by enforcing proper authentication.
 */
@Injectable()
export class JwtOtpResendTokenStrategy extends PassportStrategy(Strategy, 'jwt-otp-resend-token') {
	constructor(private readonly options: { secret: string }) {
		super({
			jwtFromRequest: (req: Request) => {
				return (
					req?.query?.otpResendToken ||
					ExtractJwt.fromAuthHeaderAsBearerToken()(req) ||
					req?.cookies?.otpResendToken
				);
			},
			ignoreExpiration: false,
			secretOrKey: options.secret,
		});
	}

	async validate(payload: any) {
		return payload;
	}
}
