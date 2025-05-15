import {
	BadRequestException,
	Body,
	Controller,
	Get,
	Param,
	Post,
	Query,
	Req,
	Res,
	UnauthorizedException,
	UseGuards,
} from '@nestjs/common';
import {
	CurrentToken,
	CurrentUser,
	GoogleOauthGuard,
	JwtAuthGuard,
	JwtRefreshGuard,
	LocalAuthGuard,
	NestAuthService,
	GoogleOneTapGuard,
	JwtResetPasswordGuard,
} from '@/nest-auth';
import { JwtPayload } from './auth.types';
import { Response } from 'express';
import ms from 'ms';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserService } from '@/user/user.service';
import { ConfigService } from '@nestjs/config';
import { AppLogger } from '@/app.logger';
import { Login2FaDto, LoginDto } from './dto/login.dto';
import { User, UserRole, UserStatus } from '@/user/user.schema';
import { SignUpDto } from '@/user/dto/sign-up.dto';
import { OTPService } from './otp/otp.service';
import { SendOtpDto, ToggleOtpDto, VerifyOtpDto } from './dto/otp.dto';
import { TIdentifier } from './otp/otp.schema';
import { AuthService } from './auth.service';
import { Jwt2FAResendGuard } from './guards/two-fa-resend.guard';
import { BusinessError } from '@/common/business-error';
import { EmailVerificationDto } from './dto/email-verification.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { Throttle } from '@nestjs/throttler';
import { ValidObjectIdPipe } from '@/core/pipes/valid-object-id.pipe';
import { RoleGuard } from './guards/role.guard';

const THROTTLE_LIMIT = { limit: 3, ttl: 1000 * 60 * 5 };

/**
 * Controller that handles authentication-related operations.
 * Manages user authentication flows, including login, registration,
 * password management, and OTP verification. Integrates with various
 * services to provide secure authentication and authorization
 * functionality across the application.
 */
@Controller('auth')
@ApiTags('Auth')
@ApiBearerAuth()
export class AuthController {
	private readonly logger = new AppLogger(AuthController.name);

	constructor(
		private service: AuthService,
		private nestAuthService: NestAuthService,
		private readonly userService: UserService,
		private readonly configService: ConfigService,
		private readonly otpService: OTPService,
	) {}

	/**
	 * Handles user signup and returns login response.
	 * @param signupDto - The signup data transfer object.
	 * @param res - The response object.
	 * @returns A promise that resolves to the login response.
	 */
	@Post('signup')
	async signup(@Body() signupDto: SignUpDto, @Res() res: Response) {
		const user = await this.service.signup(signupDto);
		const loginResponse = await this.service.login(user as User);
		if (loginResponse.accessToken) {
			res.cookie('access_token', loginResponse.accessToken);
			res.cookie('refresh_token', loginResponse.refreshToken);
		}

		res.json(loginResponse);
	}

	/**
	 * Handles user login and returns authentication tokens.
	 * @param req - The request object containing user information.
	 * @param loginDto - The login data transfer object.
	 * @param res - The response object.
	 * @returns A promise that resolves to the login response.
	 */
	@UseGuards(LocalAuthGuard)
	@Post('login')
	@Throttle({ default: THROTTLE_LIMIT })
	async login(@Req() req, @Body() loginDto: LoginDto, @Res() res: Response) {
		const user = req.user as User;

		const response = await this.service.login(user);

		if (response.accessToken) {
			res.cookie('access_token', response.accessToken);
			res.cookie('refresh_token', response.refreshToken);
		}

		res.json(response);
	}

	/**
	 * Allows an admin to login as another user.
	 * @param userId - The ID of the user to login as.
	 * @param res - The response object.
	 * @param token - The current JWT token payload.
	 * @returns A promise that resolves to the login response.
	 */
	@UseGuards(JwtAuthGuard, RoleGuard(UserRole.ADMIN, UserRole.SALE))
	@Post('login-as/:userId')
	async loginAs(
		@Param('userId', new ValidObjectIdPipe()) userId: string,
		@Res() res: Response,
		@CurrentToken() token: JwtPayload,
	) {
		const user = await this.userService.findById(userId);
		if (!user) {
			throw new BusinessError('FORBIDDEN', `User not found`);
		}
		if (user.status !== UserStatus.Active) {
			throw new BusinessError('USER_NOT_ACTIVE');
		}

		const response = await this.nestAuthService.login(user, {
			originalRole: token.role,
			role: user.role,
		});

		if (response.accessToken) {
			res.cookie('access_token', response.accessToken);
			res.cookie('refresh_token', response.refreshToken);
		}

		res.json(response);
	}

