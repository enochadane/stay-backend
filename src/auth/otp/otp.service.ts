import { forwardRef, HttpException, HttpStatus, Inject, Injectable, UnauthorizedException } from '@nestjs/common';

import { v4 } from 'uuid';
import { pick } from 'lodash';
import mongoose, { Model } from 'mongoose';
import { OTP, OTPDocument, GenerateRequest, TIdentifier } from './otp.schema';
import { InjectModel } from '@nestjs/mongoose';
import { EmailService } from '@/email/email.service';
import { UserService } from '@/user/user.service';
import { User, UserStatus } from '@/user/user.schema';
import { AppLogger } from '@/app.logger';
import { MongoId } from '@/core/types';
import { ConfigService } from '@nestjs/config';
import SMSService from '@/sms/sms.service';
import { AuthService } from '../auth.service';

/**
 * Service class for managing One-Time Password (OTP) operations.
 * Provides comprehensive functionality for generating, validating,
 * and managing OTPs for both email and SMS verification. Includes
 * features for rate limiting, attempt tracking, and security
 * measures like expiration and maximum retry limits. Supports
 * two-factor authentication (2FA) and various verification flows.
 */
@Injectable()
export class OTPService {
	private readonly logger = new AppLogger(OTPService.name);
	options = {
		digits: 6,
		resendReqWaiting: 0,
		maxFailedAttempts: 3, // 3 attempts
		failedAttemptsTimeout: 10 * 60, // 10 minutes
		payloadFields: [
			'email',
			'firstName',
			'lastName',
			'phone',
			'marketingEmailOptIn',
			'dateOfBirth',
			'taxId',
			'twoFaEnabled',
			'address',
			'photos',
			'emergencyContact',
		],
		expiry: 15 * 60, // 15 minutes
		timeForSameOtp: 2 * 60, // 2 minute
	};

	constructor(
		@InjectModel(OTP.name)
		private readonly model: Model<OTPDocument>,
		@Inject(forwardRef(() => AuthService))
		private readonly authService: AuthService,
		private readonly userService: UserService,
		private readonly emailService: EmailService,
		private readonly smsService: SMSService,
		private readonly configService: ConfigService,
	) {}

	/**
	 * Generates a random OTP token.
	 * @returns A string representing the generated OTP token.
	 */
	generateToken(): string {
		let token = '';
		for (let i = 0; i < this.options.digits; i++) {
			token += Math.floor(Math.random() * 10);
		}
		return token;
	}

	/**
	 * Checks if a new OTP can be generated now based on resend limits.
	 * @param otp - The OTP document to check.
	 * @returns A boolean indicating if a new OTP can be generated.
	 * @throws HttpException if the resend limit has not been reached.
	 */
	canGenerateNow(otp: OTP): boolean {
		const now = Date.now();

		const waitingTimeRemaining = this.options.resendReqWaiting * 1000 - (now - otp.lastResendRequest.valueOf());

		if (waitingTimeRemaining > 0) {
			throw new HttpException(
				{
					name: 'tooManyRequests',
					message: 'Try again after some time',
					waitFor: waitingTimeRemaining,
				},
				HttpStatus.TOO_MANY_REQUESTS,
			);
		}
		return true;
	}

	/**
	 * Determines if the current attempt is the last failed attempt.
	 * @param otp - The OTP document to check.
	 * @returns A boolean indicating if this is the last failed attempt.
	 */
	isOnLastFailedAttempt(otp: OTP): boolean {
		if (otp.verificationAttempts.length < this.options.maxFailedAttempts - 1) {
			return false;
		}
		for (let i = 0; i < this.options.maxFailedAttempts - 1; i++) {
			const attempt = otp.verificationAttempts[otp.verificationAttempts.length - 1 - i];
			if (attempt.success) {
				return false;
			}
			if (attempt.receivedTimeout) {
				return false;
			}
		}
		return true;
	}

	/**
	 * Checks if an OTP can be verified now based on failed attempts.
	 * @param otp - The OTP document to check.
	 * @returns A boolean indicating if the OTP can be verified.
	 * @throws HttpException if the verification limit has been reached.
	 */
	canVerifyNow(otp: OTP): boolean {
		const now = Date.now();

		if (otp.verificationAttempts.length < this.options.maxFailedAttempts) {
			return true;
		}
		const lastAttempt = otp.verificationAttempts[otp.verificationAttempts.length - 1];

		if (lastAttempt.receivedTimeout) {
			const waitingTimeRemaining = this.options.failedAttemptsTimeout * 1000 - (now - lastAttempt.at.valueOf());
			if (waitingTimeRemaining > 0) {
				throw new HttpException(
					{
						name: 'tooManyRequests',
						message: 'Try again after some time',
						waitFor: waitingTimeRemaining,
					},
					HttpStatus.TOO_MANY_REQUESTS,
				);
			}
		}

		return true;
	}

