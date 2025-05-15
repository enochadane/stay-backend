import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-twitter';
import { Injectable } from '@nestjs/common';
import { NestAuthService } from '../services/auth.service';
import { TwitterStrategyOptions } from '../auth.options';

// Passport strategy for authenticating with Twitter using the OAuth 1.0a API.
@Injectable()
export class TwitterOauthStrategy extends PassportStrategy(Strategy, 'twitter') {
	constructor(
		private readonly nestAuthService: NestAuthService,
		private readonly options: TwitterStrategyOptions,
	) {
		super({
			consumerKey: options.clientID,
			consumerSecret: options.clientSecret,
			callbackURL: options.callbackURL,
		});
	}

	async validate(accessToken: string, refreshToken: string, profile: Profile) {
		return this.nestAuthService.validateOauth(accessToken, refreshToken, profile);
	}
}
