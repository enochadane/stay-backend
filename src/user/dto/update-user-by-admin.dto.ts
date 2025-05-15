import { JoiSchema, JoiSchemaOptions } from 'joi-class-decorators';
import { IsBoolean, IsDate, IsEnum, IsNested, IsString } from '@hippo-oss/nest-dto/openapi';
import { UpdateUserDto } from './update-user.dto';
import { UserRole, UserStatus, UserTier } from '../user.schema';
import { IsEmail, IsMongoId } from 'class-validator';
import { PhoneDto, SignUpDto } from './sign-up.dto';
import { MongoId } from '@/core/types';

/**
 * Data Transfer Object for updating a user by an admin.
 * Validates the optional fields that can be updated for a user,
 * allowing for flexible user management by administrators.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class UpdateUserByAdminDto extends UpdateUserDto {
	@IsString({ optional: true })
	@IsEmail()
	email?: string;

	@IsNested({ type: PhoneDto, optional: true })
	@JoiSchema(PhoneDto, (schema) => schema.optional())
	phone?: PhoneDto;

	@IsBoolean({ optional: true })
	emailVerified?: boolean;

	@IsBoolean({ optional: true })
	phoneVerified?: boolean;

	@IsDate({ optional: true })
	emailVerifiedAt?: Date;

	@IsDate({ optional: true })
	phoneVerifiedAt?: Date;

	@IsString({ optional: true })
	@IsMongoId()
	emailVerifiedBy?: MongoId;

	@IsString({ optional: true })
	@IsMongoId()
	phoneVerifiedBy?: MongoId;

	@IsEnum({ enum: UserStatus, optional: true })
	status?: UserStatus;

	@IsEnum({ enum: UserRole, optional: true })
	role?: UserRole;

	@IsEnum({ enum: UserTier, optional: true })
	tier?: UserTier;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class CreateUserByAdminDto extends SignUpDto {
	@IsBoolean({ optional: true })
	emailVerified?: boolean;

	@IsBoolean({ optional: true })
	phoneVerified?: boolean;

	@IsDate({ optional: true })
	emailVerifiedAt?: Date;

	@IsDate({ optional: true })
	phoneVerifiedAt?: Date;

	@IsString({ optional: true })
	@IsMongoId()
	emailVerifiedBy?: MongoId;

	@IsString({ optional: true })
	@IsMongoId()
	phoneVerifiedBy?: MongoId;

	@IsEnum({ enum: UserRole, optional: true })
	role?: UserRole;
}
