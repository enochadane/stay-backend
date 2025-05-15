import { Strategy } from 'passport-local';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { NestAuthService } from '../services/auth.service';
import { User } from '../../user/user.schema';
import { LocalStrategyOptions } from '../auth.options';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
	constructor(
		private nestAuthService: NestAuthService,
		options: LocalStrategyOptions,
	) {
		super({ usernameField: options.usernameField ?? 'email' });
	}

	async validate(email: string, password: string): Promise<User> {
		const user = await this.nestAuthService.validateLocal(email, password);
		if (!user) {
			throw new UnauthorizedException();
		}
		return user;
	}
}
