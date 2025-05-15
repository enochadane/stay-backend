import { UserRole } from '@/user/user.schema';
import { ForbiddenException, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { PayloadType } from '@/nest-auth';

/**
 * Guard for protecting routes that require admin-level access.
 * This class implements the necessary logic to verify whether the
 * current user has the appropriate permissions to access admin routes.
 * It ensures that only authorized users can perform sensitive operations,
 * promoting security and integrity within the application.
 */

@Injectable()
export class AdminGuard extends AuthGuard('jwt') {
	constructor() {
		super({ property: 'jwtPayload' });
	}

	handleRequest(err, jwtPayload, info, context, status) {
		if (err || !jwtPayload) {
			throw err || new HttpException(info, status || HttpStatus.UNAUTHORIZED);
		}
		if (jwtPayload.type !== PayloadType.ACCESS_TOKEN) {
			throw new HttpException(
				{
					statusCode: 401,
					messageCode: 'JWT_TOKEN_ERROR',
					error: 'Invalid token. Required access token.',
				},
				HttpStatus.UNAUTHORIZED,
			);
		}
		if (jwtPayload.role !== UserRole.ADMIN) {
			throw new ForbiddenException('You do not have permission to access this resource');
		}
		return jwtPayload;
	}
}
