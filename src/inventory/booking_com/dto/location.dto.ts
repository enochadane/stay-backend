import { IsNumber, IsString } from '@hippo-oss/nest-dto/openapi';
import { JoiSchemaOptions } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for location-related operations in Booking.com.
 * This class defines the structure and validation rules for location data,
 * ensuring that all necessary information is provided for managing locations
 * within the Booking.com context. It serves as a contract between the client
 * and server, facilitating secure and efficient location management.
 */

@JoiSchemaOptions({
	allowUnknown: true,
})
export class ListLocationsDto {
	@IsString({ optional: true })
	country?: string;

	@IsNumber({ optional: true })
	city?: number;

	@IsNumber({ optional: true })
	district?: number;

	@IsNumber({ optional: true })
	landmark?: number;

	@IsNumber({ optional: true })
	region?: number;

	@IsString({ optional: true })
	airport?: string;

	@IsString({ optional: true })
	page?: string;

	@IsNumber({ optional: true })
	rows?: number;
}
