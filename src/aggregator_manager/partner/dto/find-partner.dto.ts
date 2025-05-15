import { IsString, IsNested } from '@hippo-oss/nest-dto/openapi';
import { Transform } from 'class-transformer';
import { IsIn, IsMongoId } from 'class-validator';
import { JoiSchema, JoiSchemaOptions } from 'joi-class-decorators';
import { PaginationDto } from '@/inventory/dto/search.dto';

/**
 * Data Transfer Object (DTO) for finding partners in the system.
 * This class outlines the parameters and criteria used to search for existing partners,
 * allowing for flexible querying based on various attributes.
 * It ensures that the search requests are structured and validated, promoting
 * efficient data retrieval and management within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class WherePartnerDto {
	@IsString({ isArray: { maxItems: 20 }, example: [], optional: true })
	@IsMongoId({ each: true })
	@Transform(({ value }) => (Array.isArray(value) ? value : value && Array(value).filter((v) => v)))
	ids?: string[];

	@IsString({ example: 'hostaway', optional: true })
	@IsIn(['hostaway', 'ownerrez', 'nextpax', 'rentals_united'])
	aggregator?: string;

	@IsString({ isArray: { maxItems: 20 }, example: [], optional: true })
	@Transform(({ value }) => (Array.isArray(value) ? value : value && Array(value).filter((v) => v)))
	accountIds?: string[];

	@IsString({ optional: true })
	searchTerm?: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class FindPartnerDto extends PaginationDto {
	@IsNested({ type: WherePartnerDto, optional: true })
	@JoiSchema(WherePartnerDto)
	where?: WherePartnerDto;
}
