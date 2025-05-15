import { JwtService } from '@nestjs/jwt';
import { EmailService } from '../email/email.service';
import { UserService } from '../user/user.service';
import { NestAuthProfileToUserService } from './profile_to_user/profile-to-user.service';
export interface LocalStrategyOptions {
	usernameField?: string;
}

export interface JwtStrategyOptions {
	secret: string;
	refreshTokenExp: string | number;
	accessTokenExp: string | number;
}

export interface GoogleStrategyOptions {
	clientID: string;
	clientSecret: string;
	callbackURL: string;
	scope?: string[];
}

export interface FacebookStrategyOptions {
	clientID: string;
	clientSecret: string;
	callbackURL: string;
	scope?: string[];
	profileFields?: string[];
}

export interface LinkedInStrategyOptions {
	clientID: string;
	clientSecret: string;
	callbackURL: string;
	scope?: string[];
}

export interface TwitterStrategyOptions {
	clientID: string;
	clientSecret: string;
	callbackURL: string;
}

export interface InstagramStrategyOptions {
	clientID: string;
	clientSecret: string;
	callbackURL: string;
	scope?: string[];
}

export interface FacebookTokenStrategyOptions {
	clientID: string;
	clientSecret: string;
}

export interface GoogleTokenStrategyOptions {
	clientID: string;
	clientSecret: string;
}

export interface CleverStrategyOptions {
	clientID: string;
	clientSecret: string;
	callbackURL: string;
	passReqToCallback: boolean;
}

export interface NestAuthModuleOptions {
	userService: UserService;
	emailService?: EmailService;
	jwtService?: JwtService;
	strategies: {
		local?: LocalStrategyOptions;
		jwt?: JwtStrategyOptions;
		google?: GoogleStrategyOptions;
		facebook?: FacebookStrategyOptions;
		linkedIn?: LinkedInStrategyOptions;
		twitter?: TwitterStrategyOptions;
		instagram?: InstagramStrategyOptions;
		facebookToken?: FacebookTokenStrategyOptions;
		googleToken?: GoogleTokenStrategyOptions;
		clever?: CleverStrategyOptions;
	};
	profileToUserService?: NestAuthProfileToUserService;
	resetPasswordApi?: string;
	resetPasswordRedirect?: string;
	emailVerificationApi?: string;
	sendVerificationEmailOnSignUp?: boolean;
	emailVerificationRequired?: boolean;
}
