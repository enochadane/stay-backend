import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-google-oauth20';
import { Inject, Injectable } from '@nestjs/common';
import { NestAuthService } from '../services/auth.service';
import { GoogleStrategyOptions } from '../auth.options';
import { NEST_AUTH_GOOGLE_OPTIONS } from '../auth.constants';

@Injectable()
export class GoogleOauthStrategy extends PassportStrategy(Strategy, 'google') {
	constructor(
		private readonly nestAuthService: NestAuthService,
		@Inject(NEST_AUTH_GOOGLE_OPTIONS)
		private readonly options: GoogleStrategyOptions,
	) {
		super({
			clientID: options.clientID,
			clientSecret: options.clientSecret,
			callbackURL: options.callbackURL,
			scope: options.scope ?? ['email', 'profile'],
		});
	}

	async validate(accessToken: string, refreshToken: string, profile: Profile) {
		return this.nestAuthService.validateOauth(accessToken, refreshToken, profile);
	}
}
