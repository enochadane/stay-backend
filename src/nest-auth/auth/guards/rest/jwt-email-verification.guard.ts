import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { PayloadType } from '@/nest-auth/auth/payload.type';

@Injectable()
export class JwtEmailVerificationGuard extends AuthGuard('jwt') {
	constructor() {
		super({ property: 'jwtPayload' });
	}

	handleRequest(err, jwtPayload, info, context, status) {
		if (err || !jwtPayload) {
			throw err || new HttpException(info, status || HttpStatus.UNAUTHORIZED);
		}
		if (jwtPayload.type !== PayloadType.VERIFY_EMAIL) {
			throw new HttpException(
				{
					statusCode: 401,
					messageCode: 'JWT_TOKEN_ERROR',
					error: 'jwt verifyEmail invalid',
				},
				HttpStatus.UNAUTHORIZED,
			);
		}
		return jwtPayload;
	}
}
