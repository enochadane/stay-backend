import { IsEnum, IsNested, IsNumber, IsString } from '@hippo-oss/nest-dto/openapi';
import { JoiSchemaOptions } from 'joi-class-decorators';

export enum SortOrder {
	ASC = 1,
	DESC = -1,
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class SortDto {
	@IsString({ example: 'createdAt', description: 'Field name to sort' })
	field: string = 'createdAt';

	@IsEnum({ enum: SortOrder, example: SortOrder.DESC, description: '1 for ASC, -1 for DESC' })
	order: SortOrder = SortOrder.ASC;
}

/**
 * Data Transfer Object (DTO) for filtering operations across various entities.
 * This class outlines the parameters and criteria used for filtering data,
 * allowing for flexible querying based on different attributes. It promotes
 * consistency and reusability in filtering logic throughout the application.
 */

@JoiSchemaOptions({
	allowUnknown: true,
})
export class FilterDto {
	@IsNumber({ optional: true, example: 10 })
	limit? = 10;

	@IsNumber({ optional: true, example: 0 })
	skip? = 0;

	@IsNested({ type: SortDto, optional: true })
	sort?: SortDto;
}
