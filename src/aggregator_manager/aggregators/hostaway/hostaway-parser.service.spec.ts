// Mock AppLogger to avoid ES module issues
jest.mock('@/app.logger', () => {
	return {
		AppLogger: jest.fn().mockImplementation(() => ({
			debug: jest.fn(),
			log: jest.fn(),
			error: jest.fn(),
			warn: jest.fn(),
			verbose: jest.fn(),
			setContext: jest.fn(),
		})),
	};
});

import { Test, TestingModule } from '@nestjs/testing';
import { HostawayParserService } from './hostaway-parser.service';
import { ListingCalendarService } from '@/inventory/listing/services/listing-calendar.service';
import { UserService } from '@/user/user.service';
import { Partner } from '@/aggregator_manager/partner/partner.schema';
import { Listing, ListingBookingType } from '@/inventory/listing/listing.schema';
import { MongoId } from '@/core/types';
import { HostawayListing } from './hostaway.types';

describe('HostawayParserService', () => {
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
				{ id: 2, name: 'Queen' },
				{ id: 3, name: 'Twin' },
			],
			propertyTypes: [
				{ id: 1, name: 'Apartment' },
				{ id: 2, name: 'House' },
			],
		},
		toJSON: () => ({
			_id: 'partner_id_123',
			host: 'host_id_123',
			name: 'Test Partner',
			provider: 'hostaway',
		}),
	} as unknown as Partner;

	// Mock Hostaway listing with proper types
	const mockHostawayListing = {
		id: 12345,
		name: 'Beach House',
		description: 'Beautiful beach house with ocean views',
		address: '123 Beach Road',
		city: 'Miami',
		state: 'FL',
		zipcode: '33139',
		country: 'USA',
		lat: 25.7617,
		lng: -80.1918,
		price: 200,
		cleaningFee: 100,
		currencyCode: 'USD',
		instantBookable: true,
		roomType: 'entire_home',
		propertyTypeId: 2,
		bathroomsNumber: 2,
		bedroomsNumber: 3,
		personCapacity: 6,
		minNights: 2,
		maxNights: 14,
		checkInTimeStart: 15,
		checkInTimeEnd: 18,
		checkOutTime: 11,
		timeZoneName: 'America/New_York',
		listingAmenities: [
			{ id: 1, amenityId: 1, amenityName: 'Wifi' },
			{ id: 2, amenityId: 2, amenityName: 'Pool' },
			{ id: 3, amenityId: 3, amenityName: 'Pets allowed' },
		],
		listingBedTypes: [
			{ id: 1, bedroomNumber: 1, bedTypeId: 1, quantity: 1 },
			{ id: 2, bedroomNumber: 2, bedTypeId: 2, quantity: 1 },
			{ id: 3, bedroomNumber: 3, bedTypeId: 3, quantity: 2 },
		],
		listingImages: [
			{ id: 1, url: 'https://example.com/image1.jpg', sortOrder: 1, caption: 'Front view' },
			{ id: 2, url: 'https://example.com/image2.jpg', sortOrder: 2, caption: 'Living room' },
		],
		calendar: [
			{
				id: 'cal-1',
				date: '2024-08-01',
				status: 'available',
				isAvailable: 1,
				minimumStay: 2,
				maximumStay: 14,
				price: 200,
				note: 'Summer rate',
			},
			{
				id: 'cal-2',
				date: '2024-08-02',
				status: 'available',
				isAvailable: 1,
				minimumStay: 2,
				maximumStay: 14,
				price: 220,
				note: 'Summer rate',
			},
			{
				id: 'cal-3',
				date: '2024-08-03',
				status: 'booked',
				isAvailable: 0,
				minimumStay: 0,
				maximumStay: 0,
				price: 0,
				note: 'Booked',
			},
		],
		reviews: [
			{
				id: 'rev-1',
				rating: 5,
				title: 'Great stay',
				publicReview: 'Loved the property',
				guestName: 'John Smith',
				insertedOn: '2023-05-15T10:00:00Z',
			},
			{
				id: 'rev-2',
				rating: 4,
				title: 'Nice place',
				publicReview: 'Good property with minor issues',
				guestName: 'Jane Doe',
				insertedOn: '2023-06-20T11:30:00Z',
			},
		],
		averageReviewRating: 9,
		guestNightlyTax: 10,
		propertyRentTax: 5,
		squareMeters: 150,
	} as unknown as HostawayListing;

	// Now setup the test module with mocks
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
						removeDefaultsFromCalendar: jest.fn().mockReturnValue([
							{
								date: '2024-08-01',
								blocked: false,
								price: 200,
								minStay: 2,
								maxStay: 14,
								source: 'hostaway',
								sourceEventId: 'cal-1',
								notes: ['Summer rate'],
								checkInAllowed: true,
								checkOutAllowed: true,
							},
							{
								date: '2024-08-02',
								blocked: false,
								price: 220,
								minStay: 2,
								maxStay: 14,
								source: 'hostaway',
								sourceEventId: 'cal-2',
								notes: ['Summer rate'],
								checkInAllowed: true,
								checkOutAllowed: true,
							},
							{
								date: '2024-08-03',
								blocked: true,
								source: 'hostaway',
								sourceEventId: 'cal-3',
								notes: ['Booked'],
								checkInAllowed: true,
								checkOutAllowed: true,
							},
						]),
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

	describe('parseCalendar', () => {
		it('should parse calendar data from Hostaway listing and set it on the listing object', () => {
			// Arrange
			const listing = new Listing();

			// Act
			service.parseCalendar(mockHostawayListing, listing);

			// Assert
			expect(listingCalendarService.createDefaultCalendarDate).toHaveBeenCalled();
			expect(listingCalendarService.removeDefaultsFromCalendar).toHaveBeenCalled();
			expect(listing.defaultCalendarDate).toBeDefined();
			expect(listing.calendar).toBeDefined();

			// Verify the calendar was created with the correct data
			const calendarArg = (listingCalendarService.createDefaultCalendarDate as jest.Mock).mock.calls[0][0];
			expect(calendarArg.length).toBeGreaterThan(0);
			expect(calendarArg[0].date).toBeDefined();
			expect(calendarArg[0].source).toEqual('hostaway');
			expect(calendarArg[0].sourceEventId).toBeDefined();
		});

		it('should handle empty calendar data', () => {
			// Arrange
			const listing = new Listing();
			const emptyCalendarListing = { ...mockHostawayListing, calendar: [] };

			// Act
			service.parseCalendar(emptyCalendarListing as HostawayListing, listing);

			// Assert
			expect(listingCalendarService.createDefaultCalendarDate).toHaveBeenCalled();
			expect(listingCalendarService.removeDefaultsFromCalendar).toHaveBeenCalled();
			expect(listing.defaultCalendarDate).toBeDefined();
			expect(listing.calendar).toBeDefined();

			// Verify an empty calendar still produces calendar dates
			const calendarArg = (listingCalendarService.createDefaultCalendarDate as jest.Mock).mock.calls[0][0];
			expect(calendarArg.length).toBeGreaterThan(0);
		});
	});

	describe('mapHostawayListingToDBListing', () => {
		it('should map a complete Hostaway listing to DB listing format', async () => {
			// Act
			const result = await service.mapHostawayListingToDBListing(mockPartner, mockHostawayListing);

			// Assert
			expect(userService.findById).toHaveBeenCalledWith(mockPartner.host);
			expect(result).toBeInstanceOf(Listing);

			// Check basic properties
			expect(result.host).toEqual(mockHost._id);
			expect(result.hostId).toEqual(mockHost.oldAccountId);
			expect(result.bookingType).toEqual(ListingBookingType.Inquiry);
			expect(result.provider).toEqual('hostaway');
			expect(result.providerType).toEqual('pms');
			expect(result.roomType).toEqual('entire_home');
			expect(result.fromPrice).toEqual(200);

			// Check content mapping
			expect(result.content.title).toEqual('Beach House');
			expect(result.content.description).toEqual('Beautiful beach house with ocean views');

			// Check location mapping
			expect(result.content.location.address.streetAddress).toEqual('123 Beach Road');
			expect(result.content.location.address.city).toEqual('Miami');
			expect(result.content.location.address.province).toEqual('FL');
			expect(result.content.location.address.country).toEqual('USA');
			expect(result.content.location.address.postalCode).toEqual('33139');

			// Check coordinates
			expect(result.location).toEqual([-80.1918, 25.7617]);

			// Check bedrooms and bathrooms
			expect(result.bedrooms.length).toEqual(3);
			expect(result.bathrooms.length).toEqual(2);

			// Check calendar
			expect(result.defaultCalendarDate).toBeDefined();
			expect(result.calendar).toBeDefined();

			// Check reviews
			expect(result.reviews.length).toEqual(2);
			expect(result.reviewsSummary.avgRating).toEqual(4.5); // 9/2 since Hostaway uses 0-10 scale

			// Check cicoTimes
			expect(result.cicoTimes.checkInStart).toEqual(15 * 60 * 60);
			expect(result.cicoTimes.checkInEnd).toEqual(18 * 60 * 60);
			expect(result.cicoTimes.checkOut).toEqual(11 * 60 * 60);

			// Check photos
			expect(result.content.photos.length).toEqual(2);
			expect(result.content.photos[0].url).toEqual('https://example.com/image1.jpg');
			expect(result.content.photos[0].title).toEqual('Front view');

			// Check price settings
			expect(result.price.currency).toEqual('USD');
			expect(result.price.cleaningFee).toEqual(100);
			expect(result.price.nightlyTax).toEqual(10);
			expect(result.price.taxPercent).toEqual(5);
		});

		it('should handle missing or null fields in Hostaway listing', async () => {
			// Arrange
			const minimalHostawayListing = {
				id: 12345,
				name: 'Minimal Listing',
				address: '123 Street',
				city: 'City',
				state: 'State',
				country: 'Country',
				price: 100,
				lat: 0,
				lng: 0,
				currencyCode: 'USD',
				calendar: [],
				listingAmenities: [],
				listingBedTypes: [],
				listingImages: [],
				reviews: [],
			} as unknown as HostawayListing;

			// Act
			const result = await service.mapHostawayListingToDBListing(mockPartner, minimalHostawayListing);

			// Assert
			expect(result).toBeInstanceOf(Listing);
			expect(result.host).toEqual(mockHost._id);
			expect(result.content.title).toEqual('Minimal Listing');

			// Verify missing fields are handled properly
			expect(result.bedrooms).toEqual([]);
			expect(result.bathrooms).toHaveLength(0);
			expect(result.content.photos).toEqual([]);
			expect(result.reviews).toEqual([]);
			expect(result.reviewsSummary.avgRating).toEqual(0);
			expect(result.reviewsSummary.numReviews).toEqual(0);
		});

		it('should map amenities correctly', async () => {
			// Arrange
			jest.mock('./hostaway.constants', () => ({
				HostAwayAmenitiesMapping: [
					{ id: 1, amenitySubCategoryKey: 'wifi', details: [] },
					{ id: 2, amenitySubCategoryKey: 'pool', details: [] },
					{ id: 3, amenitySubCategoryKey: 'pets-allowed', details: [] },
				],
			}));

			// Act
			const result = await service.mapHostawayListingToDBListing(mockPartner, mockHostawayListing);

			// Assert
			// Check that custom amenities and mapped amenities are processed
			expect(result.amenities).toBeDefined();
			expect(result.customAmenities).toBeDefined();

			// Since we're mocking, we just verify the right properties exist
			expect(result.aggregatorAmenities).toEqual(mockHostawayListing.listingAmenities);

			// Check pets are allowed based on amenities
			expect(result.content.petsAllowed).toBeTruthy();
		});
	});
});
