import { Injectable, NotFoundException, Optional, InternalServerErrorException, Inject } from '@nestjs/common';
import { UserService } from '@/nest-auth/user/user.service';
import { JwtService } from '@nestjs/jwt';
import { User } from '@/nest-auth/user/user.schema';
import { Profile } from 'passport';
import { v4 } from 'uuid';
import { UserIdentityService } from '@/nest-auth/auth/user_identity/user-identity.service';
import { EmailService } from '@/nest-auth/email';
import { SignUpDto } from '@/nest-auth/auth/dtos/signup.dto';
import { ConflictException } from '@nestjs/common';
import { omit } from 'lodash';
import { EmailVerificationDto } from '@/nest-auth/auth/dtos/email-verification.dto';
import { NestAuthModuleOptions } from '@/nest-auth/auth/auth.options';
import {
	NEST_AUTH_JWT_SERVICE,
	NEST_AUTH_EMAIL_SERVICE,
	NEST_AUTH_MODULE_OPTIONS,
	NEST_AUTH_USER_SERVICE,
	NEST_AUTH_PROFILE_TO_USER_SERVICE,
} from '@/nest-auth/auth/auth.constants';
import { JwtPayload, PayloadType as PAYLOAD_TYPE } from '@/nest-auth/auth/payload.type';
import { SignUpInterface } from '@/nest-auth/auth/interface/signUp.interface';
import { NestAuthProfileToUserService } from '@/nest-auth/auth/profile_to_user/profile-to-user.service';
export type Token = { accessToken: string; refreshToken: string };

@Injectable()
export class NestAuthService {
	constructor(
		@Inject(NEST_AUTH_USER_SERVICE)
		private readonly userService: UserService,
		private readonly userIdentityService: UserIdentityService,
		@Optional()
		@Inject(NEST_AUTH_JWT_SERVICE)
		private readonly jwtService: JwtService,
		@Optional()
		@Inject(NEST_AUTH_EMAIL_SERVICE)
		private readonly emailService: EmailService,
		@Optional()
		@Inject(NEST_AUTH_PROFILE_TO_USER_SERVICE)
		private readonly profileToUserService: NestAuthProfileToUserService,
		@Inject(NEST_AUTH_MODULE_OPTIONS)
		private readonly options: NestAuthModuleOptions,
	) {}

	/*
	 * Validates emailOrUsername/password and returns a user instance
	 */
	async validateLocal(emailOrUsername: string, plainPassword: string): Promise<User> {
		const user = await this.userService.findByEmailOrUsername(emailOrUsername);

		if (!user) return null;

		if (this.options.emailVerificationRequired && !user.emailVerified) return null;

		const isPasswordMatch = await this.userService.verifyPassword(user._id, plainPassword, user.password);
		if (!isPasswordMatch) {
			return null;
		}

		return user;
	}

	/*
	 * Generates a access jwt token for a user
	 */
	async generateAccessToken(user: User, extras?: Record<string, any>): Promise<string> {
		if (!this.jwtService) {
			throw new InternalServerErrorException('JWT service not configured');
		}
		const payload = {
			sub: user._id.toString(),
			type: PAYLOAD_TYPE.ACCESS_TOKEN,
			...extras,
		};
		return this.jwtService.sign(payload, {
			expiresIn: this.options.strategies.jwt.accessTokenExp,
		});
	}

	/*
	 * Generates a refresh jwt token for a user
	 */
	async generateRefreshToken(user: User): Promise<string> {
		if (!this.jwtService) {
			throw new InternalServerErrorException('JWT service not configured');
		}
		const payload = {
			sub: user._id.toString(),
			type: PAYLOAD_TYPE.REFRESH_TOKEN,
		};
		return this.jwtService.sign(payload, {
			expiresIn: this.options.strategies.jwt.refreshTokenExp,
		});
	}

	/*
	 * Generates a token for a user to send authorized requests to the apis
	 */
	async login(user: User, extras?: Record<string, any>): Promise<Token> {
		const accessToken = await this.generateAccessToken(user, extras);
		const refreshToken = await this.generateRefreshToken(user);
		return { accessToken, refreshToken };
	}

	/*
	 * Returns decoded jwt payload
	 */
	decodeToken(token: string): JwtPayload {
		return this.jwtService.decode(token) as JwtPayload;
	}

	/*
	 * Upsert and return a user instance from a passport profile
	 */
	async validateOauth(accessToken: string, refreshToken: string, profile: Profile, oauthUser?: User): Promise<User> {
		if (!oauthUser) {
			oauthUser = await this.profileToUser(profile);
		}

		let user = await this.userService.findByEmailOrUsername(oauthUser.email || oauthUser.username);

		if (user && !user.emailVerified) {
			await this.verifyEmail(user);
		}
		if (!user) {
			user = await this.userService.create(oauthUser);
		}

		const { id: providerId, provider } = profile;

		await this.userIdentityService.findOrCreate(
			{
				email: user.email,
				username: user.username,
				providerId,
				provider: provider,
			},
			{
				provider: provider,
				providerId,
				profile,
				credentials: { accessToken, refreshToken },
				email: user.email,
				username: user.username,
				userId: user._id,
			},
		);

		return user;
	}

