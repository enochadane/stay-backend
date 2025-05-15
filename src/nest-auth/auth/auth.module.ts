import { Module } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { NestAuthService } from './services/auth.service';
import { UserIdentityModule } from './user_identity/user-identity.module';
import { GoogleOauthStrategy } from './strategies/google.strategy';
import { JwtStrategy } from './strategies/jwt.strategy';
import { LocalStrategy } from './strategies/local.strategy';
import { FacebookOauthStrategy } from './strategies/facebook.strategy';
import { CleverOauthStrategy } from './strategies/clever.strategy';
import { InstagramOauthStrategy } from './strategies/instagram.strategy';
import { LinkedInOauthStrategy } from './strategies/linkedin.strategy';
import { TwitterOauthStrategy } from './strategies/twitter.strategy';
import { GoogleTokenOauthStrategy } from './strategies/google-token.strategy';
import { NestAuthModuleOptions } from './auth.options';
import {
	NEST_AUTH_EMAIL_SERVICE,
	NEST_AUTH_JWT_SERVICE,
	NEST_AUTH_MODULE_OPTIONS,
	NEST_AUTH_USER_SERVICE,
	NEST_AUTH_PROFILE_TO_USER_SERVICE,
} from './auth.constants';
import { createConfigurableDynamicRootModule } from '@golevelup/nestjs-modules';
import { JwtRefreshTokenStrategy } from './strategies/jwt.refreshToken.strategy';
import { GoogleOneTapStrategy } from './strategies/google-one-tap.strategy';

const STRATEGIES = {
	local: LocalStrategy,
	google: GoogleOauthStrategy,
	googleToken: GoogleTokenOauthStrategy,
	googleOneTap: GoogleOneTapStrategy,
	facebook: FacebookOauthStrategy,
	linkedIn: LinkedInOauthStrategy,
	instagram: InstagramOauthStrategy,
	twitter: TwitterOauthStrategy,
	refreshToken: JwtRefreshTokenStrategy,
	clever: CleverOauthStrategy,
};
@Module({
	providers: [NestAuthService],
	imports: [UserIdentityModule, PassportModule],
	exports: [NestAuthService],
})
export class NestAuthModule extends createConfigurableDynamicRootModule<NestAuthModule, NestAuthModuleOptions>(
	NEST_AUTH_MODULE_OPTIONS,
	{
		providers: [
			...Object.keys(STRATEGIES).map((strategyName) => ({
				provide: STRATEGIES[strategyName],
				inject: [NestAuthService, NEST_AUTH_MODULE_OPTIONS],
				useFactory: (nestAuthService: NestAuthService, options: NestAuthModuleOptions) => {
					return (
						options.strategies[strategyName] &&
						new STRATEGIES[strategyName](nestAuthService, options.strategies[strategyName])
					);
				},
			})),
			{
				provide: JwtStrategy,
				inject: [NEST_AUTH_JWT_SERVICE, NestAuthService, NEST_AUTH_MODULE_OPTIONS],
				useFactory: (
					jwtService: JwtService,
					nestAuthService: NestAuthService,
					options: NestAuthModuleOptions,
				) => {
					return (
						options.strategies.jwt && new JwtStrategy(jwtService, nestAuthService, options.strategies.jwt)
					);
				},
			},
			{
				provide: NEST_AUTH_USER_SERVICE,
				inject: [NEST_AUTH_MODULE_OPTIONS],
				useFactory: (options: NestAuthModuleOptions) => options.userService,
			},
			{
				provide: NEST_AUTH_JWT_SERVICE,
				inject: [NEST_AUTH_MODULE_OPTIONS],
				useFactory: (options: NestAuthModuleOptions) => options.jwtService,
			},
			{
				provide: NEST_AUTH_EMAIL_SERVICE,
				inject: [NEST_AUTH_MODULE_OPTIONS],
				useFactory: (options: NestAuthModuleOptions) => options.emailService,
			},
			{
				provide: NEST_AUTH_PROFILE_TO_USER_SERVICE,
				inject: [NEST_AUTH_MODULE_OPTIONS],
				useFactory: (options: NestAuthModuleOptions) => options.profileToUserService,
			},
			{
				provide: JwtRefreshTokenStrategy,
				inject: [NEST_AUTH_MODULE_OPTIONS],
				useFactory: (options: NestAuthModuleOptions) => {
					return options.strategies.jwt && new JwtRefreshTokenStrategy(options.strategies.jwt);
				},
			},
		],
		exports: [NestAuthService],
	},
) {}