	/**
	 * Sends an OTP to the user's email or phone.
	 * @param user - The current user.
	 * @param dto - The send OTP data transfer object.
	 * @returns A promise that resolves to a success message.
	 */
	@Throttle({ default: THROTTLE_LIMIT })
	@Post('send-otp')
	@UseGuards(JwtAuthGuard)
	async sendOtp(@CurrentUser() user: User, @Body() dto: SendOtpDto) {
		const identifier: TIdentifier =
			dto.type === 'email' ? { type: dto.type, value: dto.email } : { type: dto.type, value: dto.phone };
		const alreadyExistingUser = await this.userService.findByIdentifier(identifier);

		if (dto.type === 'email' && alreadyExistingUser && alreadyExistingUser._id.toString() !== user._id.toString()) {
			throw new BusinessError('EMAIL_ALREADY_REGISTERED');
		}

		await this.otpService.sendOTP(identifier, {}, user);
		return { success: true };
	}

	/**
	 * Verifies the OTP provided by the user.
	 * @param user - The current user.
	 * @param dto - The verify OTP data transfer object.
	 * @returns A promise that resolves to a success message.
	 */
	@Post('verify-otp')
	@UseGuards(JwtAuthGuard)
	async verifyOtp(@CurrentUser() user: User, @Body() dto: VerifyOtpDto) {
		const identifier: TIdentifier =
			dto.type === 'email' ? { type: dto.type, value: dto.email } : { type: dto.type, value: dto.phone };

		await this.otpService.validate(identifier, dto.token, user);

		return { success: true };
	}

	/**
	 * Resends the 2FA OTP to the user's email.
	 * @param token - The current JWT token payload.
	 * @returns A promise that resolves to a success message.
	 */
	@Throttle({ default: THROTTLE_LIMIT })
	@UseGuards(Jwt2FAResendGuard)
	@Post('resend-2fa-otp')
	async twoFAResend(@CurrentToken() token: JwtPayload) {
		const user = await this.userService.findById(token.sub);
		await this.otpService.send2FA({ type: 'email', value: user.email }, {}, user);
		return { success: true };
	}

	/**
	 * Handles 2FA login and returns authentication tokens.
	 * @param loginDto - The 2FA login data transfer object.
	 * @param res - The response object.
	 * @returns A promise that resolves to the login response.
	 */
	@Post('login-2fa')
	async login2fa(@Body() loginDto: Login2FaDto, @Res() res: Response) {
		const user = await this.userService.findByEmail(loginDto.email);
		await this.otpService.validate({ type: 'email', value: loginDto.email }, loginDto.token, user);
		const { accessToken, refreshToken } = await this.nestAuthService.login(user, { role: user.role });

		await this.userService.resetFailedLoginAttempts(user._id);
		res.cookie('access_token', accessToken);
		res.cookie('refresh_token', refreshToken);
		res.json({ accessToken, refreshToken });
	}

	/**
	 * Requests to toggle 2FA for the user.
	 * @param user - The current user.
	 * @returns A promise that resolves to a success message.
	 */
	@Throttle({ default: THROTTLE_LIMIT })
	@UseGuards(JwtAuthGuard)
	@Post('request-toggle-2fa')
	async requestToggle2fa(@CurrentUser() user: User) {
		await this.otpService.send2FA({ type: 'email', value: user.email }, {}, user);
		return { success: true };
	}

	/**
	 * Toggles 2FA for the user based on the provided token.
	 * @param user - The current user.
	 * @param dto - The toggle OTP data transfer object.
	 * @returns A promise that resolves to the updated user document.
	 */
	@UseGuards(JwtAuthGuard)
	@Post('toggle-2fa')
	async toggle2fa(@CurrentUser() user: User, @Body() dto: ToggleOtpDto) {
		await this.otpService.validate({ type: 'email', value: user.email }, dto.token, user);

		return this.userService.updateOne({ _id: user._id }, { $set: { twoFaEnabled: !user.twoFaEnabled } });
	}

	/**
	 * Checks if an email is registered in the system.
	 * @param email - The email to check.
	 * @returns A promise that resolves to a boolean indicating registration status.
	 */
	@Get('is-registered')
	async isRegistered(@Query('email') email: string) {
		return this.userService.isRegistered(email);
	}

	/**
	 * Initiates Google authentication.
	 * @returns A promise that resolves when the process is complete.
	 */
	@Get('google/login')
	@UseGuards(GoogleOauthGuard)
	async googleAuth() {}

