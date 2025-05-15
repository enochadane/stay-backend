import { IsString, IsBoolean } from '@hippo-oss/nest-dto/openapi';
import { IsMongoId } from 'class-validator';
import { JoiSchemaOptions } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for managing checkout operations.
 * This class defines the structure and validation rules for checkout data,
 * ensuring that all necessary information is provided for processing payments.
 * It serves as a contract between the client and server, facilitating secure and
 * efficient checkout operations within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class CheckoutDto {
	@IsString()
	successUrl: string;

	@IsString()
	cancelUrl: string;

	@IsString()
	@IsMongoId()
	listingId: string;

	@IsString()
	productId: string;

	@IsBoolean({ optional: true })
	forTransfer?: boolean;
}
