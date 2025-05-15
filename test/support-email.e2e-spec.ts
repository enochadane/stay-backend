import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { ConfigService } from '@nestjs/config';
import { JoiValidationPipe } from '../src/core/pipes/joi-validation.pipe';
import { ParseJsonPipe } from '../src/core/pipes/parse-json.pipe';

// Mock sendgrid to avoid actually sending emails
jest.mock('@sendgrid/mail', () => {
	return {
		setApiKey: jest.fn(),
		send: jest.fn().mockResolvedValue([{ statusCode: 202 }]),
	};
});

describe('Support Email Endpoint (e2e)', () => {
	let app: INestApplication;

	beforeAll(async () => {
		const moduleFixture: TestingModule = await Test.createTestingModule({
			imports: [AppModule],
		})
			.overrideProvider(ConfigService)
			.useValue({
				get: jest.fn((key) => {
					const configValues = {
						SENDGRID_API_KEY: 'test-api-key',
						FROM_EMAIL: 'no-reply@stayapp.co',
						FROM_EMAIL_NAME: 'Stay',
						SUPPORT_EMAIL: 'support@stayapp.com',
						SUPPORT_EMAIL_NAME: 'Stay Support',
					};
					return configValues[key];
				}),
			})
			.compile();

		app = moduleFixture.createNestApplication();
		app.useGlobalPipes(
			new ParseJsonPipe(),
			new ValidationPipe({
				transform: true,
				whitelist: true,
				forbidNonWhitelisted: true,
			}),
			new ParseJsonPipe(),
			new JoiValidationPipe(),
		);

		app.setGlobalPrefix('api/v4');
		await app.init();
	});

	afterAll(async () => {
		await app.close();
	});

	it('/api/v4/support/email (POST) - should successfully send a support email', () => {
		const validPayload = {
			topic: 'Test Support Request',
			email: 'tester@example.com',
			phone: '123-456-7890',
			message: 'This is a test support request message.',
		};

		return request(app.getHttpServer())
			.post('/api/v4/support/email')
			.send(validPayload)
			.expect(201)
			.expect((res) => {
				expect(res.body).toEqual({
					success: true,
					message: 'Support email sent successfully',
				});
			});
	});

	it('/api/v4/support/email (POST) - should handle validation errors', () => {
		const invalidPayload = {
			// Missing required fields
			phone: '123-456-7890',
		};

		return request(app.getHttpServer())
			.post('/api/v4/support/email')
			.send(invalidPayload)
			.expect(400)
			.expect((res) => {
				expect(res.body).toHaveProperty('message');
				expect(res.body).toHaveProperty('errorCode', 'VALIDATION_ERROR');
			});
	});

	it('/api/v4/support/email (POST) - should validate email format', () => {
		const invalidEmailPayload = {
			topic: 'Test Support Request',
			email: 'not-an-email',
			message: 'This is a test support request message.',
		};

		return request(app.getHttpServer())
			.post('/api/v4/support/email')
			.send(invalidEmailPayload)
			.expect(400)
			.expect((res) => {
				expect(res.body).toHaveProperty('message');
				expect(res.body).toHaveProperty('errorCode', 'VALIDATION_ERROR');
			});
	});

	it('/api/v4/support/email (POST) - should work without optional phone field', () => {
		const noPhonePayload = {
			topic: 'Test Support Request',
			email: 'tester@example.com',
			message: 'This is a test support request message without phone.',
		};

		return request(app.getHttpServer())
			.post('/api/v4/support/email')
			.send(noPhonePayload)
			.expect(201)
			.expect((res) => {
				expect(res.body).toEqual({
					success: true,
					message: 'Support email sent successfully',
				});
			});
	});
});
