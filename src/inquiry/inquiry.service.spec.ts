// Mock serialize-error module
jest.mock(
	'serialize-error',
	() => ({
		serializeError: (error: Error): Record<string, any> => ({
			name: error.name,
			message: error.message,
			stack: error.stack,
		}),
	}),
	{ virtual: true },
);

// Mock pino
jest.mock(
	'pino',
	() => ({
		pino: jest.fn().mockImplementation(() => ({
			info: jest.fn(),
			error: jest.fn(),
			warn: jest.fn(),
			debug: jest.fn(),
		})),
	}),
	{ virtual: true },
);

// Mock @loglayer/transport-datadog
jest.mock(
	'@loglayer/transport-datadog',
	() => ({
		DataDogTransport: jest.fn().mockImplementation(() => ({})),
	}),
	{ virtual: true },
);

import { Test, TestingModule } from '@nestjs/testing';
import { InquiryService } from './inquiry.service';
import { getModelToken } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { ListingService } from '../inventory/listing/services/listing.service';
import { GuestService } from '../guest/guest.service';
import { UserService } from '../user/user.service';
import { EmailService } from '../email/email.service';
import { MergedSearchService } from '../inventory/merged_search/merged-search.service';
import { AggregatorManagerService } from '../aggregator_manager/aggregator-manager.service';
import { Inquiry } from './inquiry.schema';
import { Listing, ListingBookingType } from '../inventory/listing/listing.schema';
import { User } from '../user/user.schema';
import mongoose from 'mongoose';

// Mock SendGrid to avoid sending actual emails
jest.mock('@sendgrid/mail');

/**
 * Tests for InquiryService focusing on the default message functionality
 *
 * These tests verify that:
 * 1. Empty messages are replaced with a randomly selected default message
 * 2. Whitespace-only messages are treated as empty
 * 3. Non-empty messages are preserved as-is
 * 4. The random selection produces different messages
 *
 * We mock Math.random to ensure predictable randomness in our tests
 */
