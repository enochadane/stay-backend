import { IsBoolean, IsNested, IsString, IsNumber } from '@hippo-oss/nest-dto/openapi';
import { getClassSchema, JoiSchema, JoiSchemaOptions } from 'joi-class-decorators';
import { CustomRateTypes } from '../listing.schema';
import { DateStringRegex } from '@/core/utils';

/**
 * Data Transfer Object (DTO) for managing property listing data.
 * This class defines the structure and validation rules for listing-related operations,
 * ensuring that all necessary information is provided for creating and managing listings.
 * It serves as a contract between the client and server, facilitating secure and
 * efficient property listing management within the application.
 */

@JoiSchemaOptions({
	allowUnknown: true,
})
export class ListingStatusDto {
	@IsBoolean({ optional: false, example: true })
	open: boolean;

	@IsBoolean({ optional: false, example: true })
	published: boolean;

	@IsBoolean({ optional: false, example: true })
	bookable: boolean;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class ListingAvailabilityDto {
	@IsString({ optional: false, example: '2025-01-01', pattern: DateStringRegex })
	periodStart: string;

	@IsString({ optional: false, example: '2025-01-01', pattern: DateStringRegex })
	periodEnd: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class ListingCiCoDatesDto {
	@IsBoolean({ optional: false })
	friday: boolean;

	@IsBoolean({ optional: false })
	monday: boolean;

	@IsBoolean({ optional: false })
	saturday: boolean;

	@IsBoolean({ optional: false })
	sunday: boolean;

	@IsBoolean({ optional: false })
	thursday: boolean;

	@IsBoolean({ optional: false })
	tuesday: boolean;

	@IsBoolean({ optional: false })
	wednesday: boolean;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class ListingCiCoDto {
	@JoiSchema(getClassSchema(ListingCiCoDatesDto))
	@IsNested({ type: ListingCiCoDatesDto, optional: false })
	checkInAllowed: ListingCiCoDatesDto;

	@JoiSchema(getClassSchema(ListingCiCoDatesDto))
	@IsNested({ type: ListingCiCoDatesDto, optional: false })
	checkOutAllowed: ListingCiCoDatesDto;

	@IsString({ optional: false, example: '2025-01-01', pattern: DateStringRegex })
	startDate: string;

	@IsString({ optional: false, example: '2025-01-01', pattern: DateStringRegex })
	endDate: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class ListingCiCoTimesDto {
	@IsNumber({ optional: true })
	checkInEnd?: number;

	@IsNumber({ optional: true })
	checkInStart?: number;

	@IsNumber({ optional: true })
	checkOut?: number;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class ListingAddressDto {
	@IsString({ optional: false })
	city: string;

	@IsString({ optional: false })
	country: string;

	@IsString({ optional: false })
	postalCode: string;

	@IsString({ optional: false })
	province: string;

	@IsString({ optional: false })
	streetAddress: string;

	@IsString({ optional: true })
	streetAddress2: string;

	@IsString({ optional: true })
	description?: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class ListingGeoCodeDto {
	@IsNumber({ optional: false })
	lat: number;

	@IsNumber({ optional: false })
	lng: number;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class ListingLocationDto {
	@JoiSchema(getClassSchema(ListingAddressDto))
	@IsNested({ type: ListingAddressDto, optional: false })
	address: ListingAddressDto;

	@JoiSchema(getClassSchema(ListingGeoCodeDto))
	@IsNested({ type: ListingGeoCodeDto, optional: false })
	geoCode: ListingGeoCodeDto;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class ListingPhotosDto {
	@IsNumber({ optional: false })
	height: number;

	@IsNumber({ optional: true })
	order?: number;

	@IsNumber({ optional: true })
	photoId?: number;

	@IsString({ optional: true })
	title?: string;

	@IsNumber({ optional: false })
	width: number;

	@IsString({ optional: false })
	url: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class ListingRoomConfigurationDto {
	@IsString({ optional: false, isArray: true })
	beds: string[];

	@IsString({ optional: false })
	name: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class ListingContentDto {
	@IsString({ optional: true, isArray: true })
	amenities?: string[];

	@IsNumber({ optional: true })
	bathrooms?: number;

	@IsNumber({ optional: true })
	bedrooms?: number;

	@IsNumber({ optional: true })
	bedsAirMattress?: number;

	@IsNumber({ optional: true })
	bedsBunk?: number;

	@IsNumber({ optional: true })
	bedsDouble?: number;

	@IsNumber({ optional: true })
	bedsKing?: number;

	@IsNumber({ optional: true })
	bedsQueen?: number;

	@IsNumber({ optional: true })
	bedsSofa?: number;

	@IsNumber({ optional: true })
	bedsTwin?: number;

	@IsString({ optional: true })
	childrenOk?: string;

	@IsString({ optional: true })
	description?: string;

	@IsBoolean({ optional: true })
	handicapAccessible?: boolean;

	@IsString({ optional: true })
	kitchen?: string;

	@JoiSchema(getClassSchema(ListingLocationDto))
	@IsNested({ type: ListingLocationDto, optional: false })
	location: ListingLocationDto;

	@IsBoolean({ optional: true })
	petsAllowed: boolean;

	@IsNested({ type: ListingPhotosDto, optional: true, isArray: true })
	photos?: ListingPhotosDto[];

	@IsBoolean({ optional: true })
	pool: boolean;

	@IsString({ optional: false })
	propertyType: string;

	@IsNested({ type: ListingPhotosDto, optional: true, isArray: true })
	roomConfigurations?: ListingRoomConfigurationDto[];

	@IsNumber({ optional: true })
	sleepMax?: number;

	@IsBoolean({ optional: true })
	smokingAllowed: boolean;

	@IsString({ optional: true })
	specialTerms: string;

	@IsNumber({ optional: true })
	squareFeet: number;

	@IsString({ optional: true })
	title: string;

	@IsString({ optional: true })
	view: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class ListingFlexMinStayDto {
	@IsString({ optional: false, example: '2025-01-01', pattern: DateStringRegex })
	startDate: string;

	@IsString({ optional: false, example: '2025-01-01', pattern: DateStringRegex })
	endDate: string;

	@IsNumber({ optional: false, minValue: 1 })
	minStay: number;

	@IsString({ optional: false, example: 'active' })
	status: 'active' | 'inactive';
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class ListingFlexRateDto {
	@IsString({ optional: false, example: '2025-01-01', pattern: DateStringRegex })
	startDate: string;

	@IsString({ optional: false, example: '2025-01-01', pattern: DateStringRegex })
	endDate: string;

	@IsString({ optional: false, example: 'active' })
	status: 'active' | 'inactive';

	@IsNumber({ optional: false, minValue: 1 })
	value: number;

	@IsNumber({ optional: true, minValue: 1 })
	weekendValue?: number;

	@IsString({ optional: false, example: 'nightly' })
	type: 'nightly' | 'weekly' | 'monthly';
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class ListingCustomRateDto {
	@IsString({ optional: false })
	name: string;

	@IsString({ optional: false, example: 'active' })
	status: 'active' | 'inactive';

	@IsNumber({ optional: false, minValue: 1 })
	value: number;

	@IsString({ optional: false })
	type: (typeof CustomRateTypes)[number];

	@IsBoolean({ optional: false })
	isPercentage: boolean;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class ListingAmenityDetailDto {
	@IsString({ optional: false })
	inputType: string;

	@IsString({ optional: false })
	inputValue: string;

	@IsBoolean({ optional: true })
	isSecret?: boolean;

	@IsString({ optional: true })
	amenityDetailKey: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class ListingAmenityDto {
	@IsString({ optional: true })
	amenitySubCategoryKey?: string;

	@IsNested({ type: ListingAmenityDetailDto, optional: false, isArray: true })
	details: ListingAmenityDetailDto[];
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class ListingCustomAmenityDto {
	@IsString({ optional: true })
	key?: string;

	@IsString({ optional: true })
	name?: string;

	@IsNested({ type: ListingAmenityDetailDto, optional: false, isArray: true })
	details: ListingAmenityDetailDto[];
}
@JoiSchemaOptions({
	allowUnknown: true,
})
export class CreateListingDto {
	@JoiSchema(getClassSchema(ListingStatusDto))
	@IsNested({ type: ListingStatusDto, optional: false })
	status: ListingStatusDto;

	@IsNested({ type: ListingAvailabilityDto, optional: false, isArray: true })
	availability: ListingAvailabilityDto[];

	@IsString({ optional: true })
	roomType?: string;

	@IsString({ optional: true })
	bookingDurationType?: string;

	@IsNumber({ optional: true })
	instantBookingTier?: number;

	@IsNumber({ optional: true })
	requestBookingTier?: number;

	@IsNumber({ optional: true })
	futureBookingMonths?: number;

	@IsNested({ type: ListingCiCoDto, optional: false, isArray: true })
	cico: ListingCiCoDto[];

	@JoiSchema(getClassSchema(ListingCiCoTimesDto))
	@IsNested({ type: ListingCiCoTimesDto, optional: true })
	cicoTimes?: ListingCiCoTimesDto;

	@JoiSchema(getClassSchema(ListingContentDto))
	@IsNested({ type: ListingContentDto, optional: true })
	content: ListingContentDto;

	@IsNested({ type: ListingFlexRateDto, optional: true, isArray: true })
	flexMinStays: ListingFlexMinStayDto[];

	@IsNested({ type: ListingFlexRateDto, optional: true, isArray: true })
	flexRates: ListingFlexRateDto[];

	@IsNested({ type: ListingCustomRateDto, optional: true, isArray: true })
	customRates: ListingCustomRateDto[];

	@IsBoolean({ optional: true })
	messageHost?: boolean;

	@IsNested({ type: ListingAmenityDto, optional: true, isArray: true })
	amenities?: ListingAmenityDto[];

	@IsNested({ type: ListingCustomAmenityDto, optional: true, isArray: true })
	customAmenities?: ListingCustomAmenityDto[];
}
