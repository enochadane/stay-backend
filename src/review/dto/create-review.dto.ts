import { IsString, IsNumber } from '@hippo-oss/nest-dto/openapi';
import { IsMongoId } from 'class-validator';
import { JoiSchemaOptions } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for creating new reviews in the system.
 * This class defines the structure and validation rules for review creation requests,
 * ensuring that all necessary information is provided and correctly formatted.
 * It serves as a contract between the client and server, facilitating secure and
 * efficient review management within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class CreateReviewDto {
	@IsString()
	@IsMongoId()
	booking: string;

	@IsString()
	@IsMongoId()
	guest: string;

	@IsString()
	subject: string;

	@IsNumber({ minValue: 1, maxValue: 5 })
	rating: number;

	@IsString({ optional: true })
	comment?: string;
}
