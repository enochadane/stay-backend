import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { PayloadType } from '@/nest-auth/auth/payload.type';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
	optional: boolean;
	constructor(optional = false) {
		super({ property: 'jwtPayload' });
		this.optional = optional;
	}

	handleRequest(err, jwtPayload, info, context, status) {
		if (!this.optional && (err || !jwtPayload)) {
			throw err || new HttpException(info, status || HttpStatus.UNAUTHORIZED);
		}
		if (!this.optional && jwtPayload.type !== PayloadType.ACCESS_TOKEN) {
			throw new HttpException(
				{
					statusCode: 401,
					messageCode: 'JWT_TOKEN_ERROR',
					error: 'Invalid access token',
				},
				HttpStatus.UNAUTHORIZED,
			);
		}
		return jwtPayload;
	}
}
