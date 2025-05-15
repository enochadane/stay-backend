import { IsBoolean, IsDate, IsNested, IsString } from '@hippo-oss/nest-dto/openapi';
import { JoiSchema, JoiSchemaOptions } from 'joi-class-decorators';
import { AddressDto, EmergencyContactDto, PhotoDto } from './sign-up.dto';
import { PictureDto } from '@/picture/dto/picture-dto';

/**
 * Data Transfer Object for updating user profile information.
 * Validates the optional fields that can be updated by users,
 * ensuring that the provided data meets the required format and constraints.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class UpdateUserDto {
	@IsString({ optional: true })
	firstName?: string;

	@IsString({ optional: true })
	lastName?: string;

	@IsString({ isArray: true, optional: true })
	inquiryEmails?: string[];

	@IsDate({ optional: true })
	dateOfBirth?: Date;

	@IsBoolean({ optional: true })
	marketingEmailOptIn?: boolean;

	@IsString({ optional: true })
	taxId?: string;

	@IsNested({ type: AddressDto, optional: true })
	address?: AddressDto;

	@IsNested({ type: EmergencyContactDto, optional: true })
	emergencyContact?: EmergencyContactDto;

	@IsNested({ type: PhotoDto, isArray: true, optional: true })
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