	/*
	 * Transforms a passport profile to a user instance
	 */
	async profileToUser(profile: Profile): Promise<User> {
		if (this.profileToUserService) return this.profileToUserService.profileToUser(profile);

		const user: User = {} as User;

		user.fullName = profile.displayName || `${profile.name.givenName} ${profile.name.familyName}`;

		user.email = profile.emails[0].value;
		user.password = v4();
		user.emailVerified = true;
		return user;
	}

	/*
	 * Fetch a user instance from db by their jwt payload
	 */
	async getUserFromJwt(payload: { sub: string }): Promise<User> {
		const user = await this.userService.findById(payload.sub);
		return user;
	}

	/*
	 * Generate a token that can be used to create a email verification link
	 */
	async generateEmailVerificationToken(user: User): Promise<string> {
		if (!this.jwtService) {
			throw new InternalServerErrorException('JWT service not configured');
		}
		const payload = {
			sub: user._id.toString(),
			type: PAYLOAD_TYPE.VERIFY_EMAIL,
		};
		return this.jwtService.sign(payload, {
			expiresIn: '15m',
		});
	}

	/*
	 * Generate a link that can be used to verify the email address
	 */
	async generateEmailVerificationLink(emailVerificationDto: EmailVerificationDto): Promise<string> {
		const user = await this.userService.findByEmail(emailVerificationDto.email);
		if (!user) throw new NotFoundException('User not found');
		const token = await this.generateEmailVerificationToken(user);
		if (!this.options.emailVerificationApi) {
			throw new InternalServerErrorException('Email verification api not configured');
		}
		return `${this.options.emailVerificationApi}?access_token=${token}&verificationEmail=${
			emailVerificationDto.email
		}${emailVerificationDto.redirect ? `&redirect=${emailVerificationDto.redirect}` : ''}`;
	}

	/*
	 * Sends a email to the user with a link to verify the email address
	 */
	async sendVerificationEmail(emailVerificationDto: EmailVerificationDto): Promise<any> {
		if (!this.emailService) {
			throw new InternalServerErrorException('Email service not configured');
		}
		const emailVerificationLink = await this.generateEmailVerificationLink(emailVerificationDto);

		return this.emailService.send({
			type: 'VERIFICATION',
			email: emailVerificationDto.email,
			link: emailVerificationLink,
		});
	}

	/*
	 * Generate a jwt secret that can be used to reset the password of the user
	 */
	async generateUserJwtResetPasswordSecret(user: User): Promise<string> {
		if (user.password) {
			return user.password;
		}
		const tempPassword = Math.random().toString(36).slice(-8);
		await this.userService.updatePassword(user._id, tempPassword);
		const userWithPassword = await this.userService.findById(user._id);
		return userWithPassword.password;
	}

	/*
	 * Generate a jwt token that can be used create a reset password link
	 */
	async generateResetPasswordToken(user: User): Promise<string> {
		if (!this.jwtService) {
			throw new InternalServerErrorException('JWT service not configured');
		}
		const payload = {
			sub: user._id.toString(),
			type: PAYLOAD_TYPE.RESET_PASSWORD,
		};
		return this.jwtService.sign(payload, {
			expiresIn: '15m',
			secret: await this.generateUserJwtResetPasswordSecret(user),
		});
	}

	/*
	 * Generate a reset password link that can be used to reset the password of the user
	 */
	async generateResetPasswordLink(user: User, redirect?: string): Promise<string> {
		const token = await this.generateResetPasswordToken(user);
		return `${
			redirect || this.options.resetPasswordRedirect
		}?access_token=${token}&resetPasswordEmail=${user.email}`;
	}

	/*
	 * Sends a email to the user with a link to reset the password
	 */
	async sendResetPasswordEmail(user: User, redirect?: string): Promise<any> {
		if (!this.emailService) {
			throw new InternalServerErrorException('Email service not configured');
		}

		const resetPasswordLink = await this.generateResetPasswordLink(user, redirect);

		return this.emailService.send({
			type: 'RESET_PASSWORD',
			email: user.email,
			link: resetPasswordLink,
		});
	}

	/*
	 * Resets a user's password
	 */
	async resetPassword(user: User, password: string) {
		return this.userService.updatePassword(user._id, password);
	}

	/*
	 * Update a user's email
	 */
	async updateEmail(user: User, email: string) {
		return this.userService.updateOne({ _id: user._id }, { email });
	}

	/*
	 * Verifies a user's email
	 */
	async verifyEmail(user: User) {
		return this.userService.updateOne({ _id: user._id }, { $set: { emailVerified: true } });
	}

	/*
	 * Registers a new user
	 */
	async signup(signUpDto: SignUpDto): Promise<SignUpInterface> {
		let emailVerificationSent = false,
			emailErrorStack: SignUpInterface['emailDetails']['emailErrorStack'] = null;
		if (await this.userService.isRegistered(signUpDto.email)) {
			throw new ConflictException('User already exists');
		}

		const user = await this.userService.create(omit(signUpDto, 'redirect'));

		if (user.email && this.options.sendVerificationEmailOnSignUp) {
			try {
				await this.sendVerificationEmail({
					email: user.email,
					redirect: signUpDto.redirect,
				});
				emailVerificationSent = true;
			} catch (error) {
				emailVerificationSent = false;
				emailErrorStack = error;
			}
		}

		return {
			user,
			emailDetails: { emailVerificationSent, emailErrorStack },
		};
	}
}
