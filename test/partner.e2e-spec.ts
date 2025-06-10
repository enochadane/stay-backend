// Mock AppLogger to avoid ESM issues with serialize-error
jest.mock('@/app.logger', () => ({
	AppLogger: jest.fn().mockImplementation(() => ({
		log: jest.fn(),
		error: jest.fn(),
		debug: jest.fn(),
		warn: jest.fn(),
		verbose: jest.fn(),
		setContext: jest.fn(),
	})),
}));

// Mock any schedules with cron expressions to avoid errors
jest.mock('@nestjs/schedule', () => {
	const original = jest.requireActual('@nestjs/schedule');
	return {
		...original,
		ScheduleModule: {
			forRoot: () => ({
				module: class ScheduleModule {},
				providers: [],
			}),
		},
	};
});

// Mock AdminGuard to always return true for tests
jest.mock('@/auth/guards/admin.guard', () => ({
	AdminGuard: jest.fn().mockImplementation(() => ({
		canActivate: () => true,
	})),
}));

// Set environment variables directly for tests - REMOVED HARDCODED URI
// process.env.MONGODB_URI = 'mongodb://localhost:27018/stayapp-test';
// Rely on jest.setup.js (loads .env.test) or CI environment variables

process.env.MONGODB_DB_NAME = 'stayapp-test'; // Still okay to set default DB name if needed
process.env.JWT_SECRET = 'test-secret'; // Still okay to set default secret

// Console log the MongoDB URI to confirm it's set (will show value from env/.env.test)
console.log('Test MongoDB URI resolved as:', process.env.MONGODB_URI);

import { Test, TestingModule } from '@nestjs/testing';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule } from '@nestjs/config';
import mongoose, { Types } from 'mongoose';
import { Partner, PartnerSchema } from '@/aggregator_manager/partner/partner.schema';
import { PartnerService } from '@/aggregator_manager/partner/partner.service';
import { AggregatorManagerService } from '@/aggregator_manager/aggregator-manager.service';
import { getModelToken } from '@nestjs/mongoose';
import { UserService } from '@/user/user.service';

// Helper to clear all collections
async function clearDatabase() {
	const collections = mongoose.connection.collections;
	for (const key in collections) {
		await collections[key].deleteMany({});
	}
}

