import { AppLogger } from '@/app.logger';
import { User, UserStatus } from '@/user/user.schema';
import { forwardRef, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { NestAuthService } from '@/nest-auth';
import { UserService } from '@/user/user.service';
import { OTPService } from './otp/otp.service';
import { JwtService } from '@nestjs/jwt';
import { MongoId } from '@/core/types';
import { TIdentifier } from './otp/otp.schema';
import { BookingService } from '@/booking/booking.service';
import { SignUpDto } from '@/user/dto/sign-up.dto';
import { BusinessError } from '@/common/business-error';

/**
 * Service handling authentication operations for the application.
 * Manages user signup, login, two-factor authentication, and post-verification processes.
 * Integrates with NestAuthService for core authentication functionality while
 * providing custom business logic for StayInc-specific requirements like
 * two-factor authentication and guest booking migration after verification.
 */
@Injectable()
export class AuthService {
	readonly logger = new AppLogger(AuthService.name);
	constructor(
		private readonly nestAuthService: NestAuthService,
		@Inject(forwardRef(() => OTPService))
		private readonly otpService: OTPService,
		private readonly jwtService: JwtService,
		private readonly userService: UserService,
		private readonly bookingService: BookingService,
	) {}

	/**
	 * Signs up a new user and updates their password status.
	 * @param dto - The signup data transfer object.
	 * @returns A promise that resolves to the created user.
	 */
	async signup(dto: SignUpDto) {
		const alreadyExistingUser = await this.userService.findByEmail(dto.email);
		if (alreadyExistingUser) {
			throw new BusinessError('EMAIL_ALREADY_REGISTERED');
		}

		const { user } = await this.nestAuthService.signup(dto);
		await this.userService.updateOne({ _id: user._id || user.id }, { $set: { passwordSet: true } });
		return user;
	}

	/**
	 * Logs in a user and returns authentication tokens.
	 * @param user - The user to log in.
	 * @returns A promise that resolves to the login response, including tokens and 2FA status.
	 */
	async login(user: User) {
		const { accessToken, refreshToken } = await this.nestAuthService.login(user, { role: user.role });
		if (user.status === UserStatus.InActive) {
			throw new UnauthorizedException('User is inactive');
		}

		const response: any = {
			twoFaEnabled: user.twoFaEnabled,
			emailVerified: user.emailVerified,
			phoneVerified: user.phoneVerified,
		};

		if (user.twoFaEnabled) {
			await this.otpService.send2FA({ type: 'email', value: user.email }, {}, user);
			const twoFAResendToken = this.jwtService.sign(
				{ sub: user._id.toString(), type: '2FA_RESEND' },
				{ expiresIn: 60 * 10 },
			);
			response.twoFAResendToken = twoFAResendToken;
			return response;
		}

		response.accessToken = accessToken;
		response.refreshToken = refreshToken;

		await this.userService.resetFailedLoginAttempts(user._id);

		return response;
	}

	/**
	 * Handles post-verification processes, such as migrating guest bookings.
	 * @param userId - The ID of the user.
	 * @param identifier - The identifier used for verification.
	 * @returns A promise that resolves when the process is complete.
	 */
	async postVerification(userId: MongoId, identifier: TIdentifier) {
		if (identifier.type === 'email') {
			await this.bookingService.migrateGuestBookings(identifier.value);
		}
	}
}