describe('InquiryService', () => {
	let service: InquiryService;
	let originalMathRandom: () => number;

	const mockInquiryModel = {
		create: jest.fn(),
		aggregate: jest.fn(),
		findByIdAndUpdate: jest.fn(),
		findOneAndUpdate: jest.fn(),
		find: jest.fn(),
	};

	// Initialize mocks with proper mock functions
	const mockListingService = {
		findById: jest.fn(),
	};
	const mockGuestService = {
		findById: jest.fn(),
	};
	const mockUserService = {
		findById: jest.fn(),
	};
	const mockEmailService = {
		sendEmail: jest.fn().mockResolvedValue(undefined),
	};
	const mockMergedSearchService = {
		search: jest.fn(),
	};
	const mockAggregatorManagerService = {
		preSendInquiryEmailToHost: jest.fn(),
	};
	const mockConfigService = {
		get: jest.fn(),
	};

	// Default test objects
	const createTestObjects = () => {
		const hostId = new mongoose.Types.ObjectId();
		const listingId = new mongoose.Types.ObjectId();

		const host = {
			_id: hostId,
			email: 'host@example.com',
			firstName: 'Host',
			lastName: 'User',
			photos: [{ url: 'host.jpg' }],
			inquiryEmails: ['host@example.com'],
		} as unknown as User;

		const user = {
			_id: new mongoose.Types.ObjectId(),
			email: 'user@example.com',
			firstName: 'Guest',
			lastName: 'User',
			phone: '123456789',
		} as unknown as User;

		const listing = {
			id: listingId,
			content: {
				title: 'Test Property',
				photos: [{ url: 'property.jpg' }],
				location: {
					address: {
						city: 'Test City',
						country: 'US',
					},
					geoCode: {
						lat: 37.7749,
						lng: -122.4194,
					},
				},
			},
			location: [37.7749, -122.4194], // [lng, lat] array
			host: host,
			bookingType: ListingBookingType.Inquiry,
		} as unknown as Listing;

		return { host, user, listing, hostId, listingId };
	};

	beforeEach(async () => {
		// Reset all mocks
		jest.clearAllMocks();

		// Save original Math.random
		originalMathRandom = Math.random;
		// Replace Math.random with a controllable mock
		Math.random = jest.fn().mockReturnValue(0.5);

		// Set up config service mock responses
		mockConfigService.get.mockImplementation((key: string) => {
			const config = {
				CLIENT_URL: 'https://stay.com',
				BCC_INQUIRY_EMAIL: 'bcc@example.com',
			};
			return config[key];
		});

		// Set up merged search service mock responses
		mockMergedSearchService.search.mockResolvedValue({
			data: [
				{ id: 'prop1', content: { title: 'Property 1', photos: [{ url: 'photo1.jpg' }] } },
				{ id: 'prop2', content: { title: 'Property 2', photos: [{ url: 'photo2.jpg' }] } },
				{ id: 'prop3', content: { title: 'Property 3', photos: [{ url: 'photo3.jpg' }] } },
				{ id: 'prop4', content: { title: 'Property 4', photos: [{ url: 'photo4.jpg' }] } },
			],
		});

		// Mock AggregatorManagerService
		mockAggregatorManagerService.preSendInquiryEmailToHost.mockResolvedValue(undefined);

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				InquiryService,
				{ provide: getModelToken(Inquiry.name), useValue: mockInquiryModel },
				{ provide: ListingService, useValue: mockListingService },
				{ provide: GuestService, useValue: mockGuestService },
				{ provide: UserService, useValue: mockUserService },
				{ provide: EmailService, useValue: mockEmailService },
				{ provide: ConfigService, useValue: mockConfigService },
				{ provide: MergedSearchService, useValue: mockMergedSearchService },
				{ provide: AggregatorManagerService, useValue: mockAggregatorManagerService },
			],
		}).compile();

		service = module.get<InquiryService>(InquiryService);

		// Mock getRelevantPropertiesData to avoid complex mocking
		jest.spyOn(service, 'getRelevantPropertiesData').mockResolvedValue([
			{
				url: 'https://stay.com/property/1',
				title: 'Property 1',
				imageURL: 'photo1.jpg',
				price: '100/night',
			},
			{
				url: 'https://stay.com/property/2',
				title: 'Property 2',
				imageURL: 'photo2.jpg',
				price: '150/night',
			},
		]);
	});

	afterEach(() => {
		// Restore Math.random
		Math.random = originalMathRandom;
	});

	describe('sendInquiryEmails', () => {
		it('should use default message when message is empty', async () => {
			// Set a specific random value
			(Math.random as jest.Mock).mockReturnValue(0.2);

			const { host, user, listing, hostId, listingId } = createTestObjects();

			const inquiry = {
				id: new mongoose.Types.ObjectId(),
				listing: listingId,
				host: hostId,
				user: user._id,
				checkIn: '2023-06-01',
				checkOut: '2023-06-07',
				adults: 2,
				children: 0,
				guests: 2,
				message: '', // Empty message
			} as Inquiry;

			// Call the method to test
			await service.sendInquiryEmails(inquiry, listing, user, host);

			// Extract the email data from the mock call
			const callArgs = mockEmailService.sendEmail.mock.calls[0][0];
			const emailData = callArgs.data;

			// Verify a default message was used (not empty)
			expect(emailData.inquiry_message).not.toBe('');
			expect(emailData.inquiry_message.length).toBeGreaterThan(10);
			expect(Math.random).toHaveBeenCalled();
		});

		it('should use original message when message is not empty', async () => {
			const { host, user, listing, hostId, listingId } = createTestObjects();

			const originalMessage = 'This is my custom message for the host.';
			const inquiry = {
				id: new mongoose.Types.ObjectId(),
				listing: listingId,
				host: hostId,
				user: user._id,
				checkIn: '2023-06-01',
				checkOut: '2023-06-07',
				adults: 2,
				children: 0,
				guests: 2,
				message: originalMessage,
			} as Inquiry;

			// Call the method to test
			await service.sendInquiryEmails(inquiry, listing, user, host);

			// Extract the email data from the mock call
			const callArgs = mockEmailService.sendEmail.mock.calls[0][0];
			const emailData = callArgs.data;

			// Verify the original message was preserved
			expect(emailData.inquiry_message).toBe(originalMessage);
			// Math.random shouldn't be called for non-empty messages
			expect(Math.random).not.toHaveBeenCalled();
		});

		it('should treat whitespace-only message as empty', async () => {
			// Set a specific random value
			(Math.random as jest.Mock).mockReturnValue(0.4);

			const { host, user, listing, hostId, listingId } = createTestObjects();

			const inquiry = {
				id: new mongoose.Types.ObjectId(),
				listing: listingId,
				host: hostId,
				user: user._id,
				checkIn: '2023-06-01',
				checkOut: '2023-06-07',
				adults: 2,
				children: 0,
				guests: 2,
				message: '   ', // Whitespace-only message
			} as Inquiry;

			// Call the method to test
			await service.sendInquiryEmails(inquiry, listing, user, host);

			// Extract the email data from the mock call
			const callArgs = mockEmailService.sendEmail.mock.calls[0][0];
			const emailData = callArgs.data;

			// Verify a non-empty message was used
			expect(emailData.inquiry_message.trim()).not.toBe('');
			expect(Math.random).toHaveBeenCalled();
		});

		it('should select different messages based on randomization', async () => {
			const { host, user, listing, hostId, listingId } = createTestObjects();

			const createInquiry = () =>
				({
					id: new mongoose.Types.ObjectId(),
					listing: listingId,
					host: hostId,
					user: user._id,
					checkIn: '2023-06-01',
					checkOut: '2023-06-07',
					adults: 2,
					children: 0,
					guests: 2,
					message: '', // Empty message
				}) as Inquiry;

			// Test with different random values
			const randomValues = [0.1, 0.3, 0.5, 0.7, 0.9];
			const results = [];

			for (let i = 0; i < randomValues.length; i++) {
				// Reset and set a new random value for each test
				(Math.random as jest.Mock).mockReset();
				(Math.random as jest.Mock).mockReturnValue(randomValues[i]);
				mockEmailService.sendEmail.mockClear();

				await service.sendInquiryEmails(createInquiry(), listing, user, host);

				const callArgs = mockEmailService.sendEmail.mock.calls[0][0];
				const emailData = callArgs.data;

				results.push(emailData.inquiry_message);
			}

			// We should get at least 2 different messages with 5 different random values
			const uniqueMessages = new Set(results);
			expect(uniqueMessages.size).toBeGreaterThan(1);

			// All messages should be non-empty
			results.forEach((message) => {
				expect(message).toBeTruthy();
				expect(message.length).toBeGreaterThan(10);
			});
		});
	});
});
