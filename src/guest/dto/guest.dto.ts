import { IsString } from '@hippo-oss/nest-dto/openapi';
import { IsIn } from 'class-validator';
import { JoiSchemaOptions } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for guest-related operations.
 * This class defines the structure and validation rules for guest data,
 * ensuring that all necessary information is provided for creating and managing
 * guest profiles. It serves as a contract between the client and server,
 * facilitating secure and efficient guest management within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class CreateGuestDto {
	@IsString()
	email: string;

	@IsString()
	firstName: string;

	@IsString()
	lastName: string;

	@IsString()
	phone: string;

	@IsString({ optional: true })
	@IsIn(['checkout', 'inquiry'])
	type?: 'checkout' | 'inquiry';
}
