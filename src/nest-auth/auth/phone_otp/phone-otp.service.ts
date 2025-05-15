import { HttpException, HttpStatus, Inject, Injectable, InternalServerErrorException, Optional } from '@nestjs/common';
import { PhoneOTPRepository } from './phone-otp.repository';
import { GenerateRequest, PhoneOTP } from './phone-otp.schema';
import { Phone, User, UserService } from '../../user';
import { PhoneOTPModuleOptions } from './phone-otp.options';
import { SmsService } from './sms.service';
import { v4 } from 'uuid';
import { pick } from 'lodash';
import { PHONE_OTP_MODULE_OPTIONS, PHONE_OTP_SMS_SERVICE, PHONE_OTP_USER_SERVICE } from './phone-otp.constants';
import mongoose from 'mongoose';

@Injectable()
export class PhoneOTPService {
	constructor(
		private readonly phoneOtpRepo: PhoneOTPRepository,
		@Inject(PHONE_OTP_MODULE_OPTIONS)
		private readonly options: PhoneOTPModuleOptions,
		@Inject(PHONE_OTP_USER_SERVICE)
		private readonly userService: UserService,
		@Optional()
		@Inject(PHONE_OTP_SMS_SERVICE)
		private readonly smsService: SmsService,
	) {
		this.options = {
			digits: 6,
			resendReqWaiting: 1 * 60, // 1 minute
			maxFailedAttempts: 3, // 3 attempts
			failedAttemptsTimeout: 10 * 60, // 10 minutes
			payloadFields: ['email', 'fullName'],
			expiry: 2 * 60, // 2 minute
			timeForSameOtp: 2 * 60, // 2 minutes
			...options,
		};
	}

	generateToken(): string {
		let token = '';
		for (let i = 0; i < this.options.digits; i++) {
			token += Math.floor(Math.random() * 10);
		}
		return token;
	}

	canGenerateNow(otp: PhoneOTP): boolean {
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

	isOnLastFailedAttempt(otp: PhoneOTP): boolean {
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

	canVerifyNow(otp: PhoneOTP): boolean {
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

	async sendOTP(phone: Phone, payload: Record<string, any> = {}, user?: User): Promise<string> {
		if (!this.smsService) {
			throw new InternalServerErrorException('Sms service not configured');
		}

		payload = pick(payload, this.options.payloadFields);
		phone.countryCode = phone.countryCode || this.options.defaultCountryCode;

		const otp = await this.findByPhone(phone);

		const now = new Date();

		let token: string;
		if (otp) {
			await this.canGenerateNow(otp);
			const lastOtpGenerateRequest = otp.generateRequests[otp.generateRequests.length - 1];
			token =
				now.valueOf() - lastOtpGenerateRequest.at.valueOf() < this.options.timeForSameOtp * 1000
					? lastOtpGenerateRequest.token
					: this.generateToken();
		} else {
			token = this.generateToken();
		}

		if (otp) {
			await this.phoneOtpRepo.updateOne(
				{ _id: otp._id },
				{
					$set: {
						lastResendRequest: now,
						payload,
					},
					$push: {
						generateRequests: { at: now, token, userId: user?.id },
					},
				},
			);
		} else {
			await this.phoneOtpRepo.create({
				phone,
				lastResendRequest: now,
				generateRequests: [{ at: now, token, userId: user?.id }],
				payload,
				verificationAttempts: [],
			});
		}

		await this.smsService.send({
			phone,
			token,
		});

		return token;
	}

	checkValidity(otp: PhoneOTP, token: string): GenerateRequest {
		const now = Date.now();

		let latestMatchingGenerateRequest;

		for (let i = otp.generateRequests.length - 1; i >= 0; i--) {
			const generateRequest = otp.generateRequests[i];

			if (generateRequest.token === token) {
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

	async verifyOTP(
		phone: Phone,
		token: string,
		user?: User,
	): Promise<{ otp: PhoneOTP; userId: mongoose.Types.ObjectId }> {
		if (!phone.number || !phone.countryCode) {
			throw new HttpException(
				{
					name: 'invalidPhoneNumber',
					message: 'Invalid phone number',
				},
				HttpStatus.BAD_REQUEST,
			);
		}

		const now = new Date();

		phone.countryCode = phone.countryCode || this.options.defaultCountryCode;

		const otp = await this.findByPhone(phone);

		if (!otp) {
			throw new HttpException(
				{
					name: 'phoneNumberNotFound',
					message: 'Phone number not found',
				},
				HttpStatus.NOT_FOUND,
			);
		}

		this.canVerifyNow(otp);

		const isOnLastFailedAttempt = this.isOnLastFailedAttempt(otp);

		let generateRequest: GenerateRequest;

		try {
			generateRequest = this.checkValidity(otp, token);
		} finally {
			await this.phoneOtpRepo.updateOne(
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
							userId: user?.id ?? generateRequest?.userId,
							receivedTimeout: !generateRequest && isOnLastFailedAttempt,
						},
					},
				},
			);
		}

		return { otp, userId: user?.id ?? generateRequest?.userId };
	}

	async validate(phone: Phone, token: string, user?: User): Promise<User> {
		const { otp, userId } = await this.verifyOTP(phone, token, user);

		await this.userService.updateMany(
			{
				'phone.number': phone.number,
				'phone.countryCode': phone.countryCode,
			},
			{
				$set: {
					phoneVerified: false,
				},
			},
		);

		if (userId) {
			await this.userService.updateOne(
				{ _id: userId },
				{
					$set: {
						...otp.payload,
						phone,
						phoneVerified: true,
					},
				},
			);
		} else {
			await this.userService.create({
				...otp.payload,
				password: v4(),
				phone,
				phoneVerified: true,
			});
		}

		return this.userService.findById(userId);
	}

	async findByPhone(phone: Phone): Promise<PhoneOTP> {
		const otpInstance = await this.phoneOtpRepo.findOne({
			'phone.number': phone.number,
			'phone.countryCode': phone.countryCode,
		});
		return otpInstance;
	}
}
