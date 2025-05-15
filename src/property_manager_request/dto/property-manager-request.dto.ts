import { IsNumber, IsString } from '@hippo-oss/nest-dto/openapi';
import { JoiSchemaOptions } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for managing property manager requests.
 * This class defines the structure and validation rules for property manager
 * request data, ensuring that all necessary information is provided for managing
 * property manager interactions. It serves as a contract between the client and server,
 * facilitating secure and efficient property manager request management within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class CreatePropertyManagerRequestDto {
	@IsString()
	fullName: string;

	@IsString()
	email: string;

	@IsString()
	phone: string;

	@IsNumber()
	numberOfProperties: number;

	@IsString()
	companyName: string;

	@IsString({ optional: true })
	referralId?: string;

	@IsString({ optional: true, nullable: true })
	propertyManagementSoftware?: string;
}
