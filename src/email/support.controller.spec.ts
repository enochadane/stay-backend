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
import { SupportController } from './support.controller';
import { EmailService } from './email.service';
import { SupportEmailDto } from './dto/support-email.dto';
import sendgrid from '@sendgrid/mail';

describe('SupportController', () => {
	let controller: SupportController;

	// Mock email service with just the necessary properties
	const mockEmailService = {
		supportEmail: { email: 'support@stayapp.com' },
		fromEmail: { email: 'no-reply@stayapp.co' },
		sendDirectEmail: jest.fn().mockImplementation(async (options) => {
			await sendgrid.send(options);
			return [{ statusCode: 202 }];
		}),
	};

	beforeEach(async () => {
		jest.clearAllMocks();

		const module: TestingModule = await Test.createTestingModule({
			controllers: [SupportController],
			providers: [{ provide: EmailService, useValue: mockEmailService }],
		}).compile();

		controller = module.get<SupportController>(SupportController);
	});

	describe('POST /support/email', () => {
		it('should send a support email successfully', async () => {
			const dto: SupportEmailDto = {
				topic: 'Test Topic',
				email: 'user@example.com',
				phone: '123-456-7890',
				message: 'Test message',
			};

			const result = await controller.sendSupportEmail(dto);

			expect(mockEmailService.sendDirectEmail).toHaveBeenCalledWith(
				expect.objectContaining({
					to: mockEmailService.supportEmail.email,
					from: mockEmailService.fromEmail,
					subject: 'Support Request: Test Topic',
				}),
			);

			expect(sendgrid.send).toHaveBeenCalledWith(
				expect.objectContaining({
					to: 'support@stayapp.com',
					subject: expect.stringContaining('Test Topic'),
				}),
			);
			expect(result).toEqual({ success: true, message: 'Support email sent successfully' });
		});

		it('should handle missing phone number with "Not provided" text', async () => {
			const dto: SupportEmailDto = {
				topic: 'Topic',
				email: 'user@example.com',
				message: 'Message',
			};

			await controller.sendSupportEmail(dto);

			expect(mockEmailService.sendDirectEmail).toHaveBeenCalledWith(
				expect.objectContaining({
					text: expect.stringContaining('Phone: Not provided'),
					html: expect.stringContaining('Phone:</strong> Not provided'),
				}),
			);
		});

		it('should format message with line breaks in HTML', async () => {
			const dto: SupportEmailDto = {
				topic: 'Topic',
				email: 'user@example.com',
				message: 'Line 1\nLine 2',
			};

			await controller.sendSupportEmail(dto);

			expect(mockEmailService.sendDirectEmail).toHaveBeenCalledWith(
				expect.objectContaining({
					html: expect.stringContaining('Line 1<br>Line 2'),
				}),
			);
		});

		it('should throw an error when email service fails', async () => {
			const mockError = new Error('Email service error');
			mockEmailService.sendDirectEmail.mockRejectedValueOnce(mockError);

			const dto: SupportEmailDto = {
				topic: 'Topic',
				email: 'user@example.com',
				message: 'Message',
			};

			await expect(controller.sendSupportEmail(dto)).rejects.toThrow('Email service error');
		});
	});
});
