import { IsString } from '@hippo-oss/nest-dto/openapi';
import { Transform } from 'class-transformer';
import { JoiSchemaOptions } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for synchronizing listings with Redawning.
 * This class defines the structure and validation rules for synchronization requests,
 * ensuring that all necessary information is provided for managing Redawning listings.
 * It serves as a contract between the client and server, facilitating secure and
 * efficient synchronization operations within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class SyncRedawningListingDto {
	@IsString({ isArray: true, example: [] })
	@Transform(({ value }) => (Array.isArray(value) ? value : Array(value).filter((v) => v)))
	listingIds: string[];
}
