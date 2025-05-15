import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppLogger } from '../app.logger';
import sendgrid from '@sendgrid/mail';
import { TEMPLATES } from './email.templates';
import { EmailData, EmailOptions, EmailService as NestEmailService } from '@/nest-auth';

/**
 * Service responsible for sending emails and managing email templates.
 * Integrates with external email services to provide reliable email delivery
 * and supports various email formats and templates for notifications.
 */
export interface SendEmailOptions {
	to: EmailData | EmailData[];
	template: keyof typeof TEMPLATES;
	data: any;
	from?: { email: string; name?: string };
	sendAt?: Date;
	cc?: EmailData | EmailData[];
	bcc?: EmailData | EmailData[];
	headers?: {
		[key: string]: string;
	};
}

/**
 * Options for sending a direct email without using a template.
 */
export interface SendDirectEmailOptions {
	to: EmailData | EmailData[];
	subject: string;
	text: string;
	html: string;
	from?: { email: string; name?: string };
	sendAt?: Date;
	cc?: EmailData | EmailData[];
	bcc?: EmailData | EmailData[];
	headers?: {
		[key: string]: string;
	};
}

/**
 * Service class for handling email operations in the system.
 * Implements NestEmailService interface to provide standardized
 * email functionality including template rendering, sending,
 * and tracking. Supports multiple email providers and templates
 * with proper error handling and delivery status tracking.
 */
@Injectable()
export class EmailService implements NestEmailService {
	readonly logger = new AppLogger(EmailService.name);

	fromEmail: { email: string; name?: string };
	supportEmail: { email: string; name?: string };
	financeEmail: { email: string; name?: string };
	salesEmail: { email: string; name?: string };

	constructor(private readonly configService: ConfigService) {
		sendgrid.setApiKey(configService.get('SENDGRID_API_KEY'));
		this.fromEmail = { email: configService.get('FROM_EMAIL'), name: configService.get('FROM_EMAIL_NAME') };
		this.supportEmail = {
			email: configService.get('SUPPORT_EMAIL'),
			name: configService.get('SUPPORT_EMAIL_NAME'),
		};
		this.financeEmail = {
			email: configService.get('FINANCE_EMAIL'),
			name: configService.get('FINANCE_EMAIL_NAME'),
		};
		this.salesEmail = { email: configService.get('SALES_EMAIL'), name: configService.get('SALES_EMAIL_NAME') };
	}

	/**
	 * Sends an email using the configured email service.
	 * Implementation of the NestEmailService interface method.
	 * @param options - The email options including recipient, subject, and content.
	 * @returns A promise that resolves when the email is sent.
	 */
	send(options: EmailOptions): Promise<any> {
		return this.sendEmail({
			to: options.email,
			template: options.type === 'VERIFICATION' ? 'email_verification_link' : 'password_reset_requested',
			data: {
				link: options.link,
			},
		});
	}

	/**
	 * Sends an email with template support.
	 * @param options - The email options including recipient, template, and data.
	 * @returns A promise that resolves when the email is sent.
	 */
	async sendEmail(options: SendEmailOptions) {
		const msg: sendgrid.MailDataRequired = {
			to: process.env.FORCE_EMAIL_TO ? process.env.FORCE_EMAIL_TO : options.to,
			from: options.from || this.fromEmail,
			templateId: TEMPLATES[options.template],
			dynamicTemplateData: options.data,
			cc: process.env.FORCE_EMAIL_TO ? process.env.FORCE_EMAIL_TO : options.cc,
			bcc: process.env.FORCE_EMAIL_TO ? process.env.FORCE_EMAIL_TO : options.bcc,
			headers: options.headers,
		};
		if (options.sendAt) {
			msg.sendAt = Math.floor(options.sendAt.getTime() / 1000);
		}
		this.logger.log(msg, `Sending email to ${msg.to} with template ${options.template}`);
		try {
			const sendgridResponse = await sendgrid.send(msg);
			this.logger.log(
				sendgridResponse,
				`Sendgrid response for email to ${msg.to} with template ${options.template}`,
			);
		} catch (error) {
			this.logger.error(error, `Error sending email to ${msg.to} with template ${options.template}`);
		}
	}

	/**
	 * Sends a direct email without using templates.
	 * @param options - The email options including recipient, subject, and content.
	 * @returns A promise that resolves when the email is sent.
	 */
	async sendDirectEmail(options: SendDirectEmailOptions) {
		// Always send to support email
		const msg: sendgrid.MailDataRequired = {
			to: this.supportEmail.email,
			from: options.from || this.fromEmail,
			subject: options.subject,
			text: options.text,
			html: options.html,
			headers: options.headers,
		};
		if (options.sendAt) {
			msg.sendAt = Math.floor(options.sendAt.getTime() / 1000);
		}
		this.logger.log(msg, `Sending direct email to ${msg.to} with subject ${options.subject}`);
		try {
			const sendgridResponse = await sendgrid.send(msg);
			this.logger.log(
				sendgridResponse,
				`Sendgrid response for direct email to ${msg.to} with subject ${options.subject}`,
			);
			return sendgridResponse;
		} catch (error) {
			this.logger.error(error, `Error sending direct email to ${msg.to} with subject ${options.subject}`);
			throw error;
		}
	}
}
