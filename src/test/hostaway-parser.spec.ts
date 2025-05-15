import { Test, TestingModule } from '@nestjs/testing';
import { HostawayParserService } from '../aggregator_manager/aggregators/hostaway/hostaway-parser.service';
import { ListingCalendarService } from '../inventory/listing/services/listing-calendar.service';
import { UserService } from '../user/user.service';
import { MongoId } from '../core/types';
import { Partner } from '../aggregator_manager/partner/partner.schema';
import { Listing } from '../inventory/listing/listing.schema';
import * as fs from 'fs';
import * as path from 'path';

describe('HostawayParserService - Bad Listing Test', () => {
	let service: HostawayParserService;
	let listingCalendarService: ListingCalendarService;
	let userService: UserService;

	// Mock host user
	const mockHost = {
		_id: 'host_id_123' as MongoId,
		id: 'host_id_123',
		email: 'host@example.com',
		createdAt: new Date(),
		updatedAt: new Date(),
		oldAccountId: 'host123',
		toJSON: () => ({
			_id: 'host_id_123',
			id: 'host_id_123',
			email: 'host@example.com',
			oldAccountId: 'host123',
		}),
	};

	// Mock partner
	const mockPartner = {
		_id: 'partner_id_123' as MongoId,
		host: mockHost._id,
		name: 'Test Partner',
		provider: 'hostaway',
		aggregator: 'hostaway',
		accountId: 'acc123',
		id: 'partner_id_123',
		createdAt: new Date(),
		updatedAt: new Date(),
		memory: {
			bedTypes: [
				{ id: 1, name: 'King' },
				{ id: 18, name: 'King' },
				{ id: 24, name: 'Queen' },
				{ id: 4, name: 'Trundle' },
				{ id: 32, name: 'Sofa bed' },
			],
			propertyTypes: [
				{ id: 6, name: 'Condo' },
				{ id: 9, name: 'Chalet' },
			],
		},
		toJSON: () => ({
			_id: 'partner_id_123',
			host: 'host_id_123',
			name: 'Test Partner',
			provider: 'hostaway',
		}),
	} as unknown as Partner;

	// Setup the test module with mocks
	beforeEach(async () => {
		const module: TestingModule = await Test.createTestingModule({
			providers: [
				HostawayParserService,
				{
					provide: ListingCalendarService,
					useValue: {
						createDefaultCalendarDate: jest.fn().mockReturnValue({
							price: 200,
							minStay: 2,
							maxStay: 14,
							checkInAllowed: true,
							checkOutAllowed: true,
							currency: 'USD',
							notes: [],
						}),
						removeDefaultsFromCalendar: jest.fn().mockReturnValue([]),
					},
				},
				{
					provide: UserService,
					useValue: {
						findById: jest.fn().mockResolvedValue(mockHost as any),
					},
				},
			],
		}).compile();

		service = module.get<HostawayParserService>(HostawayParserService);
		listingCalendarService = module.get<ListingCalendarService>(ListingCalendarService);
		userService = module.get<UserService>(UserService);

		// Set up spies
		jest.spyOn(listingCalendarService, 'createDefaultCalendarDate');
		jest.spyOn(listingCalendarService, 'removeDefaultsFromCalendar');
		jest.spyOn(userService, 'findById').mockResolvedValue(mockHost as any);
	});

	it('should be defined', () => {
		expect(service).toBeDefined();
	});

	describe('process bad listing', () => {
		it('should successfully process a real-world bad listing', async () => {
			// Load the bad listing data from JSON file
			const badListingPath = path.resolve(
				__dirname,
				'../../src/aggregator_manager/aggregators/hostaway/bad-listing.json',
			);
			const badListingData = JSON.parse(fs.readFileSync(badListingPath, 'utf8'));

			// Extract the first listing from the result array
			const hostawayListing = badListingData.metadata[0].raw_response.result[0];

			// Process the listing
			const result = await service.mapHostawayListingToDBListing(mockPartner, hostawayListing);

			// Verify it creates a valid listing
			expect(result).toBeInstanceOf(Listing);

			// Log key fields to help with debugging
			console.log('Processed listing:', {
				id: result.listingId,
				title: result.content?.title,
				description: result.content?.description?.substring(0, 100) + '...',
				name: hostawayListing.name,
				originalDescription: hostawayListing.description?.substring(0, 100) + '...',
			});

			// Check that title and description were properly mapped
			expect(result.content?.title).toBe(hostawayListing.name);
			expect(result.content?.description).toBe(hostawayListing.description);

			// Check that property type is mapped correctly
			const expectedPropertyType = mockPartner.memory.propertyTypes.find(
				(type) => type.id === hostawayListing.propertyTypeId,
			)?.name;
			expect(result.content?.propertyType).toBe(expectedPropertyType);

			// Verify photos were mapped
			expect(result.content?.photos?.length).toBe(hostawayListing.listingImages?.length || 0);

			// Return successful result
			return result;
		});

		it('should handle missing name by using default "Property {id}"', async () => {
			// Load the bad listing data from JSON file
			const badListingPath = path.resolve(
				__dirname,
				'../../src/aggregator_manager/aggregators/hostaway/bad-listing.json',
			);
			const badListingData = JSON.parse(fs.readFileSync(badListingPath, 'utf8'));

			// Extract the first listing and remove the name field
			const hostawayListing = badListingData.metadata[0].raw_response.result[0];
			const modifiedListing = {
				...hostawayListing,
				name: null,
				description: null,
			};

			// Process the listing
			const result = await service.mapHostawayListingToDBListing(mockPartner, modifiedListing);

			// Check that missing fields were handled properly
			console.log('Title:', result.content?.title);

			// This is what we'd expect with a proper fallback implementation
			expect(result.content?.title).toBe(`Property ${modifiedListing.id}`);
			expect(result.content?.description).toBe('');

			return result;
		});

		it('should have the exact name "313 Cachet Crossing" and correct description', async () => {
			// Load the bad listing data from JSON file
			const badListingPath = path.resolve(
				__dirname,
				'../../src/aggregator_manager/aggregators/hostaway/bad-listing.json',
			);
			const badListingData = JSON.parse(fs.readFileSync(badListingPath, 'utf8'));

			// Extract the first listing from the result array
			const hostawayListing = badListingData.metadata[0].raw_response.result[0];

			// Process the listing
			const result = await service.mapHostawayListingToDBListing(mockPartner, hostawayListing);

			// Verify exact name match
			expect(result.content?.title).toBe('313 Cachet Crossing');

			// The expected description (first paragraph for easier verification)
			const expectedDescriptionStart =
				'Welcome to this charming 3 bedroom, 2 bathroom condo located directly at the bottom of the ski hill for a ski in/ski out experience. This spacious condo can accommodate up to 7 guests comfortably.';

			// Verify description starts with the expected text
			expect(result.content?.description.startsWith(expectedDescriptionStart)).toBe(true);

			// Verify full description length to ensure nothing was truncated
			expect(result.content?.description.length).toBeGreaterThan(2000);

			// Log first 100 chars for visual confirmation
			console.log('Description starts with:', result.content?.description.substring(0, 100));

			return result;
		});
	});
});
