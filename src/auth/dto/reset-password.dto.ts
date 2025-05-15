import { IsString } from '@hippo-oss/nest-dto/openapi';
import { JoiSchemaOptions } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for password reset requests.
 * This class outlines the required fields and validation rules for resetting user
 * passwords, ensuring that all necessary information is provided and correctly formatted.
 * It serves as a contract between the client and server, facilitating secure and efficient
 * password reset operations within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class ResetPasswordDto {
	@IsString({ minLength: 6, maxLength: 32 })
	password: string;
}
