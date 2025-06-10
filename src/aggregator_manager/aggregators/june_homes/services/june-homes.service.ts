import { Injectable, Logger, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AxiosError } from 'axios';
import { firstValueFrom } from 'rxjs';
import { Types } from 'mongoose';

// Interfaces
import { JuneHomesProperty, JuneHomesAddress } from '../interfaces/june-homes.types';

// Types
import {
	Listing,
	Bedroom,
	Bathroom,
	Bed,
	ListingBookingType,
	AdditionalLink,
} from '@/inventory/listing/listing.schema';

// Services
import { ListingService } from '@/inventory/listing/services/listing.service';
import { UserService } from '@/user/user.service';
import { MongoId } from '@/core/types';
import { HttpService } from '@nestjs/axios';

// cspell:words coliving diggs june
export enum JuneHomesFeedType {
	COLIVING = 'coliving',
}

@Injectable()
export class JuneHomesService {
	private readonly logger = new Logger(JuneHomesService.name);
	private readonly apiKey: string;
	private readonly feedUrl: string;
	private readonly leadApiUrl: string;

	constructor(
		private readonly configService: ConfigService,
		private readonly listingService: ListingService,
		private readonly userService: UserService,
		private readonly httpService: HttpService,
	) {
		this.feedUrl = this.configService.get<string>('JUNE_HOMES_COLIVING_FEED_URL');
		this.apiKey = this.configService.get<string>('JUNE_HOMES_API_KEY');
		if (!this.apiKey) {
			throw new Error('JUNE_HOMES_API_KEY is not configured');
		}

		this.leadApiUrl = this.configService.get<string>('JUNE_HOME_LEAD_API_URL');

		// Validate feed URLs
		if (!this.feedUrl) {
			throw new Error('JUNE_HOMES_COLIVING_FEED_URL is not configured');
		}

		if (!this.leadApiUrl) {
			throw new Error('JUNE_HOME_LEAD_API_URL is not configured');
		}
	}

	private getHeaders() {
		return {
			Authorization: `Bearer ${this.apiKey}`,
			'Content-Type': 'application/json',
			Accept: 'application/json',
		};
	}

	private handleAxiosError(error: AxiosError, operation: string) {
		if (error.response?.status === 401) {
			throw new UnauthorizedException('Invalid June Homes API key');
		}
		if (error.response?.status === 400) {
			throw new BadRequestException(error.response.data || 'Invalid request to June Homes API');
		}
		this.logger.error(`June Homes ${operation} error: ${error.message}`, error.stack);
		throw error;
	}

	/**
	 * Fetches the latest feed data from June Homes
	 * @returns Promise with an array of JuneHomesProperty
	 */
	async getFeedData(): Promise<JuneHomesProperty[]> {
		try {
			this.logger.log('Fetching June Homes feed data');
			const response = await firstValueFrom(this.httpService.get<{ data: JuneHomesProperty[] }>(this.feedUrl));
			const data = response as unknown as { data: JuneHomesProperty[] };
			this.logger.log(`Successfully fetched ${data.data.length} properties`);
			return data.data;
		} catch (error) {
			this.logger.error('Failed to fetch June Homes feed', error);
			if (error instanceof AxiosError) {
				this.handleAxiosError(error, 'feed fetch');
			}
			throw error;
		}
	}

	/**
	 * Maps basic listing information
	 */
	private mapBasicInfo(hostId: MongoId, hostOldAccountId: string, junHomeProperty: JuneHomesProperty) {
		const context = {
			parser: 'june-homes',
			partner_name: 'unknown',
			external_id: junHomeProperty.id?.toString() || '',
			operation: 'mapBasicInfo',
		};

		this.logger.debug(
			'mapping basic info',
			context,
			{
				hostId,
				junHomeId: junHomeProperty.id,
				name: junHomeProperty.name,
			},
			context,
		);

		return {
			host: hostId,
			hostId: hostOldAccountId,
			externalParentId: junHomeProperty.id?.toString() || '',
			bookingType: ListingBookingType.Inquiry,
			timezone: 'UTC',
			lastStatusUpdate: new Date(),
			provider: 'june-homes',
			providerType: 'pms' as const,
			roomType: junHomeProperty.room_type || 'unknown',
			fromPrice: junHomeProperty.prices.base_price,
			bookingDurationType: 'nightly',
			instantBookingTier: null,
			requestBookingTier: null,
			futureBookingMonths: 12,
			timezoneOffset: new Date().getTimezoneOffset(),
			lastAvailabilityUpdate: new Date(),
			created: new Date(),
			calendar: [],
			customRates: [],
			feeSchedules: [],
			level: 'key' as const,
			listingId: junHomeProperty.id?.toString() || '',
			policies: [],
			pricePeriods: [],
			repconfig: {},
			units: null,
			updated: new Date(),
			urlAlias: '',
			searchScore: 0,
			lastChangeAt: new Date(),
			lastChangeType: '',
			schemaUpdated: true,
			tags: [],
		};
	}