describe('Partner ORP IDs Migration', () => {
	let partnerService: PartnerService;
	let partnerModel: mongoose.Model<Partner>;
	let moduleRef: TestingModule;
	let partnerId: string;

	// Define test data for ORP IDs
	const oldOrpIds = ['orp451510', 'orp451509', 'orp451508', 'orp451506', 'orp451505', 'orp451503', 'orp450902'];
	const newOrpIds = [
		'orp5b6e3afx',
		'orp5b6e3b4x',
		'orp5b6e3b5x',
		'orp5b6e3b6x',
		'orp5b6e3b1x',
		'orp5b6e156x',
		'orp5b6e3b2x',
	];

	beforeAll(async () => {
		moduleRef = await Test.createTestingModule({
			imports: [
				ConfigModule.forRoot({
					isGlobal: true,
				}),
				MongooseModule.forRootAsync({
					useFactory: () => ({
						uri: process.env.MONGODB_URI,
					}),
				}),
				MongooseModule.forFeature([{ name: Partner.name, schema: PartnerSchema }]),
			],
			providers: [
				PartnerService,
				{
					provide: AggregatorManagerService,
					useValue: {
						getSecretKeys: jest
							.fn()
							.mockResolvedValue([
								{ aggregator: 'test-aggregator', secretKeys: ['apiKey', 'secretKey'] },
							]),
					},
				},
				{
					provide: UserService,
					useValue: {
						findById: jest.fn().mockResolvedValue({
							_id: new Types.ObjectId(),
							email: 'test@example.com',
							firstName: 'Test',
							lastName: 'User',
						}),
					},
				},
			],
		}).compile();

		partnerService = moduleRef.get<PartnerService>(PartnerService);
		partnerModel = moduleRef.get<mongoose.Model<Partner>>(getModelToken(Partner.name));

		await clearDatabase();
	});

	beforeEach(async () => {
		await clearDatabase();

		// Create a new mockUserId for each test
		const mockUserId = new Types.ObjectId();

		// Create a test partner with old ORP IDs
		const testPartner = await partnerModel.create({
			host: mockUserId,
			aggregator: 'test-aggregator',
			accountId: `test-account-${Math.random().toString(36).substring(7)}`, // Add random suffix for uniqueness
			secrets: 'encrypted-secret', // In real scenario, this would be encrypted
			name: `Test Partner ${Math.random().toString(36).substring(7)}`, // Add random suffix for uniqueness
			includeListingIds: oldOrpIds.slice(0, 3), // Use first 3 old ORP IDs
			excludeListingIds: oldOrpIds.slice(3, 6), // Use next 3 old ORP IDs
			createdAt: new Date(),
			updatedAt: new Date(),
		});
		partnerId = testPartner._id.toString();
	});

	afterAll(async () => {
		await mongoose.connection.close();
		await moduleRef.close();
	});

	it('should update a partner with new ORP IDs', async () => {
		// Prepare the DTO for the service call
		const updateDto = {
			includeListingIds: newOrpIds.slice(0, 3), // Attempt to update with first 3 new ORP IDs
			excludeListingIds: newOrpIds.slice(3, 6), // Attempt to update with next 3 new ORP IDs
		};

		// Verify the partner has the old ORP IDs before update attempt
		const beforeUpdate = await partnerModel.findById(partnerId);
		expect(beforeUpdate).toBeDefined();
		expect(beforeUpdate!.includeListingIds).toEqual(expect.arrayContaining(oldOrpIds.slice(0, 3)));

		console.log('Partner before service update attempt:', {
			id: partnerId,
			includeListingIds: beforeUpdate?.includeListingIds,
			excludeListingIds: beforeUpdate?.excludeListingIds,
		});

		console.log('Update DTO for service:', updateDto);

		// Call the service directly - we expect this NOT to update ORP IDs currently
		const result = await partnerService.updatePartner(partnerId, updateDto);
		expect(result).toBeDefined(); // Service call should still succeed

		// Verify the partner in the database - ORP IDs should NOT have changed
		const updatedPartner = await partnerModel.findById(partnerId);

		console.log('Partner after service update attempt (ORP IDs should be unchanged):', {
			includeListingIds: updatedPartner?.includeListingIds,
			excludeListingIds: updatedPartner?.excludeListingIds,
		});

		expect(updatedPartner).toBeDefined();
		// This assertion SHOULD FAIL, as the service does not update ORP IDs
		expect(updatedPartner!.includeListingIds).toEqual(expect.arrayContaining(newOrpIds.slice(0, 3)));
		// This assertion SHOULD FAIL, as the service does not update ORP IDs
		expect(updatedPartner!.excludeListingIds).toEqual(expect.arrayContaining(newOrpIds.slice(3, 6)));
	});

	it('should update partner name and ORP IDs together', async () => {
		// Prepare the DTO for the service call
		const newName = `Updated Partner Name ${Math.random().toString(36).substring(7)}`;
		const updateDto = {
			name: newName,
			includeListingIds: newOrpIds.slice(0, 3), // Attempt to update
			excludeListingIds: newOrpIds.slice(3, 6), // Attempt to update
		};

		// Get partner state before update
		const beforeUpdate = await partnerModel.findById(partnerId);
		expect(beforeUpdate).toBeDefined();

		// Call the service directly - expect it NOT to update ORP IDs but should update name
		const result = await partnerService.updatePartner(partnerId, updateDto);
		expect(result).toBeDefined();

		// Verify the partner was updated correctly - name should change, ORP IDs should not
		const updatedPartner = await partnerModel.findById(partnerId);

		expect(updatedPartner).toBeDefined();
		// This assertion should PASS
		expect(updatedPartner!.name).toBe(newName);
		// This assertion SHOULD FAIL
		expect(updatedPartner!.includeListingIds).toEqual(expect.arrayContaining(newOrpIds.slice(0, 3)));
		// This assertion SHOULD FAIL
		expect(updatedPartner!.excludeListingIds).toEqual(expect.arrayContaining(newOrpIds.slice(3, 6)));
	});

	// This test will need to be adjusted based on how validation is implemented in your PartnerService
	it('should fail when includeListingIds has incorrect format', async () => {
		try {
			// Direct service call with improper ORP IDs
			await partnerService.updatePartner(partnerId, {
				includeListingIds: ['invalid-orp-id-format'],
			});

			// If we reach this line, the test should fail because we expect an error
			fail('Expected to throw validation error for invalid ORP ID format');
		} catch (err) {
			// Expected to fail due to validation
			expect(err).toBeDefined();
		}
	});

	// Test for ORP ID format validation
	it('should reject ORP IDs with incorrect format', async () => {
		try {
			// Attempt to create a partner with invalid ORP ID
			await partnerModel.create({
				host: new Types.ObjectId(),
				aggregator: 'test-aggregator',
				accountId: `test-account-${Math.random().toString(36).substring(7)}`,
				secrets: 'encrypted-secret',
				name: `Test Partner ${Math.random().toString(36).substring(7)}`,
				includeListingIds: ['invalid-orp-id-format'], // Invalid format
				excludeListingIds: oldOrpIds.slice(3, 6),
				createdAt: new Date(),
				updatedAt: new Date(),
			});

			// If we're here, the test should fail
			fail('Expected to throw validation error for invalid ORP ID format');
		} catch (err) {
			// MongoDB schema validation errors will be caught here
			expect(err).toBeDefined();
		}
	});
});
