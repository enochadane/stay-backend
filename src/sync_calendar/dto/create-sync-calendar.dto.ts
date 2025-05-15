import { IsBoolean, IsString } from '@hippo-oss/nest-dto/openapi';
import { IsMongoId, IsUrl } from 'class-validator';
import { JoiSchemaOptions } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for creating new sync calendar entries.
 * This class defines the structure and validation rules for sync calendar requests,
 * ensuring that all necessary information is provided for managing calendar synchronization.
 * It serves as a contract between the client and server, facilitating secure and
 * efficient sync calendar management within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class CreateSyncCalendarDto {
	@IsString()
	@IsMongoId()
	listing: string;

	@IsString()
	name: string;

	@IsString()
	@IsUrl()
	url: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class UpdateSyncCalendarDto {
	@IsString({ optional: true })
	name?: string;

	@IsString({ optional: true })
	@IsUrl()
	url?: string;

	@IsBoolean({ optional: true })
	enabled?: boolean;
}
