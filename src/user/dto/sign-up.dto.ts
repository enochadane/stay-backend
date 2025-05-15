import { PictureDto } from '@/picture/dto/picture-dto';
import { IsBoolean, IsDate, IsNested, IsString } from '@hippo-oss/nest-dto/openapi';
import { IsEmail } from 'class-validator';
import { JoiSchema, JoiSchemaOptions, getClassSchema } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for user sign-up requests.
 * This class defines the structure and validation rules for user registration data,
 * ensuring that all necessary information is provided for creating new user accounts.
 * It serves as a contract between the client and server, facilitating secure and
 * efficient user management within the application.
 */

@JoiSchemaOptions({
	allowUnknown: true,
})
export class PhoneDto {
	@IsString({ minLength: 9, maxLength: 14 })
	number: string;

	@IsString()
	countryCode?: string;

	@IsString({ optional: true })
	countryCodeText?: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class AddressDto {
	@IsString()
	street: string;

	@IsString({ optional: true })
	street2?: string;

	@IsString({ optional: true })
	street3?: string;

	@IsString()
	city: string;

	@IsString()
	region: string;

	@IsString()
	zip: string;

	@IsString()
	country: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class PhotoDto {
	@IsString()
	size: string;

	@IsString()
	url: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class EmergencyContactDto {
	@IsString()
	name: string;

	@IsNested({ type: PhoneDto, optional: true })
	@JoiSchema(PhoneDto, (schema) => schema.optional())
	phone?: PhoneDto;

	@IsString()
	relationship: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class SignUpDto {
	@IsString()
	@IsEmail()
	email: string;

	@IsNested({ type: PhoneDto, optional: true })
	@JoiSchema(PhoneDto, (schema) => schema.optional())
	phone?: PhoneDto;

	@IsString()
	firstName: string;

	@IsString()
	lastName: string;

	@IsString()
	password: string;

	@IsString({ isArray: true, optional: true })
	inquiryEmails?: string[];

	@IsDate({ optional: true })
	dateOfBirth?: Date;

	@IsBoolean({ optional: true })
	marketingEmailOptIn?: boolean;

	@IsString({ optional: true })
	taxId?: string;

	@IsBoolean({ optional: true, example: true })
	twoFaEnabled?: boolean;

	@IsNested({ type: AddressDto, optional: true })
	@JoiSchema(getClassSchema(AddressDto))
	address?: AddressDto;

	@IsNested({ type: EmergencyContactDto, optional: true })
	@JoiSchema(getClassSchema(EmergencyContactDto))
	emergencyContact?: EmergencyContactDto;

	@IsNested({ type: PhotoDto, isArray: true, optional: true })
	@JoiSchema([PhotoDto])
	photos?: PhotoDto[];

	@IsNested({ type: PictureDto, optional: true, nullable: true })
	@JoiSchema(PictureDto, (schema) => schema.optional())
	profileImage?: PictureDto;

	@IsString({ optional: true })
	dba?: string;

	@IsString({ optional: true })
	description?: string;

	@IsNested({ type: PictureDto, optional: true, nullable: true })
	@JoiSchema(PictureDto, (schema) => schema.optional())
	logo?: PictureDto;

	@IsString({ optional: true })
	website?: string;
}