	/**
	 * Creates a new OTP for the given identifier and payload.
	 * @param identifier - The identifier for which to create the OTP.
	 * @param payload - Additional data to associate with the OTP.
	 * @param user - The user associated with the OTP.
	 * @returns A promise that resolves to the generated OTP token.
	 */
	async createOTP(identifier: TIdentifier, payload: Record<string, any> = {}, user?: User): Promise<string> {
		payload = pick(payload, this.options.payloadFields);

		const otp = await this.findByIdentifier(identifier);

		const now = new Date();

		let token: string;
		if (otp) {
			this.canGenerateNow(otp);
			const lastOtpGenerateRequest = otp.generateRequests[otp.generateRequests.length - 1];
			token =
				now.valueOf() - lastOtpGenerateRequest.at.valueOf() < this.options.timeForSameOtp * 1000
					? lastOtpGenerateRequest.token
					: this.generateToken();
		} else {
			token = this.generateToken();
		}

		if (otp) {
			await this.model.updateOne(
				{ _id: otp._id },
				{
					$set: {
						lastResendRequest: now,
						payload,
					},
					$push: {
						generateRequests: { at: now, token, userId: user?.id || user?._id },
					},
				},
			);
		} else {
			await this.model.create({
				identifier,
				lastResendRequest: now,
				generateRequests: [{ at: now, token, userId: user?.id || user?._id }],
				payload,
				verificationAttempts: [],
			});
		}

		this.logger.log(`Sent OTP to ${identifier.value} with token ${token}`);

		return token;
	}

	/**
	 * Sends an OTP to the specified identifier via email or SMS.
	 * @param identifier - The identifier to send the OTP to.
	 * @param payload - Additional data to associate with the OTP.
	 * @param user - The user associated with the OTP.
	 * @returns A promise that resolves when the OTP is sent.
	 */
	async sendOTP(identifier: TIdentifier, payload: Record<string, any> = {}, user?: User) {
		const token = await this.createOTP(identifier, payload, user);

		if (identifier.type === 'email') {
			await this.emailService.sendEmail({
				to: identifier.value,
				template: 'email_verification_link',
				data: {
					verify_code: token,
					verify_link: `${this.configService.get('CLIENT_URL')}/verify-email?token=${token}`,
				},
			});
		} else {
			await this.smsService.sendMessage(identifier.value, `Your Stay verification code is ${token}`);
		}
	}

	/**
	 * Sends a 2FA OTP to the specified identifier via email or SMS.
	 * @param identifier - The identifier to send the 2FA OTP to.
	 * @param payload - Additional data to associate with the OTP.
	 * @param user - The user associated with the OTP.
	 * @returns A promise that resolves when the 2FA OTP is sent.
	 */
	async send2FA(identifier: TIdentifier, payload: Record<string, any> = {}, user?: User) {
		user = user || (await this.userService.findByIdentifier(identifier));
		const token = await this.createOTP(identifier, payload, user);

		if (identifier.type === 'email') {
			await this.emailService.sendEmail({
				to: identifier.value,
				template: 'multi_factor_auth_code',
				data: {
					first_name: user?.firstName,
					code: token,
				},
			});
		} else {
			await this.smsService.sendMessage(identifier.value, `Your Stay verification code is ${token}`);
		}
	}

	/**
	 * Checks the validity of an OTP token.
	 * @param otp - The OTP document to check.
	 * @param token - The token to validate.
	 * @returns The generate request associated with the valid token.
	 * @throws HttpException if the token is invalid or expired.
	 */
	checkValidity(otp: OTP, token: string): GenerateRequest {
		const now = Date.now();

		let latestMatchingGenerateRequest;

		for (let i = otp.generateRequests.length - 1; i >= 0; i--) {
			const generateRequest = otp.generateRequests[i];

			if (generateRequest.token == token) {
				latestMatchingGenerateRequest = generateRequest;
				break;
			}
		}

		if (!latestMatchingGenerateRequest) {
			throw new HttpException(
				{
					name: 'invalidToken',
					message: 'Invalid token',
				},
				HttpStatus.BAD_REQUEST,
			);
		}

		if (now.valueOf() - latestMatchingGenerateRequest.at.valueOf() > this.options.expiry * 1000) {
			throw new HttpException(
				{
					name: 'expiredToken',
					message: 'Expired token',
				},
				HttpStatus.BAD_REQUEST,
			);
		}

		return latestMatchingGenerateRequest;
	}

