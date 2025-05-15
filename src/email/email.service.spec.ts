// Mock AppLogger to avoid ES module issues
jest.mock('@/app.logger', () => ({
	AppLogger: jest.fn().mockImplementation(() => ({
		log: jest.fn(),
		error: jest.fn(),
	})),
}));

// Mock sendgrid to avoid actually sending emails
jest.mock('@sendgrid/mail', () => ({
	setApiKey: jest.fn(),
	send: jest.fn().mockResolvedValue([{ statusCode: 202 }]),
}));

import { Test, TestingModule } from '@nestjs/testing';
import { EmailService, SendDirectEmailOptions } from './email.service';
import { ConfigService } from '@nestjs/config';
import sendgrid from '@sendgrid/mail';

describe('EmailService', () => {
	let service: EmailService;

	// Mock config values - simplified to just what's needed
	const mockConfigValues = {
		SENDGRID_API_KEY: 'test-api-key',
		FROM_EMAIL: 'no-reply@stayapp.co',
		FROM_EMAIL_NAME: 'Stay',
		SUPPORT_EMAIL: 'support@stayapp.com',
		SUPPORT_EMAIL_NAME: 'Stay Support',
	};

	beforeEach(async () => {
		jest.clearAllMocks();

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				EmailService,
				{
					provide: ConfigService,
					useValue: {
						get: jest.fn((key: string) => mockConfigValues[key]),
					},
				},
			],
		}).compile();

		service = module.get<EmailService>(EmailService);
	});

	it('should initialize email addresses and API key correctly', () => {
		expect(service.fromEmail.email).toEqual('no-reply@stayapp.co');
		expect(service.supportEmail.email).toEqual('support@stayapp.com');
		expect(sendgrid.setApiKey).toHaveBeenCalledWith('test-api-key');
	});

	describe('sendDirectEmail', () => {
		it('should always send to support email regardless of the recipient', async () => {
			const emailOptions: SendDirectEmailOptions = {
				to: 'recipient@example.com',
				subject: 'Test Subject',
				text: 'Text content',
				html: '<p>HTML content</p>',
			};

			await service.sendDirectEmail(emailOptions);

			expect(sendgrid.send).toHaveBeenCalledWith(
				expect.objectContaining({
					to: 'support@stayapp.com',
					subject: 'Test Subject',
					text: 'Text content',
					html: '<p>HTML content</p>',
				}),
			);
		});

		it('should use custom from address when provided', async () => {
			const customFrom = { email: 'custom@example.com', name: 'Custom Sender' };

			await service.sendDirectEmail({
				to: 'recipient@example.com',
				subject: 'Subject',
				text: 'Text',
				html: 'HTML',
				from: customFrom,
			});

			expect(sendgrid.send).toHaveBeenCalledWith(
				expect.objectContaining({
					to: 'support@stayapp.com',
					from: customFrom,
				}),
			);
		});

		it('should handle scheduled emails with sendAt', async () => {
			const tomorrow = new Date();
			tomorrow.setDate(tomorrow.getDate() + 1);

			await service.sendDirectEmail({
				to: 'recipient@example.com',
				subject: 'Subject',
				text: 'Text',
				html: 'HTML',
				sendAt: tomorrow,
			});

			expect(sendgrid.send).toHaveBeenCalledWith(
				expect.objectContaining({
					to: 'support@stayapp.com',
					sendAt: Math.floor(tomorrow.getTime() / 1000),
				}),
			);
		});

		it('should throw errors from SendGrid', async () => {
			const mockError = new Error('SendGrid error');
			jest.spyOn(sendgrid, 'send').mockRejectedValueOnce(mockError);

			const promise = service.sendDirectEmail({
				to: 'recipient@example.com',
				subject: 'Subject',
				text: 'Text',
				html: 'HTML',
			});

			await expect(promise).rejects.toThrow('SendGrid error');
		});

		it('should not include CC and BCC in the sent email', async () => {
			await service.sendDirectEmail({
				to: 'original@example.com',
				cc: 'cc@example.com',
				bcc: 'bcc@example.com',
				subject: 'Subject',
				text: 'Text',
				html: 'HTML',
			});

			expect(sendgrid.send).toHaveBeenCalledWith(
				expect.objectContaining({
					to: 'support@stayapp.com',
				}),
			);
			// CC and BCC should not be included
			expect(sendgrid.send).not.toHaveBeenCalledWith(
				expect.objectContaining({
					cc: expect.anything(),
					bcc: expect.anything(),
				}),
			);
		});
	});
});
