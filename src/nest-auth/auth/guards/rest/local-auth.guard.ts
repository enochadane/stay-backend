import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class LocalAuthGuard extends AuthGuard('local') {
	handleRequest(err, user, info, context, status) {
		if (err || !user) {
			throw err || new HttpException(info, status || HttpStatus.UNAUTHORIZED);
		}
		return user;
	}
}
