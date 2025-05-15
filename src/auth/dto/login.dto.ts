import { IsString } from '@hippo-oss/nest-dto/openapi';
import { Transform } from 'class-transformer';
import { JoiSchemaOptions } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for user login requests.
 * This class outlines the required fields and validation rules for user login data,
 * ensuring that all necessary credentials are provided and correctly formatted.
 * It acts as a bridge between the client and server, promoting secure and efficient
 * authentication processes within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class LoginDto {
	@IsString()
	@Transform(({ value }) => value?.toLowerCase())
	email: string;

	@IsString()
	@Transform(({ value }) => value && value.toString())
	password: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class Login2FaDto {
	@IsString()
	@Transform(({ value }) => value?.toLowerCase())
	email: string;

	@IsString()
	token: string;
}
