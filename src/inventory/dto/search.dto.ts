import { Joi } from '@/core/joi';
import { IsString, IsNumber, IsNested, IsBoolean } from '@hippo-oss/nest-dto/openapi';
import { Transform } from 'class-transformer';
import { IsIn, IsMongoId } from 'class-validator';
import { JoiSchema, JoiSchemaOptions, getClassSchema } from 'joi-class-decorators';
import { PriceDto } from '../booking_com/dto/search.dto';
import { SortDto } from '../merged_search/dto/merged-search.dto';

/**
 * Data Transfer Object (DTO) for search operations across various inventory items.
 * This class outlines the parameters and criteria used for searching inventory,
 * allowing for flexible querying based on different attributes. It promotes
 * consistency and reusability in search logic throughout the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class PaginationDto {
	@IsNumber({ optional: true, example: 10 })
	limit? = 10;

	@IsNumber({ optional: true, example: 0 })
	skip? = 0;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class WhereListingDto {
	@IsString({ isArray: { maxItems: 20 }, example: [], optional: true })
	@IsMongoId({ each: true })
	@Transform(({ value }) => (Array.isArray(value) ? value : value && Array(value).filter((v) => v)))
	ids?: string[];

	@IsString({ optional: true })
	hostId?: string;

	@IsString({ optional: true })
	city?: string;

	@IsString({ optional: true })
	@IsMongoId()
	user?: string;

	@IsString({ optional: true })
	@IsMongoId()
	guest?: string;

	@IsString({ optional: true })
	region?: string;

	@IsString({ optional: true, isArray: true, example: ['apartment', 'house', 'cottage'] })
	propertyTypes?: string[];

	@IsBoolean({ optional: true })
	scottStay?: boolean;

	@IsString({ optional: true, isArray: true, example: ['entire-place', 'private-room', 'shared-room'] })
	roomTypes?: string[];

	@IsString({ optional: true, isArray: true })
	@Transform(({ value }) => (Array.isArray(value) ? value : Array(value).filter((v) => v)))
	providers?: string[];

	@IsString({ optional: true })
	@IsIn(['pms', 'platform'])
	providerType?: 'pms' | 'platform';

	@IsString({ optional: true, isArray: true, nullable: true })
	@Transform(({ value }) => (Array.isArray(value) ? value : Array(value).filter((v) => v)))
	tags?: string[];

	@IsNumber({ optional: true })
	minimumBeds?: number;

	@IsNumber({ optional: true })
	minimumBathrooms?: number;

	@IsString({ pattern: /^20\d\d-(0|1)\d-[0-3]\d$/, optional: true })
	@JoiSchema(Joi.date())
	checkIn?: string;

	@JoiSchema(Joi.date().min(Joi.ref('checkIn')))
	@IsString({ pattern: /^20\d\d-(0|1)\d-[0-3]\d$/, optional: true })
	checkOut?: string;

	@IsNumber({ optional: true, example: 2 })
	adults? = 2;

	@IsNumber({ optional: true })
	children? = 0;

	@IsNumber({ optional: true })
	infants? = 0;

	@IsNumber({ optional: true })
	pets? = 0;

	@JoiSchema(getClassSchema(PriceDto))
	@IsNested({ type: PriceDto, optional: true })
	price?: PriceDto;
}
@JoiSchemaOptions({
	allowUnknown: true,
})
export class FilterListingDto extends PaginationDto {
	@IsNested({ type: WhereListingDto, optional: true })
	where?: WhereListingDto;

	@JoiSchema(getClassSchema(SortDto))
	@IsNested({ type: SortDto, optional: true })
	sort?: SortDto;
}
@JoiSchemaOptions({
	allowUnknown: true,
})
export class PointSearchWhereDto extends WhereListingDto {
	@IsNumber({ optional: true })
	latitude?: number;

	@IsNumber({ optional: true })
	longitude?: number;

	@IsNumber({ optional: true, example: 5 })
	distanceInKm = 5;
}
@JoiSchemaOptions({
	allowUnknown: true,
})
export class PointSearchFilterDto extends FilterListingDto {
	@JoiSchema(getClassSchema(PointSearchWhereDto))
	@IsNested({ type: PointSearchWhereDto, optional: true })
	declare where?: PointSearchWhereDto;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class BoxSearchWhereDto extends WhereListingDto {
	@IsNumber()
	topRightLatitude: number;

	@IsNumber()
	topRightLongitude: number;

	@IsNumber()
	bottomLeftLatitude: number;

	@IsNumber()
	bottomLeftLongitude: number;
}
@JoiSchemaOptions({
	allowUnknown: true,
})
export class BoxSearchFilterDto extends FilterListingDto {
	@JoiSchema(getClassSchema(BoxSearchWhereDto))
	@IsNested({ type: BoxSearchWhereDto })
	declare where: BoxSearchWhereDto;

	@IsBoolean({ optional: true, example: false })
	forMap: boolean;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class IdsSearchFilterDto {
	@IsString({ isArray: { maxItems: 20 }, example: [] })
	@IsMongoId({ each: true })
	@Transform(({ value }) => (Array.isArray(value) ? value : Array(value).filter((v) => v)))
	ids: string[];

	@IsString({ pattern: /^20\d\d-(0|1)\d-[0-3]\d$/, optional: true })
	@JoiSchema(Joi.date())
	checkIn?: string;

	@JoiSchema(Joi.date().min(Joi.ref('checkIn')))
	@IsString({ pattern: /^20\d\d-(0|1)\d-[0-3]\d$/, optional: true })
	checkOut?: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class OldListingIdsSearchFilterDto {
	@IsString({ isArray: { maxItems: 20 }, example: [] })
	@Transform(({ value }) => (Array.isArray(value) ? value : Array(value).filter((v) => v)))
	oldListingIds: string[];
}
