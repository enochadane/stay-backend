import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-instagram';
import { Injectable } from '@nestjs/common';
import { NestAuthService } from '../services/auth.service';
import { InstagramStrategyOptions } from '../auth.options';

@Injectable()
export class InstagramOauthStrategy extends PassportStrategy(Strategy, 'instagram') {
	constructor(
		private readonly nestAuthService: NestAuthService,
		private readonly options: InstagramStrategyOptions,
	) {
		super({
			clientID: options.clientID,
			clientSecret: options.clientSecret,
			callbackURL: options.callbackURL,
			scope: options.scope ?? ['user_profile'],
		});
	}

	async validate(accessToken: string, refreshToken: string, profile: Profile) {
		return this.nestAuthService.validateOauth(accessToken, refreshToken, profile);
	}
}
