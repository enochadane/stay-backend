import { IsString } from '@hippo-oss/nest-dto/openapi';
import { IsMongoId } from 'class-validator';
import { JoiSchemaOptions } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for creating new wish lists in the system.
 * This class defines the structure and validation rules for wish list creation requests,
 * ensuring that all necessary information is provided and correctly formatted.
 * It serves as a contract between the client and server, facilitating secure and
 * efficient wish list management within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class CreateWishListDto {
	@IsString()
	@IsMongoId()
	listing: string;

	@IsString({ optional: true, example: 'Favorite' })
	listName?: string;
}
