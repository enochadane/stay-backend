import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';
import { Request } from 'express';
import { JwtStrategyOptions } from '../auth.options';

@Injectable()
export class JwtRefreshTokenStrategy extends PassportStrategy(Strategy, 'jwt-refresh-token') {
	constructor(private readonly options: JwtStrategyOptions) {
		super({
			jwtFromRequest: (req: Request) => {
				return (
					req?.query?.refreshToken ||
					ExtractJwt.fromAuthHeaderAsBearerToken()(req) ||
					req?.cookies?.refreshToken
				);
			},
			ignoreExpiration: false,
			secretOrKey: options.secret,
		});
	}

	async validate(payload: any) {
		return payload;
	}
}
