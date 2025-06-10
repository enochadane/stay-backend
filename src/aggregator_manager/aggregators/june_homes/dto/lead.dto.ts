// DTOs for validating incoming lead data and structuring API request payload
// ---------------------------------------------------------------------------
import {
	IsString,
	IsEmail,
	IsPhoneNumber,
	IsOptional,
	IsBoolean,
	IsDateString,
	IsObject,
	ValidateNested,
	IsInt,
	IsArray,
	MinLength,
	Matches,
	Min,
	ValidateIf,
} from 'class-validator';
import { Type } from 'class-transformer';

// City codes as per the API documentation
const validCityCodes = ['bos', 'lax', 'nyc', 'sfo', 'was', 'chi', 'ewr', 'san', 'aus', 'dfw'];

// DTO for the additional_data object
export class AdditionalDataDto {
	@IsOptional()
	@IsInt({ message: 'Budget must be an integer.' })
	@Min(0, { message: 'Budget cannot be negative.' })
	budget?: number;

	@IsOptional()
	@IsArray({ message: 'Interested neighborhoods must be an array of strings.' })
	@IsString({ each: true, message: 'Each interested neighborhood must be a string.' })
	interested_neighborhoods?: string[];

	@IsOptional()
	@IsString({ message: 'Parking type preferences must be a string.' })
	parking_type_preferences?: string;

	@IsOptional()
	@IsInt({ message: 'Income must be an integer (yearly USD).' })
	@Min(0, { message: 'Income cannot be negative.' })
	income?: number; // Assuming this is yearly income as per docs

	@IsOptional()
	@IsInt({ message: 'Credit score must be an integer.' })
	// Basic validation, can be more specific if needed (e.g. Min/Max for typical credit scores)
	credit_score?: number;

	@IsOptional()
	@IsString({ message: 'Moving from city must be a string.' })
	moving_from_city?: string;

	@IsOptional()
	@IsString({ message: 'Reason for moving must be a string.' })
	reason_for_moving?: string;

	@IsOptional()
	@IsBoolean({ message: 'is_employed must be a boolean.' })
	is_employed?: boolean;

	@IsOptional()
	@IsString({ message: 'Job title must be a string.' })
	job_title?: string;

	@IsOptional()
	@IsBoolean({ message: 'pets must be a boolean.' })
	pets?: boolean;

	@IsOptional()
	@IsBoolean({ message: 'couple must be a boolean.' })
	couple?: boolean;
}

// Main DTO for creating a lead
export class CreateLeadDto {
	@IsOptional()
	@IsEmail({}, { message: 'A valid email address must be provided if phone is not.' })
	@ValidateIf((o) => !o.phone, { message: 'Email is required if phone is not provided.' })
	email?: string;

	@IsOptional()
	@IsPhoneNumber(null, {
		message: 'A valid phone number must be provided if email is not. Use international format e.g. +12025550139',
	})
	@Matches(/^\+[1-9]\d{1,14}$/, {
		message: 'Phone number must be in international format starting with + and country code.',
	})
	@ValidateIf((o) => !o.email, { message: 'Phone is required if email is not provided.' })
	phone?: string;

	@IsOptional()
	@IsString({ message: 'First name must be a string.' })
	@MinLength(1, { message: 'First name cannot be empty.' })
	first_name?: string;

	@IsOptional()
	@IsString({ message: 'Last name must be a string.' })
	@MinLength(1, { message: 'Last name cannot be empty.' })
	last_name?: string;

	@IsOptional()
	@IsString({ message: 'City code must be a string.' })
	@Matches(new RegExp(`^(${validCityCodes.join('|')})$`), {
		message: `City code must be one of the following: ${validCityCodes.join(', ')}.`,
	})
	city?: string;

	@IsOptional()
	@IsString({ message: 'Renters message must be a string.' })
	renters_message?: string;

	@IsOptional()
	@IsString({ message: 'Listing system name must be a string.' })
	listing_system_name?: string; // e.g., r-bos-190washington#9-4-B

	@IsOptional()
	@IsDateString({ strict: true }, { message: 'Move-in date must be a valid ISO date string (YYYY-MM-DD).' })
	@Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Move-in date must be in YYYY-MM-DD format.' })
	move_in?: string;

	@IsOptional()
	@IsDateString({ strict: true }, { message: 'Move-out date must be a valid ISO date string (YYYY-MM-DD).' })
	@Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Move-out date must be in YYYY-MM-DD format.' })
	move_out?: string;

	@IsOptional()
	@IsBoolean({ message: 'Featured must be a boolean.' })
	featured?: boolean;

	@IsOptional()
	@IsString({ message: 'Platform URL must be a string (URL).' })
	// @IsUrl({}, { message: 'Platform URL must be a valid URL.' }) // Stricter validation if needed
	platform_url?: string;

	@IsOptional()
	@IsObject({ message: 'Additional data must be an object.' })
	@ValidateNested({ message: 'Invalid additional data.' })
	@Type(() => AdditionalDataDto)
	additional_data?: AdditionalDataDto;

	// Ensure that either email or phone is present
	validate() {
		if (!this.email && !this.phone) {
			return 'Either email or phone must be provided.';
		}
		return null;
	}
}
