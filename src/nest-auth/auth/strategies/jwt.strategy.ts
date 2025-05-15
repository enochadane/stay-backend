import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';
import { Request } from 'express';
import { JwtService } from '@nestjs/jwt';
import { NestAuthService } from '../services/auth.service';
import { JwtStrategyOptions } from '../auth.options';
import { PayloadType } from '../../auth/payload.type';

export const jwtFromRequest = (req: Request) => {
	return req?.query?.access_token || ExtractJwt.fromAuthHeaderAsBearerToken()(req) || req?.cookies?.access_token;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
	constructor(
		private readonly jwtService: JwtService,
		private readonly nestAuthService: NestAuthService,
		private readonly options: JwtStrategyOptions,
	) {
		super({
			jwtFromRequest,
			ignoreExpiration: false,
			secretOrKeyProvider: async (req: Request, jwtToken: string, done) => {
				const decodedToken: any = this.jwtService.decode(jwtToken);

				if (decodedToken && decodedToken.type === PayloadType.RESET_PASSWORD) {
					const user = await this.nestAuthService.getUserFromJwt(decodedToken);
					const secret = await this.nestAuthService.generateUserJwtResetPasswordSecret(user);

					return done(null, secret);
				}
				return done(null, options.secret);
			},
		});
	}

	async validate(payload: any) {
		return payload;
	}
}
