export enum PayloadType {
	ACCESS_TOKEN = 'accessToken',
	REFRESH_TOKEN = 'refreshToken',
	RESET_PASSWORD = 'resetPassword',
	VERIFY_EMAIL = 'verifyEmail',
}

export type JwtPayload = {
	sub: string;
	type: PayloadType;
};
