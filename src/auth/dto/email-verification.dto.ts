import { IsString } from '@hippo-oss/nest-dto/openapi';
import { IsEmail } from 'class-validator';
import { JoiSchemaOptions } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for email verification requests.
 * This class defines the structure and validation rules for email verification data,
 * ensuring that all necessary information is provided for the verification process.
 * It serves as a contract between the client and server, facilitating secure
 * and efficient email verification operations within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class EmailVerificationDto {
	@IsString()
	@IsEmail()
	email: string;

	@IsString({ optional: true })
	redirect?: string;
}
