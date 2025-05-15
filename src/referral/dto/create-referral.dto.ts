import { IsString } from '@hippo-oss/nest-dto/openapi';
import { JoiSchemaOptions } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for creating new referrals in the system.
 * This class defines the structure and validation rules for referral creation requests,
 * ensuring that all necessary information is provided and correctly formatted.
 * It serves as a contract between the client and server, facilitating secure and
 * efficient referral management within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class CreateReferralDto {
	@IsString({ minLength: 6, maxLength: 6 })
	referralId: string;
}
