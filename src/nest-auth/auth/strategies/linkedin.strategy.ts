import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-linkedin-oauth2';
import { Injectable } from '@nestjs/common';
import { NestAuthService } from '../services/auth.service';
import { LinkedInStrategyOptions } from '../auth.options';

@Injectable()
export class LinkedInOauthStrategy extends PassportStrategy(Strategy, 'linkedin') {
	constructor(
		private readonly nestAuthService: NestAuthService,
		private readonly options: LinkedInStrategyOptions,
	) {
		super({
			clientID: options.clientID,
			clientSecret: options.clientSecret,
			callbackURL: options.callbackURL,
			scope: options.scope ?? ['r_emailaddress', 'r_liteprofile'],
			state: true,
		});
	}

	async validate(accessToken: string, refreshToken: string, profile: Profile) {
		return this.nestAuthService.validateOauth(accessToken, refreshToken, profile);
	}
}
