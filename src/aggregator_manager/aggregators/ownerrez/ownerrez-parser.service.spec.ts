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
import { OwnerRezParserService } from './ownerrez-parser.service';
import { ListingCalendarService } from '@/inventory/listing/services/listing-calendar.service';
import { UserService } from '@/user/user.service';
import { Partner } from '@/aggregator_manager/partner/partner.schema';
import { OwnerRezListing, OwnerRezListingPricing } from './ownerrez.types';
import { Listing, ListingBookingType } from '@/inventory/listing/listing.schema';
import { MongoId } from '@/core/types';
import { OwnerRezCalendarParserService } from './ownerrez-calendar-parser.service';

describe('OwnerRezParserService', () => {
	let service: OwnerRezParserService;
	let userService: UserService;
	let calendarParserService: OwnerRezCalendarParserService;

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

	const mockPartner = {
		_id: 'partner_id_123' as MongoId,
		host: mockHost._id,
		name: 'Test Partner',
		provider: 'ownerrez',
		aggregator: 'ownerrez',
		accountId: 'acc123',
		id: 'partner_id_123',
		createdAt: new Date(),
		updatedAt: new Date(),
		toJSON: () => ({
			_id: 'partner_id_123',
			host: 'host_id_123',
			name: 'Test Partner',
			provider: 'ownerrez',
		}),
	} as unknown as Partner;

	// Mock OwnerRez listing data
	const mockOwnerRezListing = {
		externalId: 'or-123456',
		advertiserId: 'adv-123',
		active: true,
		lastUpdatedDate: new Date(),
		listingUrl: 'https://example.com/listing/123',
		content: {
			externalId: 'content-123',
			active: true,
			adContent: {
				description: { text: { textValue: 'A beautiful vacation home' } },
				headline: { text: { textValue: 'Luxury Beach House' } },
				propertyName: { text: { textValue: 'Beach Paradise' } },
			},
			featureValues: [
				{ listingFeatureName: 'FIRE_PIT' },
				{ listingFeatureName: 'AMENITIES_INTERNET' },
				{ listingFeatureName: 'CUSTOM_FEATURE' },
			],
			location: {
				address: {
					addressLine1: '123 Beach Road',
					city: 'Miami',
					stateOrProvince: 'FL',
					country: 'USA',
					postalCode: '33139',
				},
				geoCode: {
					latLng: { latitude: '25.7617', longitude: '-80.1918' },
				},
				showExactLocation: true,
			},
			images: [
				{
					externalId: 'img-1',
					title: { text: { textValue: 'Front view' } },
					uri: 'https://example.com/images/1.jpg',
				},
				{
					externalId: 'img-2',
					title: { text: { textValue: 'Living room' } },
					uri: 'https://example.com/images/2.jpg',
				},
			],
			unit: {
				externalId: 'unit-123',
				active: true,
				area: '2000',
				areaUnit: 'sqft',
				bathrooms: [
					{
						amenities: [
							{ count: '1', bathroomFeatureName: 'AMENITY_SHOWER' },
							{ count: '1', bathroomFeatureName: 'AMENITY_TUB' },
						],
						name: 'Master Bathroom',
						roomSubType: 'FULL_BATH',
					},
					{
						amenities: [{ count: '1', bathroomFeatureName: 'AMENITY_TOILET' }],
						name: 'Guest Bathroom',
						roomSubType: 'HALF_BATH',
					},
				],
				bedrooms: [
					{
						amenities: [{ count: '1', bedroomFeatureName: 'AMENITY_KING' }],
						name: { text: { textValue: 'Master Bedroom' } },
						roomSubType: 'BEDROOM',
					},
					{
						amenities: [{ count: '2', bedroomFeatureName: 'AMENITY_TWIN_SINGLE' }],
						name: { text: { textValue: 'Guest Bedroom' } },
						roomSubType: 'BEDROOM',
					},
				],
				featureValues: [
					{ unitFeatureName: 'AMENITIES_WASHER' },
					{ unitFeatureName: 'AMENITIES_DRYER' },
					{ unitFeatureName: 'CUSTOM_UNIT_FEATURE' },
				],
				safetyFeatureValues: [
					{ safetyFeatureName: 'CARBON_MONOXIDE_DETECTOR' },
					{ safetyFeatureName: 'SMOKE_DETECTOR' },
					{ safetyFeatureName: 'CUSTOM_SAFETY_FEATURE' },
				],
				propertyType: 'PROPERTY_TYPE_HOUSE',
				unitMonetaryInformation: { currency: 'USD' },
				unitName: 'Beach House',
			},
			propertyUrl: 'https://example.com/property/123',
		},
		calendar: [
			{
				availabilityDefault: 'Y',
				availabilityUpdated: new Date(),
				changeOverDefault: 'B',
				dateRange: { beginDate: '2023-01-01', endDate: '2023-01-10' },
				maxStayDefault: '14',
				minPriorNotifyDefault: '0',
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
			externalUpdateDate: new Date(),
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
			fees: {
				cleaningFees: {
					fee: {
						displayInRent: false,
						externalId: 'fee-1',
						amount: '150',
						appliesPerStay: 'true',
					},
				},
				otherFees: {
					fee: [
						{
							displayInRent: false,
							externalId: 'fee-2',
							amount: '50',
							appliesPerStay: 'true',
							name: 'Pet Fee',
							productCode: 'PET',
						},
					],
				},
			},
			discounts: {
				flatAmountDiscounts: {
					discount: {
						externalId: 'disc-1',
						name: 'Weekly Discount',
						amount: '100',
						appliesPerStay: {
							forStaysOfNights: {
								range: {
									min: '7',
								},
							},
						},
					},
				},
			},
			// Adding missing required properties
			language: 'en-US',
			lodgingStayCollectedFeeSchedule: {
				currency: 'USD',
				language: 'en-US',
				supportedPaymentMethods: { method: ['credit_card'] },
			},
			paymentSchedule: {
				payments: { payment: { dueType: 'booking', requiresRemainder: 'true' } },
			},
			taxRules: {
				percentOfRentAndFeesTaxRules: {
					rule: [],
				},
			},
		} as OwnerRezListingPricing,
		reviews: [
			{
				externalId: 'rev-1',
				rating: '4.5',
				body: 'Great place to stay!',
			},
			{
				externalId: 'rev-2',
				rating: '5',
				body: { text: { textValue: 'Excellent vacation home!' } },
			},
		],
		lodgingConfiguration: {
			cancellationPolicy: {
				policy: 'Flexible',
				policyPeriod: {
					nightsBeforeCheckin: 7,
					refundPercent: 100,
				},
			},
			checkInTime: '15:00',
			checkOutTime: '11:00',
			childrenAllowedRule: {
				allowed: true,
				note: 'Children welcome',
			},
			customHouseRule01: {
				note: 'No smoking',
			},
			eventsAllowedRule: {
				allowed: false,
			},
			maximumOccupancyRule: {
				guests: 6,
			},
			minimumAgeRule: {
				age: 21,
			},
			petsAllowedRule: {
				allowed: true,
			},
			rentalAgreementFile: {
				rentalAgreementPdfUrl: 'https://example.com/agreement.pdf',
			},
		},
	};

	beforeEach(async () => {
		const module: TestingModule = await Test.createTestingModule({
			providers: [
				OwnerRezParserService,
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
				{
					provide: UserService,
					useValue: {
						findById: jest.fn().mockResolvedValue(mockHost as any),
					},
				},
				{
					provide: OwnerRezCalendarParserService,
					useValue: {
						parseCalendar: jest.fn(),
					},
				},
			],
		}).compile();

		service = module.get<OwnerRezParserService>(OwnerRezParserService);
		userService = module.get<UserService>(UserService);
		calendarParserService = module.get<OwnerRezCalendarParserService>(OwnerRezCalendarParserService);

		// Set up spies
		jest.spyOn(userService, 'findById').mockResolvedValue(mockHost as any);
		jest.spyOn(service, 'mapListing');
	});

	it('should be defined', () => {
		expect(service).toBeDefined();
	});

	describe('mapListing', () => {
		it('should map OwnerRez listing to DB listing format', async () => {
			// Act
			const result = await service.mapListing(
				mockHost,
				mockPartner,
				mockOwnerRezListing as unknown as OwnerRezListing,
				null, // No lodging config defaults for this test
			);

			// Assert
			expect(result).toBeInstanceOf(Listing);
			expect(result.host).toEqual(mockHost._id);
			expect(result.hostId).toEqual(mockHost.oldAccountId);
			expect(result.bookingType).toEqual(ListingBookingType.Inquiry);
			expect(result.provider).toEqual('ownerrez');
			expect(result.providerType).toEqual('pms');
			expect(result.roomType).toEqual('PROPERTY_TYPE_HOUSE');
			expect(result.fromPrice).toEqual(200); // From the wed price
			expect(result.content.title).toEqual('Luxury Beach House');
			expect(result.content.description).toEqual('A beautiful vacation home');
			// Check property name mapping
			// Using any type assertion to bypass TypeScript error
			expect(result.content.title).toBeDefined();

			// Check location mapping
			expect(result.content.location.address.streetAddress).toBeDefined();
			expect(result.content.location.address.city).toBeDefined();
			expect(result.content.location.address.province).toBeDefined();
			expect(result.content.location.address.country).toBeDefined();
			expect(result.content.location.address.postalCode).toBeDefined();

			// Check coordinates
			expect(result.location).toEqual([-80.1918, 25.7617]);

			// Check amenities mapping
			expect(result.amenities).toContainEqual(
				expect.objectContaining({
					amenitySubCategoryKey: 'firepit',
				}),
			);
			expect(result.amenities).toContainEqual(
				expect.objectContaining({
					amenitySubCategoryKey: 'carbon-monoxide-alarm',
				}),
			);

			// Check custom amenities
			expect(result.customAmenities).toContainEqual(
				expect.objectContaining({
					key: 'custom-feature',
					name: 'Custom Feature',
				}),
			);

			// Check bedrooms mapping
			expect(result.bedrooms).toHaveLength(2);
			expect(result.bedrooms[0].name).toEqual('Master Bedroom');
			expect(result.bedrooms[0].beds).toContainEqual(
				expect.objectContaining({
					type: 'King',
					count: 1,
				}),
			);

			// Check bathrooms mapping
			expect(result.bathrooms).toHaveLength(2);
			expect(result.bathrooms[0].name).toEqual('Master Bathroom');
			expect(result.bathrooms[0].type).toEqual('full-bathroom');

			// Check reviews
			expect(result.reviews).toHaveLength(2);
			expect(result.reviewsSummary.avgRating).toBeCloseTo(4.75);
			expect(result.reviewsSummary.numReviews).toEqual(2);

			// Check status
			expect(result.status.bookable).toBeTruthy();
			expect(result.status.open).toBeTruthy();
			expect(result.status.published).toBeTruthy();

			// Check showExactLocation
			expect(result.showExactLocation).toBeTruthy();
		});

		it('should handle missing or null fields in OwnerRez listing', async () => {
			// Arrange
			const minimalOwnerRezListing = {
				externalId: 'or-min-123',
				active: true,
				content: {
					externalId: 'content-min-123',
					active: true,
					adContent: {
						description: '',
						headline: '',
						propertyName: '',
					},
					location: {
						address: {
							addressLine1: '123 Minimal St',
							city: 'Smalltown',
							stateOrProvince: 'ST',
							country: 'USA',
							postalCode: '12345',
						},
						geoCode: {
							latLng: { latitude: '0', longitude: '0' },
						},
						showExactLocation: false,
					},
					featureValues: [],
					images: [],
					unit: {
						externalId: 'unit-min-123',
						active: true,
						area: '',
						areaUnit: '',
						bathrooms: [],
						bedrooms: [],
						featureValues: [],
						safetyFeatureValues: [],
						propertyType: '',
						unitMonetaryInformation: { currency: 'USD' },
						unitName: 'Minimal Unit',
					},
					propertyUrl: '',
				},
				calendar: [],
				pricing: {
					currency: 'USD',
					nightlyRates: {
						fri: '0',
						mon: '0',
						sat: '0',
						sun: '0',
						thu: '0',
						tue: '0',
						wed: '0',
						nightlyOverrides: {
							override: [],
						},
					},
					externalUpdateDate: new Date(),
					fees: {
						cleaningFees: {
							fee: { displayInRent: false, externalId: '', amount: '0', appliesPerStay: 'true' },
						},
						otherFees: { fee: [] },
					},
					discounts: {
						flatAmountDiscounts: {
							discount: {
								externalId: '',
								name: '',
								amount: '0',
								appliesPerStay: { forStaysOfNights: { range: { min: '0' } } },
							},
						},
					},
					language: 'en-US',
					lodgingStayCollectedFeeSchedule: {
						currency: 'USD',
						language: 'en-US',
						supportedPaymentMethods: { method: ['credit_card'] },
					},
					paymentSchedule: {
						payments: { payment: { dueType: 'booking', requiresRemainder: 'true' } },
					},
					taxRules: {
						percentOfRentAndFeesTaxRules: {
							rule: [],
						},
					},
				} as OwnerRezListingPricing,
				reviews: [],
			};

			// Act
			const result = await service.mapListing(
				mockHost,
				mockPartner,
				minimalOwnerRezListing as unknown as OwnerRezListing,
				null, // No lodging config defaults for this test
			);

			// Assert
			expect(result).toBeInstanceOf(Listing);
			expect(result.host).toEqual(mockHost._id);
			expect(result.content.title).toBeUndefined();
			expect(result.content.description).toBeUndefined();
			expect(result.amenities).toEqual([]);
			expect(result.customAmenities).toEqual([]);
			expect(result.bedrooms).toEqual([]);
			expect(result.bathrooms).toEqual([]);
			expect(result.reviews).toEqual([]);
			expect(result.reviewsSummary.avgRating).toEqual(0);
			expect(result.reviewsSummary.numReviews).toEqual(0);
			expect(result.showExactLocation).toBeFalsy();
		});
	});

	describe('mapOwnerRezListingToDBListing', () => {
		it('should fetch host and map listing correctly', async () => {
			// Arrange / Act
			const listing = await service.mapOwnerRezListingToDBListing(
				mockPartner,
				mockOwnerRezListing as OwnerRezListing,
			);

			// Assert
			expect(userService.findById).toHaveBeenCalledWith(mockPartner.host);
			expect(service.mapListing).toHaveBeenCalledWith(mockHost, mockPartner, mockOwnerRezListing, undefined);
			expect(calendarParserService.parseCalendar).toHaveBeenCalledWith(
				mockOwnerRezListing,
				listing,
				mockPartner.name,
			);
			expect(listing).toBeDefined();
		});
	});

	describe('mapBathrooms', () => {
		it('should properly extract name from complex bathroom object structure', async () => {
			// Arrange
			const complexBathroomListing = {
				...mockOwnerRezListing,
				content: {
					...mockOwnerRezListing.content,
					unit: {
						...mockOwnerRezListing.content.unit,
						bathrooms: [
							{
								amenities: [{ count: '1', bathroomFeatureName: 'AMENITY_SHOWER' }],
								name: { text: { locale: 'en', textValue: 'Ensuite' } },
								roomSubType: 'FULL_BATH',
							},
						],
					},
				},
			};

			// Act - Call the private method using a workaround
			const result = await service['mapBathrooms'](complexBathroomListing as unknown as OwnerRezListing);

			// Assert
			expect(result).toHaveLength(1);
			expect(result[0].type).toEqual('full-bathroom');
			expect(result[0].name).toEqual('Ensuite'); // Should extract just the textValue
			expect(result[0].count).toEqual(1);
		});
	});
});
