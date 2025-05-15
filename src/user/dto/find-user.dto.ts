import { IsString, IsNested } from '@hippo-oss/nest-dto/openapi';
import { FilterDto } from '@/common/filter.dto';
import { getClassSchema, JoiSchema, JoiSchemaOptions } from 'joi-class-decorators';

/**
 * Data Transfer Object for filtering users in queries.
 * Validates the fields that can be used to filter user searches,
 * allowing for efficient retrieval of user data based on specific criteria.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class WhereUsersDto {
	@IsString({ optional: true })
	searchTerm?: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class FilterUsersDto extends FilterDto {
	@IsNested({ type: WhereUsersDto, optional: true })
	@JoiSchema(getClassSchema(WhereUsersDto).optional())
	where?: WhereUsersDto;
}
