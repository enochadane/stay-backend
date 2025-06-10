import { PhoneDto } from '@/user/dto/sign-up.dto';
import { IsNested, IsString, IsBoolean } from '@hippo-oss/nest-dto/openapi';
import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsIn, IsObject, IsOptional } from 'class-validator';
import { JoiSchema, JoiSchemaOptions, getClassSchema } from 'joi-class-decorators';
import mongoose from 'mongoose';

/**
 * Data Transfer Object (DTO) for creating a new partner in the system.
 * This class defines the structure and validation rules for partner creation requests,
 * ensuring that all necessary information is provided and correctly formatted.
 * It serves as a contract between the client and server, facilitating data exchange
 * and promoting consistency across the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class CreatePartnerDto {
	@IsString({ example: 'hostaway' })
	@IsIn(['hostaway', 'ownerrez', 'nextpax', 'rentals_united', 'junehomes'])
	aggregator: string;

	@IsString()
	name: string;

	@IsString()
	accountId: string;

	@IsObject()
	@ApiProperty({ type: mongoose.Schema.Types.Mixed })
	secrets: Record<string, string>;

	@IsString({ optional: true })
	hostFirstName?: string;

	@IsString({ optional: true })
	hostLastName?: string;

	@IsNested({ type: PhoneDto, optional: true })
	@JoiSchema(getClassSchema(PhoneDto))
	hostPhone?: PhoneDto;

	@IsString()
	@IsEmail()
	hostEmail: string;

	@IsString({ isArray: true, optional: true })
	includeListingIds?: string[];

	@IsString({ isArray: true, optional: true })
	excludeListingIds?: string[];
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class UpdatePartnerDto {
	@IsString({ optional: true })
	name?: string;

	@IsString({ optional: true })
	accountId?: string;

	@IsObject()
	@IsOptional()
	@ApiProperty({ type: mongoose.Schema.Types.Mixed, required: false })
	secrets?: Record<string, string>;

	@IsString({ isArray: true, optional: true })
	includeListingIds?: string[];

	@IsString({ isArray: true, optional: true })
	excludeListingIds?: string[];

	@IsBoolean({ optional: true })
	enabled?: boolean;
}
