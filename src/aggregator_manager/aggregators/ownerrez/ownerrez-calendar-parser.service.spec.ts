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
import { ListingCalendarService } from '@/inventory/listing/services/listing-calendar.service';
import { OwnerRezListing } from './ownerrez.types';
import { Listing } from '@/inventory/listing/listing.schema';
import { OwnerRezCalendarParserService } from './ownerrez-calendar-parser.service';

describe('OwnerRezCalendarParserService', () => {
	let service: OwnerRezCalendarParserService;
	let listingCalendarService: ListingCalendarService;

	// Mock OwnerRez listing data with calendar
	const mockOwnerRezListing = {
		externalId: 'or-123456',
		content: {
			externalId: 'content-123',
			adContent: {
				description: { text: { textValue: 'A beautiful vacation home' } },
				headline: { text: { textValue: 'Luxury Beach House' } },
			},
		},
		calendar: [
			{
				availabilityDefault: 'Y',
				dateRange: { beginDate: '2023-01-01', endDate: '2023-01-10' },
				maxStayDefault: '14',
				minStayDefault: '2',
				unitAvailabilityConfiguration: {
					availability: 'YYYNYYYYY',
					minStay: '2,2,2,3,2,2,2,2,2',
					maxStay: '14,14,14,14,14,14,14,14,14',
				},
			},
		],
		pricing: {
			currency: 'USD',
			nightlyRates: {
				fri: '250',
				mon: '200',
				sat: '250',
				sun: '200',
				thu: '200',
				tue: '200',
				wed: '200',
				nightlyOverrides: {
					override: [
						{
							amount: '300',
							nights: {
								range: [{ max: '2023-01-05', min: '2023-01-01' }],
							},
						},
					],
				},
			},
		},
	} as unknown as OwnerRezListing;

	beforeEach(async () => {
		const module: TestingModule = await Test.createTestingModule({
			providers: [
				OwnerRezCalendarParserService,
				{
					provide: ListingCalendarService,
					useValue: {
						createDefaultCalendarDate: jest.fn().mockReturnValue({
							price: 200,
							minStay: 2,
							maxStay: 14,
							checkInAllowed: true,
							checkOutAllowed: true,
						}),
						removeDefaultsFromCalendar: jest.fn().mockReturnValue([
							{
								date: '2023-01-01',
								blocked: false,
								price: 300,
								minStay: 2,
								maxStay: 14,
							},
							{
								date: '2023-01-03',
								blocked: true,
								price: 200,
								minStay: 2,
								maxStay: 14,
							},
						]),
					},
				},
			],
		}).compile();

		service = module.get<OwnerRezCalendarParserService>(OwnerRezCalendarParserService);
		listingCalendarService = module.get<ListingCalendarService>(ListingCalendarService);

		// Set up spies
		jest.spyOn(listingCalendarService, 'createDefaultCalendarDate');
		jest.spyOn(listingCalendarService, 'removeDefaultsFromCalendar');
	});

	it('should be defined', () => {
		expect(service).toBeDefined();
	});

	describe('parseCalendar', () => {
		it('should parse calendar data from OwnerRez listing', () => {
			// Arrange
			const listing = new Listing();

			// Act
			service.parseCalendar(mockOwnerRezListing, listing);

			// Assert
			expect(listingCalendarService.createDefaultCalendarDate).toHaveBeenCalled();
			expect(listingCalendarService.removeDefaultsFromCalendar).toHaveBeenCalled();
			expect(listing.defaultCalendarDate).toBeDefined();
			expect(listing.calendar).toHaveLength(2);
			expect(listing.calendar[0].date).toEqual('2023-01-01');
			expect(listing.calendar[0].price).toEqual(300);
			expect(listing.calendar[1].date).toEqual('2023-01-03');
			expect(listing.calendar[1].blocked).toBeTruthy();
		});

		it('should handle empty calendar data', () => {
			// Arrange
			const listing = new Listing();
			const emptyCalendarListing = {
				...mockOwnerRezListing,
				calendar: [],
			};

			// Act
			service.parseCalendar(emptyCalendarListing as OwnerRezListing, listing);

			// Assert
			expect(listingCalendarService.createDefaultCalendarDate).toHaveBeenCalled();
			expect(listingCalendarService.removeDefaultsFromCalendar).toHaveBeenCalled();
			expect(listing.defaultCalendarDate).toBeDefined();
			expect(listing.calendar).toBeDefined();
		});

		it('should detect monthly bookings and enforce 28-day minimum stay', () => {
			// Arrange
			const listing = new Listing();
			const monthlyBookingListing = {
				...mockOwnerRezListing,
				content: {
					...mockOwnerRezListing.content,
					adContent: {
						...mockOwnerRezListing.content.adContent,
						description: {
							text: {
								textValue: 'A beautiful vacation home, available for monthly booking only',
							},
						},
					},
				},
			};

			// Mock calendar service to capture the calendar array being generated
			let capturedCalendar: any[] = [];
			jest.spyOn(listingCalendarService, 'createDefaultCalendarDate').mockImplementation((calendar) => {
				capturedCalendar = calendar;
				return {
					price: 200,
					minStay: 28, // This should reflect our enforced min stay
					maxStay: 14,
					checkInAllowed: true,
					checkOutAllowed: true,
				};
			});

			// Act
			service.parseCalendar(monthlyBookingListing as OwnerRezListing, listing);

			// Assert
			expect(capturedCalendar.length).toBeGreaterThan(0);
			// All dates should have minStay of 28 due to monthly booking detection
			capturedCalendar.forEach((date) => {
				expect(date.minStay).toEqual(28);
			});
		});
	});
});
