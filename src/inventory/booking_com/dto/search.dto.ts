import { Joi } from '@/core/joi';
import { DateStringRegex } from '@/core/utils';
import { IsEnum, IsNested, IsNumber, IsString, IsBoolean } from '@hippo-oss/nest-dto/openapi';
import { Transform } from 'class-transformer';
import { IsIn } from 'class-validator';
import { JoiSchema, JoiSchemaOptions, getClassSchema } from 'joi-class-decorators';

export enum BookingComPlatform {
	ANDROID = 'android',
	DESKTOP = 'desktop',
	IOS = 'ios',
	MOBILE = 'mobile',
	TABLET = 'tablet',
}
@JoiSchemaOptions({
	allowUnknown: true,
})
export class BookingComSearchBookerDto {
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

/**
 * Data Transfer Object (DTO) for search operations related to Booking.com.
 * This class outlines the parameters and criteria used for searching properties
 * and listings on Booking.com, allowing for flexible querying based on various
 * attributes. It promotes consistency and reusability in search logic throughout
 * the application.
 */

@JoiSchemaOptions({
	allowUnknown: true,
})
export class BookingComSearchDto {
	@IsString({ pattern: DateStringRegex, optional: true, example: '2025-01-01' })
	checkIn?: string;

	@IsString({ pattern: DateStringRegex, optional: true, example: '2025-01-04' })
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
	page?: string;

	@IsNumber({ optional: true, example: 10 })
	bookingComRows?: number;

	@IsNumber({ optional: true, example: 10 })
	stayappRows?: number;

	@IsNumber({ optional: true, example: 3 })
	offset?: number;

	@IsString({ optional: true, example: 'include', description: 'include, exclude, only' })
	@JoiSchema(Joi.string().valid('include', 'exclude', 'only'))
	dormitories?: string;

	@JoiSchema(getClassSchema(BookingComSearchBookerDto))
	@IsNested({ type: BookingComSearchBookerDto })
	booker: BookingComSearchBookerDto;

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
	@IsIn(['booking.com', 'stayapp', 'redawning', 'hostaway'], { each: true })
	providers?: string[];

	@IsBoolean({ optional: true })
	expandRadius?: boolean;
}