	/**
	 * Maps a June Homes property to the internal Listing format
	 * @param juneHome The June Homes property data
	 * @returns A Promise that resolves to a Listing object
	 */
	async mapJuneHomesListingToDBListing(juneHome: JuneHomesProperty): Promise<Listing> {
		const now = new Date();

		//  hardcoded june homes users, due the requirement doesn't need get from partner
		const host = await this.userService.findByEmail('junehomes@staywithstay.com');

		try {
			// Map basic listing information
			const listing = new Listing({
				...this.mapBasicInfo(host.id, host?.id?.toString() || '', juneHome),
				statusHistory: [
					{
						bookable: true,
						open: true,
						published: true,
						createdAt: now,
					},
				],
				additionalLinks: juneHome.application_url
					? [
							new AdditionalLink({
								_id: new Types.ObjectId(),
								id: new Types.ObjectId(),
								name: 'June Homes Application',
								url: juneHome.application_url,
								createdAt: now,
								updatedAt: now,
								toJSON: function () {
									return this;
								},
							}),
						]
					: [],
				cancellationPolicy: 'strict', // Default value
				content: {
					title: juneHome.name,
					description: juneHome.description || '',
					propertyType: juneHome.room_type,
					bedrooms: juneHome.bedrooms || 1, // Default to 1 if not provided
					amenities: juneHome.amenities?.map((a) => a.name) || [],
					bathrooms: 1, // Default value, adjust based on your needs
					bedsAirMattress: 0,
					bedsBunk: 0,
					bedsDouble: 0,
					bedsKing: 0,
					bedsQueen: 1, // Assuming at least one queen bed
					bedsSofa: 0,
					bedsTwin: 0,
					pool: false,
					smokingAllowed: false,
					specialTerms: '',
					squareFeet: juneHome.room_size || 0,
					view: '',
					childrenOk: 'yes',
					handicapAccessible: false,
					kitchen: 'yes',
					licenseCategories: [],
					licenses: [],
					petsAllowed: false,
					photos:
						juneHome.photos?.map((p, index) => ({
							photoId: index,
							url: p.link,
							title: juneHome.name,
							status: 'active',
							statusTokenId: '1',
							timestamp: now,
							order: index,
							width: 800,
							height: 600,
							dataType: null,
							tags: [],
							oldRecId: '',
							oldPhotoId: '',
						})) || [],
					roomConfigurations: [],
					timezone: null,
					sleepMax: juneHome.max_occupancy || 1,
					location: this.mapAddress(juneHome.address),
				},
				price: this.mapPrice(juneHome),
				lastChangeAt: now,
				lastChangeType: 'created',
				schemaUpdated: true,
			});

			// Add bedrooms and bathrooms
			listing.bedrooms = this.mapBedrooms(juneHome);
			listing.bathrooms = this.mapBathrooms(juneHome);

			this.logger.log(`Successfully mapped June Homes listing: ${juneHome.name} (${juneHome.id})`);

			return listing;
		} catch (error) {
			this.logger.error(`Failed to map June Homes listing ${juneHome.id}: ${error.message}`, error.stack);
			throw error;
		}
	}

	/**
	 * Maps June Homes address to internal location format
	 * @param address June Homes address object
	 * @returns Location object in internal format
	 */
	private mapAddress(address: JuneHomesAddress) {
		if (!address) {
			return {
				address: {
					city: '',
					province: '',
					postalCode: '',
					country: '',
					streetAddress: '',
					streetAddress2: '',
				},
				geoCode: {
					lat: 0,
					lng: 0,
				},
			};
		}

		return {
			address: {
				city: address.city || '',
				province: address.state || '',
				postalCode: address.zip || '',
				country: address.country || '',
				streetAddress: address.street || '',
				streetAddress2: '',
			},
			geoCode: {
				lat: address.latitude || 0,
				lng: address.longitude || 0,
			},
		};
	}

	/**
	 * Maps June Homes pricing to internal price format
	 * @param juneHome June Homes property
	 * @returns Price object in internal format
	 */
	private mapPrice(juneHome: JuneHomesProperty) {
		const basePrice = juneHome.prices?.base_price || 0;
		return {
			baseWeekdayPrice: basePrice,
			baseWeekendPrice: basePrice,
			baseWeeklyPrice: basePrice * 7,
			baseMonthlyPrice: basePrice * 30, // Approximate
			cleaningFee: 0,
			depositPercent: 0,
			serviceFeePercent: 0,
			taxPercent: 0,
			currency: 'USD',
			baseMinstay: 30, // Typical for coliving
			baseMaxstay: 365,
			bookingLeadHours: 24,
			blockCalendar: 0,
			nightlyTax: 0,
			other: 0,
		};
	}

