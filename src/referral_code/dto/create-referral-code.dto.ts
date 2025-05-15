import { IsString } from '@hippo-oss/nest-dto/openapi';
import { IsEmail } from 'class-validator';
import { JoiSchemaOptions } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for creating new referral codes in the system.
 * This class defines the structure and validation rules for referral code creation requests,
 * ensuring that all necessary information is provided and correctly formatted.
 * It serves as a contract between the client and server, facilitating secure and
 * efficient referral code management within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class CreateReferralCodeDto {
	@IsString({ optional: true })
	firstName?: string;

	@IsString({ optional: true })
	lastName?: string;

	@IsString({ optional: true })
	@IsEmail()
	email?: string;
}
