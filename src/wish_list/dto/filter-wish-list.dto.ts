import { SortDto } from '@/common/filter.dto';
import { PaginationDto } from '@/inventory/dto/search.dto';
import { IsNested, IsString } from '@hippo-oss/nest-dto/openapi';
import { IsMongoId } from 'class-validator';
import { JoiSchemaOptions, JoiSchema, getClassSchema } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for filtering wish lists in the system.
 * This class outlines the parameters and criteria used for filtering wish lists,
 * allowing for flexible querying based on various attributes. It promotes
 * consistency and reusability in filtering logic throughout the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class WhereWishListDto {
	@IsString({ optional: true })
	@IsMongoId()
	listing?: string;

	@IsString({ optional: true, example: 'Favorite' })
	listName?: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class FilterWishListDto extends PaginationDto {
	@IsNested({ type: WhereWishListDto, optional: true })
	where?: WhereWishListDto;

	@JoiSchema(getClassSchema(SortDto))
	@IsNested({ type: SortDto, optional: true })
	sort?: SortDto;
}
