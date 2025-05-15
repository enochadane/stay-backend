import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { Axios } from 'axios';
import { parseResponse } from '@/core/utils';
import { ListLocationsDto } from './dto/location.dto';
import { ListConstantsDto } from './dto/constants.dto';
import { snakeCase } from 'lodash';

export enum BookingComExtra {
	DESCRIPTION = 'description',
	FACILITIES = 'facilities',
	PAYMENT = 'payment',
	PHOTOS = 'photos',
	POLICIES = 'policies',
	ROOMS = 'rooms',
}

/**
 * Service that handles Booking.com integration functionality.
 * Manages interactions with the Booking.com platform, including
 * data synchronization, property mapping, and booking operations.
 * Provides methods for converting between Booking.com and internal
 * data formats.
 */
@Injectable()
export class BookingComService {
	readonly logger = new AppLogger(BookingComService.name);
	axios: Axios;

	constructor(private readonly configService: ConfigService) {
		this.axios = new Axios({
			...axios.defaults,
			baseURL: this.configService.get('BOOKING_COM_API_URL'),
			headers: {
				'X-Affiliate-Id': this.configService.get('BOOKING_COM_AFFILIATE_ID'),
				Authorization: `Bearer ${this.configService.get('BOOKING_COM_KEY')}`,
			},
		});
	}

	/**
	 * Searches for accommodations using the Booking.com API.
	 * @param payload - The search parameters.
	 * @returns A promise that resolves to the search results.
	 */
	async search(payload: any) {
		const responsePromise = this.axios.post('/accommodations/search', payload);

		return parseResponse(responsePromise);
	}

	/**
	 * Gets details for specific accommodations from the Booking.com API.
	 * @param accommodationIds - The IDs of the accommodations to get details for.
	 * @param extras - Optional additional information to include in the results.
	 * @returns A promise that resolves to the detailed accommodation information.
	 */
	async getDetails(
		accommodationIds: string[],
		extras: BookingComExtra[] = [
			BookingComExtra.DESCRIPTION,
			BookingComExtra.PAYMENT,
			BookingComExtra.PHOTOS,
			BookingComExtra.ROOMS,
		],
	) {
		const responsePromise = this.axios.post('/accommodations/details', {
			accommodations: accommodationIds,
			extras: extras,
			languages: ['en-gb'],
		});

		return parseResponse(responsePromise);
	}

	/**
	 * Maps Booking.com accommodation data to StayApp schema.
	 * @param data - The Booking.com accommodation data.
	 * @returns The mapped StayApp accommodation data.
	 */
	mapToStayappSchema(data: any): any {
		const listing = {
			...data,
			provider: 'booking.com',
			providerType: 'platform',
		};

		return listing;
	}

	/**
	 * Performs a detailed search for accommodations, including their details.
	 * @param payload - The search parameters.
	 * @returns A promise that resolves to the detailed search results.
	 */
	async getDetailedSearch(payload: any) {
		const { data, nextPage } = await this.search(payload);
		const accommodationIds = data.map((d) => d.id);

		if (!accommodationIds.length) return { nextPage, data: [] };

		const { data: detailedData } = await this.getDetails(accommodationIds);

		detailedData.forEach((accommodation) => {
			accommodation.price = data.find((d) => d.id === accommodation.id).price;
			accommodation.products = data.find((d) => d.id === accommodation.id).products;
		});

		return { nextPage, data: detailedData.map(this.mapToStayappSchema) };
	}

	/**
	 * Lists locations from the Booking.com API.
	 * @param type - The type of locations to list.
	 * @param dto - The data transfer object containing parameters for listing locations.
	 * @returns A promise that resolves to the list of locations.
	 */
	async listLocations(type: string, dto: ListLocationsDto) {
		const responsePromise = this.axios.post(`/common/locations/${type}`, dto);

		return parseResponse(responsePromise);
	}

	/**
	 * Lists constants from the Booking.com API.
	 * @param dto - The data transfer object containing parameters for listing constants.
	 * @returns A promise that resolves to the list of constants.
	 */
	async listConstants(dto: ListConstantsDto) {
		dto.constants = dto.constants || [];
		dto.constants = dto.constants.map((c) => snakeCase(c));
		const responsePromise = this.axios.post(`/accommodations/constants`, dto);

		return parseResponse(responsePromise);
	}

	/**
	 * Lists currencies from the Booking.com API.
	 * @returns A promise that resolves to the list of currencies.
	 */
	async listCurrencies() {
		const responsePromise = this.axios.post(`/common/payments/currencies`, {});

		return parseResponse(responsePromise);
	}
}
