import { IsString, IsNumber } from '@hippo-oss/nest-dto/openapi';
import { IsMongoId } from 'class-validator';
import { JoiSchemaOptions } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for purchasing credits.
 * This class defines the structure and validation rules for credit purchase requests,
 * ensuring that all necessary information is provided for managing credit transactions.
 * It serves as a contract between the client and server, facilitating secure and
 * efficient credit management within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class PurchaseCreditDto {
	@IsString()
	@IsMongoId()
	listingId: string;

	@IsString()
	productId: string;

	@IsNumber({ minValue: 1, maxValue: 10, example: 1 })
	quantity = 1;

	@IsString()
	successUrl: string;

	@IsString()
	cancelUrl: string;
}