	/**
	 * Maps June Homes property to bedrooms array
	 * @param juneHome June Homes property
	 * @returns Array of Bedroom objects
	 */
	private mapBedrooms(juneHome: JuneHomesProperty): Bedroom[] {
		const bedrooms: Bedroom[] = [];
		const now = new Date();
		const rooms = Array.isArray(juneHome.rooms) ? juneHome.rooms : [];

		// Create a default bedroom if no rooms are specified
		if (rooms.length === 0) {
			const bed = new Bed({
				_id: new Types.ObjectId(),
				id: new Types.ObjectId(),
				type: 'queen',
				count: juneHome.max_occupancy || 1,
				createdAt: now,
				updatedAt: now,
			});
			bed.toJSON = function () {
				return this;
			};

			const bedroom = new Bedroom({
				_id: new Types.ObjectId(),
				id: new Types.ObjectId(),
				type: 'bedroom',
				name: 'Bedroom',
				note: juneHome.description || '',
				beds: [bed],
				bedCount: juneHome.max_occupancy || 1,
				count: 1,
				createdAt: now,
				updatedAt: now,
			});
			bedroom.toJSON = function () {
				return this;
			};
			bedrooms.push(bedroom);
		} else {
			// Map each room to a bedroom
			rooms.forEach((room, index) => {
				const bed = new Bed({
					_id: new Types.ObjectId(),
					id: new Types.ObjectId(),
					type: 'queen',
					count: juneHome.max_occupancy || 1,
					createdAt: now,
					updatedAt: now,
				});
				bed.toJSON = function () {
					return this;
				};

				const bedroom = new Bedroom({
					_id: new Types.ObjectId(),
					id: new Types.ObjectId(),
					type: 'bedroom',
					name: room.name || `Room ${index + 1}`,
					note: room.description || '',
					beds: [bed],
					bedCount: juneHome.max_occupancy || 1,
					count: 1,
					createdAt: now,
					updatedAt: now,
				});
				bedroom.toJSON = function () {
					return this;
				};
				bedrooms.push(bedroom);
			});
		}

		return bedrooms;
	}

	/**
	 * Maps June Homes property to bathrooms array
	 * @param juneHome June Homes property
	 * @returns Array of Bathroom objects
	 */
	private mapBathrooms(juneHome: JuneHomesProperty): Bathroom[] {
		const now = new Date();
		const bathroom = new Bathroom({
			_id: new Types.ObjectId(),
			id: new Types.ObjectId(),
			type: juneHome.bathroom_type?.toLowerCase().includes('private') ? 'private' : 'shared',
			count: 1,
			createdAt: now,
			updatedAt: now,
		});
		bathroom.toJSON = function () {
			return this;
		};
		return [bathroom];
	}

	/**
	 * Fetches June Homes feed data and stores it in the database
	 * @returns Promise with the count of synced listings
	 */
	async syncJunHomesToDBListing(): Promise<{ success: boolean; syncedCount: number; error?: string }> {
		let syncedCount = 0;

		try {
			this.logger.log('Starting June Homes feed sync');

			// Fetch the latest feed data
			const properties: JuneHomesProperty[] = (await this.getFeedData()) || [];

			this.logger.log(`Fetched ${properties.length} properties from June Homes feed`);

			// Process each property
			for (const property of properties) {
				try {
					// Map the property june homes to listing database
					const listing = await this.mapJuneHomesListingToDBListing(property);

					// Check if listing already exists
					const existingListing = await this.listingService.findOne({
						externalParentId: property?.id?.toString() || '',
						provider: 'june-homes',
					});

					if (existingListing) {
						// Update existing listing
						await this.listingService.updateOne({ _id: existingListing._id }, { $set: listing });
					} else {
						// Create new listing
						await this.listingService.create({
							...listing,
							provider: 'june-homes',
							providerType: 'pms',
						});
					}

					syncedCount++;
				} catch (error) {
					this.logger.error(`Error processing property ${property.id}: ${error.message}`, error.stack);
					continue;
				}
			}

			this.logger.log(`Successfully synced ${syncedCount} out of ${properties.length} properties`);

			return { success: true, syncedCount };
		} catch (error) {
			const errorMsg = `Failed to sync June Homes feed: ${error.message}`;
			this.logger.error(errorMsg, error.stack);

			return {
				success: false,
				syncedCount,
				error: errorMsg,
			};
		}
	}
}
