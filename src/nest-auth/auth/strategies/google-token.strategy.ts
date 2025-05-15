import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-google-token';
import { Injectable } from '@nestjs/common';
import { NestAuthService } from '../services/auth.service';
import { GoogleTokenStrategyOptions } from '../auth.options';

// https://developers.google.com/identity/protocols/oauth2/javascript-implicit-flow
@Injectable()
export class GoogleTokenOauthStrategy extends PassportStrategy(Strategy, 'google-token') {
	constructor(
		private readonly nestAuthService: NestAuthService,
		private readonly options: GoogleTokenStrategyOptions,
	) {
		super({
			clientID: options.clientID,
			clientSecret: options.clientSecret,
		});
	}

	async validate(accessToken: string, refreshToken: string, profile: Profile) {
		return this.nestAuthService.validateOauth(accessToken, refreshToken, profile);
	}
}
