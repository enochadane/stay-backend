import { SortDto as BaseSortDto } from '@/common/filter.dto';
import { Joi } from '@/core/joi';
import { DateStringRegex } from '@/core/utils';
import { BookingComPlatform } from '@/inventory/booking_com/dto/search.dto';
import { IsEnum, IsNested, IsNumber, IsString, IsBoolean } from '@hippo-oss/nest-dto/openapi';
import { Transform } from 'class-transformer';
import { IsIn } from 'class-validator';
import { JoiSchema, JoiSchemaOptions, getClassSchema } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for merged search operations across multiple data sources.
 * This class defines the structure and validation rules for merged search requests,
 * ensuring that all necessary information is provided for retrieving combined results.
 * It serves as a contract between the client and server, facilitating secure and
 * efficient merged search operations within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class SearchBookerDto {
	@IsString({ maxLength: 2, minLength: 2 })
	country: string;

	@IsEnum({ enum: BookingComPlatform })
	platform: BookingComPlatform;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class CoordinatesDto {
	@IsNumber({ optional: true })
	latitude?: number;

	@IsNumber({ optional: true })
	longitude?: number;

	@IsNumber({ optional: true, example: 5 })
	radius = 5;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class GuestsDto {
	@IsNumber({ minValue: 1 })
	adults: number;

	@IsNumber({ minValue: 1 })
	rooms: number;

	@IsNumber({ optional: true, isArray: true })
	@Transform(({ value }) => (Array.isArray(value) ? value : Array(value).filter((v) => v)))
	children?: number[];
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class PriceDto {
	@IsNumber({ minValue: 1, optional: true, example: 100 })
	minimum?: number;

	@IsNumber({ minValue: 1, optional: true, example: 500 })
	maximum?: number;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class RatingDto {
	@IsNumber({ minValue: 0, maxValue: 10, optional: true })
	minimumReviewScore?: number;

	@IsNumber({ minValue: 1, maxValue: 5, optional: true, isArray: true })
	stars?: number[];
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class SortDto extends BaseSortDto {
	@IsString({ example: 'price', description: 'Field name to sort' })
	@IsIn(['price', 'rating', 'reviewsCount'])
	field: string = 'price';
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class MergedSearchDto {
	@IsString({ optional: true, example: '2025-01-01', pattern: DateStringRegex })
	checkIn?: string;

	@IsString({ optional: true, example: '2025-01-04', pattern: DateStringRegex })
	checkOut?: string;

	@IsString({ pattern: /^[A-Z]{3}$/, optional: true, example: 'USD' })
	currency?: string;

	@IsNumber({ optional: true, isArray: true })
	@Transform(({ value }) => (Array.isArray(value) ? value : Array(value).filter((v) => v)))
	accommodationFacilities?: number[];

	@IsNumber({ optional: true, isArray: true })
	@Transform(({ value }) => (Array.isArray(value) ? value : Array(value).filter((v) => v)))
	accommodationTypes?: number[];

	@IsString({ optional: true })
	bookingComNextPage?: string;

	@IsNumber({ optional: true, example: 10 })
	limit?: number;

	@IsNumber({ optional: true, example: 3 })
	skip?: number;

	@IsString({ optional: true, example: 'include', description: 'include, exclude, only' })
	@JoiSchema(Joi.string().valid('include', 'exclude', 'only'))
	dormitories?: string;

	@JoiSchema(getClassSchema(SearchBookerDto))
	@IsNested({ type: SearchBookerDto })
	booker: SearchBookerDto;

	@JoiSchema(getClassSchema(CoordinatesDto))
	@IsNested({ type: CoordinatesDto })
	coordinates: CoordinatesDto;

	@JoiSchema(getClassSchema(GuestsDto))
	@IsNested({ type: GuestsDto })
	guests: GuestsDto;

	@JoiSchema(getClassSchema(PriceDto))
	@IsNested({ type: PriceDto, optional: true })
	price?: PriceDto;

	@JoiSchema(getClassSchema(RatingDto))
	@IsNested({ type: RatingDto, optional: true })
	rating?: RatingDto;

	@IsString({ optional: true, isArray: true })
	@IsIn(['booking.com', 'stayapp', 'redawning', 'hostaway', 'ownerrez', 'nextpax'], { each: true })
	providers?: ('booking.com' | 'stayapp' | 'redawning' | 'hostaway' | 'ownerrez' | 'nextpax')[];

	@IsBoolean({ optional: true })
	expandRadius?: boolean;

	@IsNested({ type: SortDto, optional: true })
	@JoiSchema(getClassSchema(SortDto).optional())
	sort?: SortDto;

	@IsNumber({ optional: true })
	minimumBeds?: number;

	@IsNumber({ optional: true })
	minimumBathrooms?: number;

	@IsString({ optional: true, isArray: true, example: ['apartment', 'house', 'cottage'] })
	propertyTypes?: string[];

	@IsString({ optional: true, isArray: true, example: ['entire-place', 'private-room', 'shared-room'] })
	roomTypes?: string[];

	@IsBoolean({ optional: true })
	scottStay?: boolean;
}