	/**
	 * Handles Google authentication callback and redirects accordingly.
	 * @param req - The request object.
	 * @param res - The response object.
	 * @returns A promise that resolves when the process is complete.
	 */
	@Get('/google/callback')
	async googleAuthCallback(@Req() req, @Res() res: Response) {
		if (req.query.code) {
			const url = req.url.replace('/google/callback', '/google/google-success');
			res.redirect(url);
		} else {
			res.redirect(this.configService.get('CLIENT_URL') + '?auth=failed');
		}
	}

	private async handleGoogleLoginSuccess(req: any, res: Response<any, Record<string, any>>) {
		const user = req.user;
		const { accessToken, refreshToken } = await this.nestAuthService.login(user, { role: user.role });

		this.otpService.markVerified(user._id, 'email').catch((err) => {
			this.logger.error(err);
		});

		const accessTokenExp = ms(this.configService.get('ACCESS_TOKEN_EXPIRY'));
		const refreshTokenExp = ms(this.configService.get('REFRESH_TOKEN_EXPIRY'));

		res.cookie('access_token', accessToken, {
			httpOnly: false,
			expires: new Date(Date.now() + accessTokenExp),
		});
		res.cookie('refresh_token', refreshToken, {
			httpOnly: false,
			expires: new Date(Date.now() + refreshTokenExp),
		});

		const redirectUrl = req.session?.returnTo || this.configService.get('CLIENT_URL');

		const redirectTo = new URL(redirectUrl);
		redirectTo.searchParams.append('access_token', accessToken);
		redirectTo.searchParams.append('refresh_token', refreshToken);

		res.redirect(redirectTo.href);
		// res.redirect(
		// 	redirectUrl +
		// 		(redirectUrl.includes('?') ? '&' : '?') +
		// 		`access_token=${accessToken}&refresh_token=${refreshToken}`,
		// );
	}

	/**
	 * Handles Google One Tap login and redirects accordingly.
	 * @param req - The request object.
	 * @param res - The response object.
	 * @returns A promise that resolves when the process is complete.
	 */
	@Post('/google-one-tap/callback')
	@UseGuards(GoogleOneTapGuard)
	async googleOneTap(@Req() req, @Res() res: Response) {
		await this.handleGoogleLoginSuccess(req, res);
	}

	@Get('/google/google-success')
	@UseGuards(GoogleOauthGuard)
	async googleRedirect(@Req() req, @Res() res: Response) {
		await this.handleGoogleLoginSuccess(req, res);
	}

	@Post('refresh-token')
	@ApiBearerAuth()
	@UseGuards(JwtRefreshGuard)
	async refreshToken(@Req() req, @Res() res: Response) {
		const id = req.jwtPayload.sub;
		const user = await this.userService.findById(id);
		if (!user) throw new UnauthorizedException('User not found');

		const { accessToken, refreshToken } = await this.service.login(user);
		res.cookie('access_token', accessToken);
		res.cookie('refresh_token', refreshToken);
		res.json({ accessToken, refreshToken });
	}

	@Throttle({ default: THROTTLE_LIMIT })
	@Post('forgot-password')
	async forgotPassword(@Body() { email, redirect }: EmailVerificationDto) {
		const user = await this.userService.findByEmail(email);
		if (user) {
			await this.nestAuthService.sendResetPasswordEmail(user, redirect);
		}

		return { success: true };
	}

	@ApiBearerAuth()
	@Post('reset-password')
	@UseGuards(JwtResetPasswordGuard)
	async resetPasswordViaEmailLink(@Body() { password }: ResetPasswordDto, @Req() req) {
		const user = await this.userService.findById(req.jwtPayload?.sub);
		if (!user) {
			throw new UnauthorizedException();
		}

		const isSameAsOldPassword = await this.nestAuthService.validateLocal(user.email, password + '');
		if (isSameAsOldPassword) {
			throw new BadRequestException('New password can not be the same as the old password');
		}
		await this.nestAuthService.resetPassword(user, password + '');
		await this.userService.resetFailedLoginAttempts(user._id);
		return { success: true };
	}

	// @UseGuards(JwtAuthGuard)
	// @Patch('phone')
	// async updatePhone(@CurrentUser() user: User, @Body() dto: PhoneDto) {
	// 	if (user.phone?.number === dto.number && user.phone?.countryCode === dto.countryCode && user.phoneVerified) {
	// 		throw new BusinessError('PHONE_ALREADY_SAVED');
	// 	}

	// 	const alreadyExistingUser = await this.userService.findByPhone(dto);

	// 	await this.userService.updateOne(
	// 		{ _id: user._id },
	// 		{ $set: { phone: dto, phoneVerified: false, phoneVerifiedAt: null } },
	// 	);

	// 	await this.otpService.sendOTP({ type: 'phone', value: dto }, {}, user);

	// 	return { success: true };
	// }
}
