import { IsString } from '@hippo-oss/nest-dto/openapi';
import { JoiSchemaOptions } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for constants related to Booking.com operations.
 * This class defines the structure and validation rules for constant data,
 * ensuring that all necessary information is provided for managing Booking.com
 * related constants. It serves as a contract between the client and server,
 * facilitating secure and efficient constant management within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class ListConstantsDto {
	@IsString({ optional: true, isArray: true })
	constants?: string[];
}
