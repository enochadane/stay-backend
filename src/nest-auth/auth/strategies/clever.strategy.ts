import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'clever-passport';
import { Injectable } from '@nestjs/common';
import { NestAuthService } from '../services/auth.service';
import { CleverStrategyOptions } from '../auth.options';

@Injectable()
export class CleverOauthStrategy extends PassportStrategy(Strategy, 'clever') {
	constructor(
		private readonly nestAuthService: NestAuthService,
		private readonly options: CleverStrategyOptions,
	) {
		super({
			clientID: options.clientID,
			clientSecret: options.clientSecret,
			callbackURL: options.callbackURL,
			passReqToCallback: Boolean(options.passReqToCallback),
		});
	}

	async validate(req: any, accessToken: string, refreshToken: string, profile: Profile) {
		return this.nestAuthService.validateOauth(accessToken, refreshToken, profile);
	}
}
