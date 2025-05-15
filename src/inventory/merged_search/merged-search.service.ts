import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { Axios } from 'axios';
import { BusinessError } from '@/common/business-error';
import { JwtService } from '@nestjs/jwt';
import dayjs from 'dayjs';
import { SearchService } from '../listing/services/search.service';
import { BookingComService } from '../booking_com/booking-com.service';
import { PointSearchFilterDto } from '../dto/search.dto';
import { getDistance } from 'geolib';
import { GeolibInputCoordinates } from 'geolib/es/types';
import { MergedSearchDto } from './dto/merged-search.dto';
import { StayToBookingComAccommodationTypeMapping } from '../booking_com/booking-com.constants';
import { MongoId } from '@/core/types';
import { SortOrder } from '@/common/filter.dto';

/**
 * Service class for handling unified search across multiple sources.
 * Implements advanced search functionality that combines results
 * from various property sources and listing types. Supports
 * complex filtering, result merging, and deduplication while
 * maintaining consistent sorting and relevance scoring.
 */
@Injectable()
export class MergedSearchService {
	readonly logger = new AppLogger(MergedSearchService.name);
	axios: Axios;

	constructor(
		private readonly staySearchService: SearchService,
		private readonly bookingComService: BookingComService,
		private readonly jwtService: JwtService,
	) {}

	/**
	 * @param dto MergedSearchDto
	 * @param zoomOut number
	 * @param userId MongoId | undefined
	 * @returns Promise<{data: any[], hasMore: boolean, bookingComNextPage?: string, error?: any, priceScore?: number}>
	 */
	async search(dto: MergedSearchDto, zoomOut = 0, userId?: MongoId) {
		// remove redawning from providers
		dto.providers = dto.providers || [];
		dto.providers = dto.providers.filter((provider) => provider !== 'redawning');
		dto.providers = dto.providers?.length
			? dto.providers
			: ['booking.com', 'stayapp', 'hostaway', 'ownerrez', 'nextpax'];

		this.handleExcludedCoordinates(dto);
		dto.limit = dto.limit || 10;

		const children = Array.isArray(dto.guests.children)
			? dto.guests.children
			: Array(dto.guests.children).filter((v) => v);

		if ((dto.price?.minimum || dto.price?.maximum) && !dto.currency) {
			throw new BusinessError('BAD_REQUEST', 'Currency is required when price is provided');
		}
		const stayResults = await this.staySearch(dto, children, userId);
		let bookingResults: {
			nextPage?: string;
			data: Array<any>;
			error?: any;
		} = { data: [] };

		// Check if Hotels filter is selected (hotel, boutique-hotel, or resort property types)
		const hotelPropertyTypes = ['hotel', 'boutique-hotel', 'resort'];
		const hasHotelFilter = dto.propertyTypes?.some((propertyType) => hotelPropertyTypes.includes(propertyType));

		// Only use Booking.com if hotel filter is selected and no roomTypes or scottStay filters are applied
		const canUseBookingCom = hasHotelFilter && !dto.roomTypes?.length && !dto.scottStay;

		if (stayResults.paginatedResults.length < dto.limit && canUseBookingCom) {
			bookingResults = await this.bookingComSearch(
				dto,
				children,
				Math.ceil((dto.limit - stayResults.paginatedResults.length) / 10) * 10,
			);
		}

		const data = [...stayResults.paginatedResults, ...(bookingResults?.data || [])];
		if (data.length === 0 && zoomOut < 5 && dto.expandRadius && dto.coordinates.radius < 40.2336) {
			// 25 miles
			return this.search(
				{ ...dto, coordinates: { ...dto.coordinates, radius: dto.coordinates.radius * 2 } },
				++zoomOut,
				userId,
			);
		}
		return {
			data,
			hasMore: stayResults.totalCount > dto.limit + (dto.skip || 0) || !!bookingResults?.nextPage,
			bookingComNextPage: bookingResults?.nextPage,
			error: stayResults.error || bookingResults.error,
			priceScore: stayResults.priceScore,
		};
	}

	/**
	 * @param dto MergedSearchDto
	 * @returns void
	 */
	private handleExcludedCoordinates(dto: MergedSearchDto) {
		const excludeRedawningAndBookingComCoordinates = [
			{ latitude: 26.1415168077775, longitude: -81.79539825681947, radius: 80.4672 }, // 50 miles from Naples
			{ latitude: 23.158106374042305, longitude: -109.92694148701301, radius: 80.4672 }, // 50 miles from Cabo San Lucas
		];

		for (const excludeCoordinate of excludeRedawningAndBookingComCoordinates) {
			const distance = getDistance(dto.coordinates as GeolibInputCoordinates, excludeCoordinate) / 1000;
			if (distance < excludeCoordinate.radius) {
				if (dto.coordinates.radius + distance < 2 * excludeCoordinate.radius) {
					dto.providers = ['stayapp', 'hostaway', 'ownerrez', 'nextpax'];
					this.logger.log(
						`Excluding booking.com and redawning because of its proximity to \
					${JSON.stringify(excludeCoordinate)} is ${distance} km \
					which is less than ${excludeCoordinate.radius} km.`,
					);
					break;
				}
			}
		}
	}

