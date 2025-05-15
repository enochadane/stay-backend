import { IsString, IsNumber, IsNested } from '@hippo-oss/nest-dto/openapi';
import { JoiSchemaOptions, JoiSchema } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for managing picture data.
 * This class defines the structure and validation rules for picture-related operations,
 * ensuring that all necessary information is provided for creating and managing pictures.
 * It serves as a contract between the client and server, facilitating secure and
 * efficient picture management within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class PictureVersionInfoDto {
	@IsString()
	id: string;

	@IsString()
	name: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class PictureDto {
	@IsString()
	fileId: string;

	@IsString()
	name: string;

	@IsNumber()
	size: number;

	@IsNested({ type: PictureVersionInfoDto, optional: true, nullable: true })
	@JoiSchema(PictureVersionInfoDto, (schema) => schema.optional())
	versionInfo?: PictureVersionInfoDto;

	@IsString()
	filePath: string;

	@IsString()
	url: string;

	@IsString()
	fileType: string;

	@IsNumber()
	height: number;

	@IsNumber()
	width: number;

	@IsNumber({ optional: true, nullable: true })
	orientation?: number;

	@IsString()
	thumbnailUrl: string;
}
