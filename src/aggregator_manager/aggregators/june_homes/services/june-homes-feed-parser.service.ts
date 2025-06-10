import { Injectable } from '@nestjs/common';
import { Listing, ListingBookingType, Bed, Bedroom, AdditionalLink } from '@/inventory/listing/listing.schema';
import { Partner } from '@/aggregator_manager/partner/partner.schema';
import { MongoId } from '@/core/types';
import { Types } from 'mongoose';
import { AppLogger } from '@/app.logger';
import { IJuneHomesListing } from '../dto/junehomes-listing.dto';
import { JuneHomesRoom } from '../dto/junehomes-room.dto';

/**
 * Service for parsing June Homes feed data into the platform's listing format.
 * Handles transformation of property and room data from June Homes API format
 * to the internal listing schema.
 */
@Injectable()
export class JuneHomesFeedParserService {
	private readonly logger = new AppLogger(JuneHomesFeedParserService.name);

	constructor() {
		this.logger.setContext('JuneHomesFeedParser');
	}

	private mapRoomType(roomType: string): string {
		switch (roomType.toLowerCase()) {
			case 'bedroom':
			case 'bedroom suite':
				return 'bedroom';
			case 'bathroom':
				return 'bathroom';
			case 'kitchen':
				return 'kitchen';
			case 'living room':
				return 'living room';
			default:
				return 'other';
		}
	}

	private getBedTypeFromRoom(room: JuneHomesRoom): string {
		switch (room.bed_type.toLowerCase()) {
			case 'queen':
				return 'queen';
			case 'king':
				return 'king';
			case 'double':
				return 'double';
			case 'twin':
				return 'twin';
			case 'bunk':
				return 'bunk';
			case 'air mattress':
				return 'air mattress';
			case 'sofa':
				return 'sofa';
			default:
				return 'other';
		}
	}

	private updatePricesFromRooms(listing: Listing, rooms: JuneHomesRoom[]): void {
		const roomPrices = rooms.map((room) => {
			const price = room.prices?.['nightly'] || 0;
			return price;
		});
		const highestPrice = Math.max(...roomPrices);

		listing.price = {
			baseWeekdayPrice: highestPrice,
			baseWeekendPrice: highestPrice,
			baseWeeklyPrice: highestPrice * 7,
			baseMonthlyPrice: highestPrice * 30,
			cleaningFee: 0,
			depositPercent: 0,
			serviceFeePercent: 0,
			taxPercent: 0,
			currency: 'USD',
			baseMinstay: 1,
			baseMaxstay: 365,
			bookingLeadHours: 24,
			blockCalendar: 0,
			nightlyTax: 0,
			other: 0,
		};
	}

	private getLogContext(partner: Partner, externalId: string): Record<string, string> {
		return {
			partner: partner.name,
			externalId,
		};
	}

	private logMessage(
		level: 'info' | 'warn' | 'error',
		message: string,
		context: Record<string, string>,
		extraData?: Record<string, any>,
	): void {
		const logPrefix =
			`[JuneHomesParser][${context.partner}]` + (context.externalId ? `[${context.externalId}]` : '');
		const logMessage = `${logPrefix} ${message}`;

		if (extraData) {
			this.logger.debug(logMessage, context, extraData);
		} else {
			this.logger.debug(logMessage, context);
		}
	}

	async parseJuneHomesListing(partner: Partner, juneHomeData: IJuneHomesListing): Promise<Listing & Document> {
		const context = this.getLogContext(partner, (juneHomeData.id || 0)?.toString());
		this.logMessage('info', 'Parsing June Homes listing', context);
		const now = new Date();
		const hostId = partner.host as unknown as MongoId;

		try {
			const amenities = [
				...juneHomeData.amenities,
				...(juneHomeData.rooms?.flatMap((r) => r.amenities) || []),
			].map((amenity) => ({
				amenitySubCategoryKey: amenity.name,
				details: [
					{
						inputType: 'text',
						inputValue: amenity.name,
						amenityDetailKey: 'name',
					},
				],
			}));

			const bedrooms = (juneHomeData.rooms || []).map((room) => {
				const bedroom = new Bedroom({
					_id: new Types.ObjectId(),
					id: new Types.ObjectId(),
					type: this.mapRoomType(room.type),
					name: room.name || `Room ${room.id}`,
					note: juneHomeData.description || undefined,
					beds: [
						new Bed({
							type: this.getBedTypeFromRoom(room),
							count: room.max_occupancy,
						}),
					],
					bedCount: room.max_occupancy,
					count: 1,
					createdAt: now,
					updatedAt: now,
				});
				return bedroom;
			});

			const listing = new Listing({
				_id: new Types.ObjectId(),
				id: new Types.ObjectId(),
				hostId: hostId?.toString(),
				externalParentId: juneHomeData.id?.toString(),
				bookingType: ListingBookingType.Direct,
				futureBookingMonths: 12,
				timezoneOffset: new Date().getTimezoneOffset(),
				lastAvailabilityUpdate: now,
				created: now,
				updated: now,
				calendar: [],
				customRates: [],
				feeSchedules: [],
				statusHistory: [
					{
						bookable: true,
						open: true,
						published: true,
						createdAt: now,
					},
				],
				additionalLinks: juneHomeData.url
					? [
							new AdditionalLink({
								id: new Types.ObjectId(),
								name: 'June Homes',
								url: juneHomeData.url,
								createdAt: now,
								updatedAt: now,
							}),
						]
					: [],
				cancellationPolicy: 'strict',
				content: {
					title: juneHomeData.name,
					description: juneHomeData.description,
					propertyType: juneHomeData.property_type,
					bedrooms: bedrooms.length,
					amenities: amenities.map((amenity) => amenity.amenitySubCategoryKey),
					bathrooms: 0,
					bedsAirMattress: 0,
					bedsBunk: 0,
					bedsDouble: 0,
					bedsKing: 0,
					bedsQueen: 0,
					bedsSofa: 0,
					bedsTwin: 0,
					pool: false,
					smokingAllowed: false,
					specialTerms: '',
					squareFeet: 0,
					view: '',
					childrenOk: 'yes',
					handicapAccessible: false,
					kitchen: 'yes',
					licenseCategories: [],
					licenses: [],
					petsAllowed: false,
					photos: [],
					roomConfigurations: [],
					timezone: null,
					sleepMax: 0,
					location: {
						address: {
							city: juneHomeData.city,
							province: juneHomeData.state,
							postalCode: juneHomeData.zip,
							country: juneHomeData.country,
							streetAddress: '',
							streetAddress2: '',
						},
						geoCode: {
							lat: juneHomeData.latitude,
							lng: juneHomeData.longitude,
						},
					},
				},
				price: {
					baseWeeklyPrice: 0,
					baseMonthlyPrice: 0,
					baseWeekdayPrice: 0,
					baseWeekendPrice: 0,
					cleaningFee: 0,
					depositPercent: 0,
					nightlyTax: 0,
					other: 0,
					bookingLeadHours: 24,
					baseMinstay: 1,
					baseMaxstay: 365,
					currency: 'USD',
					blockCalendar: 0,
					serviceFeePercent: 0,
					taxPercent: 0,
				},
				lastChangeAt: now,
				lastChangeType: 'created',
				schemaUpdated: true,
			});

			// Update prices from room data
			this.updatePricesFromRooms(listing, juneHomeData.rooms || []);

			return listing as Listing & Document;
		} catch (error) {
			this.logMessage('error', `Failed to parse June Homes listing: ${error.message}`, context, {
				error_stack: error.stack,
			});
			throw error;
		}
	}
}
