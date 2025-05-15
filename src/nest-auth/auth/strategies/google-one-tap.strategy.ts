import { PassportStrategy } from '@nestjs/passport';
import { GoogleOneTapStrategy as Strategy } from 'passport-google-one-tap';
import { Injectable } from '@nestjs/common';
import { NestAuthService } from '../services/auth.service';
import { GoogleTokenStrategyOptions } from '../auth.options';
import { Profile } from 'passport';

// https://developers.google.com/identity/protocols/oauth2/javascript-implicit-flow
@Injectable()
export class GoogleOneTapStrategy extends PassportStrategy(Strategy, 'google-one-tap') {
	constructor(
		private readonly nestAuthService: NestAuthService,
		private readonly options: GoogleTokenStrategyOptions,
	) {
		super({
			clientID: options.clientID,
			clientSecret: options.clientSecret,
			verifyCsrfToken: false,
		} as ConstructorParameters<typeof Strategy>[0]);
	}

	async validate(profile: Profile) {
		return this.nestAuthService.validateOauth(null, null, profile);
	}
}
