import { Body, Controller, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BookingComService } from './booking-com.service';
import { ListLocationsDto } from './dto/location.dto';
import { ListConstantsDto } from './dto/constants.dto';

/**
 * Controller for managing Booking.com related operations within the application.
 * This class handles incoming requests related to Booking.com data retrieval,
 * updates, and management, delegating the business logic to the appropriate services.
 * It serves as the entry point for Booking.com functionalities, ensuring that all
 * operations are performed efficiently and securely.
 */
@Controller('booking.com')
@ApiTags('BookingCom')
export class BookingComController {
	constructor(private readonly service: BookingComService) {}

	/**
	 * Lists locations from Booking.com API.
	 * @param type - The type of locations to list.
	 * @param dto - The data transfer object containing parameters for listing locations.
	 * @returns A promise that resolves to the list of locations.
	 */
	@Post('locations/:type')
	async listLocations(@Param('type') type: string, @Body() dto: ListLocationsDto) {
		return this.service.listLocations(type, dto);
	}

	/**
	 * Lists constants from Booking.com API.
	 * @param dto - The data transfer object containing parameters for listing constants.
	 * @returns A promise that resolves to the list of constants.
	 */
	@Post('constants')
	async listConstants(@Body() dto: ListConstantsDto) {
		return this.service.listConstants(dto);
	}

	/**
	 * Lists currencies from Booking.com API.
	 * @returns A promise that resolves to the list of currencies.
	 */
	@Post('currencies')
	async listCurrencies() {
		return this.service.listCurrencies();
	}
}
