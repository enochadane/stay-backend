import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Guard for managing access to two-factor authentication (2FA) resend operations.
 * This class implements the logic to verify whether the current user is eligible
 * to request a resend of the 2FA code. It ensures that users can only resend codes
 * under appropriate conditions, enhancing security and user experience.
 */
@Injectable()
export class Jwt2FAResendGuard extends AuthGuard('jwt-otp-resend-token') {
	constructor() {
		super({ property: 'jwtPayload' });
	}

	handleRequest(err, jwtPayload, info, context, status) {
		if (err || !jwtPayload) {
			throw err || new HttpException(info, status || HttpStatus.UNAUTHORIZED);
		}
		if (jwtPayload.type !== '2FA_RESEND') {
			throw new HttpException(
				{
					statusCode: 401,
					messageCode: 'JWT_TOKEN_ERROR',
					error: 'Invalid two factor authentication resend token',
				},
				HttpStatus.UNAUTHORIZED,
			);
		}
		return jwtPayload;
	}
}