	/**
	 * @param dto MergedSearchDto
	 * @param children any[]
	 * @param userId MongoId | undefined
	 * @returns Promise<{paginatedResults: any[], totalCount: number, error?: any, priceScore?: number}>
	 */
	private async staySearch(dto: MergedSearchDto, children: any[], userId?: MongoId) {
		const stayappFilter: PointSearchFilterDto = {
			where: {
				distanceInKm: dto.coordinates.radius,
				adults: dto.guests.adults,
				children: children.length,
				checkIn: dto.checkIn,
				checkOut: dto.checkOut,
				latitude: dto.coordinates.latitude,
				longitude: dto.coordinates.longitude,
				price: dto.price,
				providers: dto.providers,
				minimumBeds: dto.minimumBeds,
				minimumBathrooms: dto.minimumBathrooms,
				propertyTypes: dto.propertyTypes,
				roomTypes: dto.roomTypes,
				scottStay: dto.scottStay,
			},
			limit: dto.limit,
			skip: dto.skip,
			sort: dto.sort,
		};

		let stayResults: { paginatedResults: Array<any>; totalCount: number; error?: any; priceScore?: number } = {
			paginatedResults: [],
			totalCount: 0,
			error: null,
			priceScore: 0,
		};

		try {
			stayResults = await this.staySearchService.pointSearch(stayappFilter, true, false, userId);
		} catch (error) {
			this.logger.error(error);
			stayResults.error = error?.response ? error.response : error;
		}

		return stayResults;
	}

	/**
	 * @param dto MergedSearchDto
	 * @param children any[]
	 * @param rows number
	 * @returns Promise<{nextPage?: string, data: any[], error?: any}>
	 */
	private async bookingComSearch(dto: MergedSearchDto, children: any[], rows: number) {
		let bookingResults: { nextPage?: string; data: Array<any>; error?: any } = { data: [] };

		let bookingComSort: { by: string; direction: 'ascending' | 'descending' };
		if (dto.sort?.field === 'price') {
			bookingComSort = { by: 'price', direction: dto.sort.order === SortOrder.DESC ? 'descending' : 'ascending' };
		} else if (dto.sort?.field === 'rating') {
			bookingComSort = {
				by: 'review_score',
				direction: dto.sort.order === SortOrder.DESC ? 'descending' : 'ascending',
			};
		}

		const bookingComPagePayload = dto.bookingComNextPage ? this.jwtService.decode(dto.bookingComNextPage)?.p : null;
		if (dto.bookingComNextPage && !bookingComPagePayload) {
			throw new BusinessError('BAD_REQUEST', 'Invalid page token');
		}
		const payload = bookingComPagePayload || {
			booker: dto.booker,
			checkin: dto.checkIn ? dto.checkIn : dayjs().add(1, 'day').format('YYYY-MM-DD'),
			checkout: dto.checkOut ? dto.checkOut : dayjs().add(2, 'day').format('YYYY-MM-DD'),
			coordinates: dto.coordinates,
			guests: {
				number_of_adults: dto.guests.adults,
				number_of_rooms: dto.guests.rooms,
				children,
			},
			rows,
			accommodation_facilities: dto.accommodationFacilities,
			accommodation_types: dto.propertyTypes
				?.flatMap((type) => StayToBookingComAccommodationTypeMapping[type])
				.filter(Boolean),
			// room_types: dto.roomTypes?.flatMap((type) => StayToBookingComRoomTypeMapping[type]),
			dormitories: dto.dormitories,
			currency: dto.currency,
			price: dto.price,
			rating: {
				minimum_review_score: dto.rating?.minimumReviewScore || 0,
				stars: dto.rating?.stars || [],
			},
			extras: ['products'],
			sort: bookingComSort,
			// offset: dto.skip - stayResults.paginatedResults.length,
		};

		if (dto.providers.includes('booking.com')) {
			try {
				bookingResults = await this.bookingComService.getDetailedSearch(
					dto.bookingComNextPage ? { page: dto.bookingComNextPage } : payload,
				);
			} catch (err) {
				this.logger.error(err);
				bookingResults.error = err?.response ? err.response : err;
			}
		}
		const nights = dayjs(dto.checkOut).diff(dto.checkIn, 'day') || 1;

		bookingResults.data = bookingResults.data.map((b) => ({
			...b,
			price: { book: b.price?.book / nights, total: b.price?.total / nights },
		}));

		return bookingResults;
	}
}
