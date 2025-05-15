import { IsNumber, IsString } from '@hippo-oss/nest-dto/openapi';
import { JoiSchemaOptions } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for managing property information capture.
 * This class defines the structure and validation rules for property information
 * capture requests, ensuring that all necessary data is provided for managing
 * property submissions. It serves as a contract between the client and server,
 * facilitating secure and efficient property information management within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class CreatePropertyInfoCaptureDto {
	@IsString({ optional: true })
	firstName?: string;

	@IsString({ optional: true })
	lastName?: string;

	@IsString({ optional: true })
	email?: string;

	@IsString({ optional: true })
	phone?: string;

	@IsString({ optional: true })
	zipCode?: string;

	@IsNumber({ optional: true })
	bedrooms?: number;

	@IsNumber({ optional: true })
	bathrooms?: number;

	@IsString({ optional: true })
	propertyType?: string;

	@IsString({ optional: true })
	propertyAddress?: string;

	@IsNumber({ optional: true })
	maxGuests?: number;

	@IsString({ optional: true })
	plan?: string;
}
