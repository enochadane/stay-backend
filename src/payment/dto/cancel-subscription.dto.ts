import { IsString } from '@hippo-oss/nest-dto/openapi';
import { IsMongoId } from 'class-validator';
import { JoiSchemaOptions } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for canceling subscriptions.
 * This class defines the structure and validation rules for subscription cancellation
 * requests, ensuring that all necessary information is provided for managing subscriptions.
 * It serves as a contract between the client and server, facilitating secure and
 * efficient subscription cancellation operations within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class CancelSubscriptionDto {
	@IsString()
	@IsMongoId()
	listingId: string;
}
