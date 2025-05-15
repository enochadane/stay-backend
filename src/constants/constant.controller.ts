import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import amenities from './amenities.json';
import { Amenities } from './amenities-new';

/**
 * Controller for managing application constants and configuration settings.
 * This class handles incoming requests related to retrieving and managing
 * application constants, providing a centralized point for accessing configuration
 * values. It promotes maintainability and consistency in managing application-wide
 * settings and constants.
 */
@Controller('constants')
@ApiTags('Constants')
export class ConstantController {
	constructor() {}

	/**
	 * Retrieves the list of amenities.
	 * @returns A promise that resolves to the list of amenities.
	 */
	@Get('amenities')
	async amenities() {
		return amenities;
	}

	/**
	 * Retrieves the V4 version of amenities.
	 * @returns A promise that resolves to the V4 list of amenities.
	 */
	@Get('amenities-v4')
	async amenitiesV4() {
		return Amenities;
	}
}