	/**
	 * Verifies an OTP token for the given identifier.
	 * @param identifier - The identifier to verify the OTP for.
	 * @param token - The token to verify.
	 * @param user - The user associated with the OTP.
	 * @returns A promise that resolves to the OTP and user ID if valid.
	 */
	async verifyOTP(
		identifier: TIdentifier,
		token: string,
		user?: User,
	): Promise<{ otp: OTP; userId: mongoose.Types.ObjectId }> {
		const now = new Date();

		const otp = await this.findByIdentifier(identifier);

		if (!otp) {
			throw new UnauthorizedException({
				message: `Invalid ${identifier.type}`,
			});
		}

		this.canVerifyNow(otp);

		const isOnLastFailedAttempt = this.isOnLastFailedAttempt(otp);

		let generateRequest: GenerateRequest;

		try {
			generateRequest = this.checkValidity(otp, token);
		} finally {
			await this.model.updateOne(
				{
					_id: otp._id,
				},
				{
					$set: {
						[generateRequest ? 'lastSuccessfulVerificationAttempt' : 'lastFailedVerificationAttempt']: now,
					},
					$push: {
						verificationAttempts: {
							at: now,
							success: !!generateRequest,
							userId: (user?.id || user?._id) ?? generateRequest?.userId,
							receivedTimeout: !generateRequest && isOnLastFailedAttempt,
						},
					},
				},
			);
		}

		return { otp, userId: (user?.id || user._id) ?? generateRequest?.userId };
	}

	async validate(identifier: TIdentifier, token: string, user?: User): Promise<User> {
		let otpVerification: {
			otp: OTP;
			userId: mongoose.Types.ObjectId;
		};
		try {
			otpVerification = await this.verifyOTP(identifier, token, user);
		} catch (error) {
			if (this.userService.onLoginFailed) {
				await this.userService.onLoginFailed(user?._id, identifier);
			}
			throw error;
		}

		const otp = otpVerification.otp;
		let userId = otpVerification.userId;

		const email = identifier.type === 'email' ? identifier.value : otp.payload?.email || user?.email;
		const phone = identifier.type === 'phone' ? identifier.value : otp.payload?.phone || user?.phone;

		if (!userId) {
			const newUser = await this.userService.create({
				...otp.payload,
				inquiryEmails: [],
				password: v4(),
				email,
				phone,
				firstName: otp.payload?.firstName || email.split('@')[0],
				lastName: otp.payload?.lastName,
				marketingEmailOptIn: otp.payload?.marketingEmailOptIn,
				dateOfBirth: otp.payload?.dateOfBirth,
				taxId: otp.payload?.taxId,
				twoFaEnabled: otp.payload?.twoFaEnabled,
				address: otp.payload?.address,
				photos: otp.payload?.photos || [],
				emergencyContact: otp.payload?.emergencyContact,
				[`${identifier.type}Verified`]: true,
				[`${identifier.type}VerifiedAt`]: new Date(),
			});
			userId = newUser._id;
		}

		await this.userService.updateOne(
			{ _id: userId },
			{
				$set: {
					...otp.payload,
					[identifier.type]: identifier.type === 'email' ? email : phone,
				},
			},
		);

		await this.markVerified(userId, identifier.type);

		return this.userService.findById(userId);
	}

	async findByIdentifier(identifier: TIdentifier): Promise<OTP> {
		const otpInstance = await this.model.findOne({
			'identifier.type': identifier.type,
			'identifier.value': identifier.value,
		});
		return otpInstance;
	}

	async markVerified(userId: MongoId, identifierType: TIdentifier['type']) {
		const user = await this.userService.findById(userId);
		if (!user) {
			throw new UnauthorizedException({
				message: 'Invalid id',
			});
		}
		await this.userService.updateOne(
			{ _id: userId },
			{
				$set: {
					[`${identifierType}Verified`]: true,
					[`${identifierType}VerifiedAt`]: user[`${identifierType}VerifiedAt`] || new Date(),
					status: UserStatus.Active,
				},
			},
		);
		await this.userService.syncTier(userId);

		this.authService.postVerification(userId, { type: identifierType, value: user[identifierType] } as TIdentifier);
	}
}
