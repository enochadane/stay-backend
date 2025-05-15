import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-facebook';
import { Injectable } from '@nestjs/common';
import { NestAuthService } from '../services/auth.service';
import { FacebookStrategyOptions } from '../auth.options';

@Injectable()
export class FacebookOauthStrategy extends PassportStrategy(Strategy, 'facebook') {
	constructor(
		private readonly nestAuthService: NestAuthService,
		private readonly options: FacebookStrategyOptions,
	) {
		super({
			clientID: options.clientID,
			clientSecret: options.clientSecret,
			callbackURL: options.callbackURL,
			scope: options.scope ?? ['email', 'profile'],
			profileFields: options.profileFields ?? ['id', 'email', 'name', 'picture'],
		});
	}

	async validate(accessToken: string, refreshToken: string, profile: Profile) {
		return this.nestAuthService.validateOauth(accessToken, refreshToken, profile);
	}
}
