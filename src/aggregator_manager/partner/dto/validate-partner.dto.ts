import { IsString, IsIn, IsOptional, IsBoolean } from 'class-validator';
import { JoiSchemaOptions, JoiSchema } from 'joi-class-decorators';
import * as Joi from 'joi';

/**
 * Data Transfer Object (DTO) for validating partner credentials and account information.
 * This class defines the structure for credential validation requests,
 * ensuring that all necessary authentication information is provided.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class ValidatePartnerCredentialsDto {
	@IsString()
	@IsIn(['hostaway', 'ownerrez', 'nextpax', 'rentals_united'])
	@JoiSchema(Joi.string().valid('hostaway', 'ownerrez', 'nextpax', 'rentals_united').required())
	aggregator: string;

	@IsString()
	@JoiSchema(Joi.string().required())
	accountId: string;

	@IsOptional()
	@IsString()
	@JoiSchema(
		Joi.string().when('useStoredCredentials', {
			is: true,
			then: Joi.optional(),
			otherwise: Joi.required(),
		}),
	)
	username?: string;

	@IsOptional()
	@IsString()
	@JoiSchema(
		Joi.string().when('useStoredCredentials', {
			is: true,
			then: Joi.optional(),
			otherwise: Joi.required(),
		}),
	)
	password?: string;

	@IsOptional()
	@IsBoolean()
	@JoiSchema(Joi.boolean().optional())
	useStoredCredentials?: boolean;

	@IsOptional()
	@IsString()
	@JoiSchema(
		Joi.string().when('useStoredCredentials', {
			is: true,
			then: Joi.required(),
			otherwise: Joi.optional(),
		}),
	)
	partnerId?: string;
}

/**
 * Response DTO for credential validation
 */
export interface ValidatePartnerCredentialsResponse {
	isValid: boolean;
	accountExists: boolean;
	hasListings: boolean;
	listingCount?: number;
	error?: string;
}

/**
 * DTO for fetching available listings for a partner
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class GetAvailableListingsDto {
	@IsString()
	@IsIn(['hostaway', 'ownerrez', 'nextpax', 'rentals_united'])
	@JoiSchema(Joi.string().valid('hostaway', 'ownerrez', 'nextpax', 'rentals_united').required())
	aggregator: string;

	@IsString()
	@JoiSchema(Joi.string().required())
	accountId: string;

	@IsOptional()
	@IsString()
	@JoiSchema(
		Joi.string().when('useStoredCredentials', {
			is: true,
			then: Joi.optional(),
			otherwise: Joi.required(),
		}),
	)
	username?: string;

	@IsOptional()
	@IsString()
	@JoiSchema(
		Joi.string().when('useStoredCredentials', {
			is: true,
			then: Joi.optional(),
			otherwise: Joi.required(),
		}),
	)
	password?: string;

	@IsOptional()
	@IsBoolean()
	@JoiSchema(Joi.boolean().optional())
	useStoredCredentials?: boolean;

	@IsOptional()
	@IsString()
	@JoiSchema(
		Joi.string().when('useStoredCredentials', {
			is: true,
			then: Joi.required(),
			otherwise: Joi.optional(),
		}),
	)
	partnerId?: string;
}

/**
 * Response DTO for available listings
 */
export interface AvailableListing {
	externalId: string;
	title: string;
	address?: string;
	active: boolean;
	lastUpdated?: string;
	// Additional fields to match admin listings table
	location?: {
		city?: string;
		region?: string;
		country?: string;
	};
	propertyType?: string;
	roomType?: string;
	thumbnail?: string;
	status?: string;
	bedrooms?: number;
	bathrooms?: number;
	maxGuests?: number;
}

export interface GetAvailableListingsResponse {
	success: boolean;
	listings: AvailableListing[];
	total: number;
	error?: string;
}
