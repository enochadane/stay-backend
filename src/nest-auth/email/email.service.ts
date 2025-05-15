export type EmailData = string | { name?: string; email: string };

export interface ResetPasswordEmailOptions {
	type: 'RESET_PASSWORD';
	email: string;
	link: string;
}
export interface VerificationEmailOptions {
	type: 'VERIFICATION';
	email: string;
	link: string;
}
export type EmailOptions = ResetPasswordEmailOptions | VerificationEmailOptions;

export interface EmailService {
	send(options: EmailOptions): Promise<any>;
}
