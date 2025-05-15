import { DynamicModule, forwardRef, Global, Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from '@/auth/auth.controller';
import { ConfigService } from '@nestjs/config';
import { UserService } from '@/user/user.service';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { NestAuthModule } from '@/nest-auth';
import { UserModule } from '@/user/user.module';
import { OTPModule } from './otp/otp.module';
import { EmailModule } from '@/email/email.module';
import { EmailService } from '@/email/email.service';
import { JwtOtpResendTokenStrategy } from '@/auth/strategies/jwt.otp-resend.strategy';
import { AuthService } from './auth.service';
import { SMSModule } from '@/sms/sms.module';
import { ProfileToUserService } from '@/user/profile-to-user.service';
import { BookingModule } from '@/booking/booking.module';

/**
 * Global authentication module that provides comprehensive authentication capabilities.
 * Integrates multiple authentication strategies including JWT, Google OAuth, and OTP.
 * Configures NestAuthModule with custom services and strategies while exposing
 * authentication endpoints through AuthController. Marked as @Global to make
 * authentication services available throughout the application.
 */
@Global()
@Module({
	imports: [
		UserModule,
		PassportModule,
		JwtModule.registerAsync({
			inject: [ConfigService],
			useFactory: (config: ConfigService) => ({
				secret: config.get<string>('JWT_SECRET'),
				signOptions: {
					expiresIn: config.get<number>('ACCESS_TOKEN_EXPIRY'),
				},
			}),
		}),
		NestAuthModule.forRootAsync(NestAuthModule, {
			imports: [UserModule, EmailModule],
			inject: [ConfigService, UserService, EmailService, ProfileToUserService],
			useFactory: (
				configService: ConfigService,
				userService: UserService,
				emailService: EmailService,
				profileToUserService: ProfileToUserService,
			) => {
				return {
					userService,
					jwtService: new JwtService({
						secret: configService.get<string>('JWT_SECRET'),
					}),
					profileToUserService,
					strategies: {
						local: {},
						jwt: {
							secret: configService.get<string>('JWT_SECRET'),
							refreshTokenExp: configService.get<string>('REFRESH_TOKEN_EXPIRY'),
							accessTokenExp: configService.get<number>('ACCESS_TOKEN_EXPIRY'),
						},
						google: {
							clientID: configService.get('GOOGLE_CLIENT_ID'),
							clientSecret: configService.get('GOOGLE_CLIENT_SECRET'),
							callbackURL: configService.get('GOOGLE_CALLBACK_URL'),
						},
						googleOneTap: {
							clientID: configService.get('GOOGLE_CLIENT_ID'),
							clientSecret: configService.get('GOOGLE_CLIENT_SECRET'),
							callbackURL: configService.get('GOOGLE_CALLBACK_URL'),
						},
					},
					sendVerificationEmailOnSignUp: false,
					emailService,
				};
			},
		}) as DynamicModule,
		forwardRef(() => OTPModule),
		EmailModule,
		SMSModule,
		forwardRef(() => BookingModule),
	],
	providers: [
		AuthService,
		{
			provide: JwtService,
			inject: [ConfigService],
			useFactory: (configService: ConfigService) =>
				new JwtService({
					secret: configService.get<string>('JWT_SECRET'),
				}),
		},
		{
			provide: JwtOtpResendTokenStrategy,
			inject: [ConfigService],
			useFactory: (configService: ConfigService) =>
				new JwtOtpResendTokenStrategy({
					secret: configService.get<string>('JWT_SECRET'),
				}),
		},
	],
	controllers: [AuthController],
	exports: [NestAuthModule, JwtModule, AuthService],
})
export class AuthModule {}
