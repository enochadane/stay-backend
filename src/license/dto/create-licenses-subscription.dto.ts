import { MongoId } from '@/core/types';
import { IsString } from '@hippo-oss/nest-dto/openapi';
import { IsMongoId } from 'class-validator';
import { JoiSchemaOptions } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for creating a new licenses subscription.
 * This class defines the structure and validation rules for subscription requests,
 * ensuring that all necessary information is provided for managing licenses.
 * It serves as a contract between the client and server, facilitating secure and
 * efficient subscription management within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class CreateLicensesSubscriptionDto {
	@IsString({ isArray: true })
	productIds: string[];

	@IsString()
	successUrl: string;

	@IsString()
	cancelUrl: string;

	@IsString({ optional: true })
	referralId?: string;

	@IsString({ optional: true })
	impactClickId?: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class PreviewLicensesSubscriptionProrationDto {
	@IsString({ isArray: true })
	@IsMongoId({ each: true })
	licenseIds: MongoId[];
}
