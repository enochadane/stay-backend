import { PhoneDto } from '@/user/dto/sign-up.dto';
import { IsNested, IsString } from '@hippo-oss/nest-dto/openapi';
import { Transform } from 'class-transformer';
import { IsEmail, IsIn } from 'class-validator';
import { JoiSchema, JoiSchemaOptions } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for One-Time Password (OTP) requests.
 * This class defines the structure and validation rules for OTP-related data,
 * ensuring that all necessary information is provided for OTP verification and
 * authentication processes. It facilitates secure and efficient handling of OTPs
 * within the application, promoting user security and data integrity.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class SendOtpDto {
	@IsString({ example: 'email' })
	@IsIn(['email', 'phone'])
	type: 'email' | 'phone';

	@IsString({ optional: true })
	@IsEmail()
	email?: string;

	@IsNested({ type: PhoneDto, optional: true })
	@JoiSchema(PhoneDto, (schema) => schema.optional())
	phone?: PhoneDto;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class VerifyOtpDto {
	@IsString({ example: 'email' })
	@IsIn(['email', 'phone'])
	type: 'email' | 'phone';

	@IsString({ optional: true })
	@IsEmail()
	email?: string;

	@IsNested({ type: PhoneDto, optional: true })
	@JoiSchema(PhoneDto, (schema) => schema.optional())
	phone?: PhoneDto;

	@IsString()
	@Transform(({ value }) => value && value.toString())
	token: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class ToggleOtpDto {
	@IsString()
	@Transform(({ value }) => value && value.toString())
	token: string;
}
