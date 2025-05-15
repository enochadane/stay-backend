import { IsBoolean, IsEnum, IsNested, IsNumber, IsString } from '@hippo-oss/nest-dto/openapi';
import { ListingBookingType } from '../listing.schema';
import { getClassSchema, JoiSchema, JoiSchemaOptions } from 'joi-class-decorators';
import { PictureDto } from '@/picture/dto/picture-dto';
import { IsIn } from 'class-validator';
import { DateStringRegex } from '@/core/utils';
import { Amenities } from '@/constants/amenities-new';

/**
 * Data Transfer Object (DTO) for updating property listing data.
 * This class defines the structure and validation rules for listing update requests,
 * ensuring that all necessary information is provided for managing property listings.
 * It serves as a contract between the client and server, facilitating secure and
 * efficient property listing updates within the application.
 */

export class UpdateListingContentSleepingArrangementsByHostDto {
	@IsString({ optional: true })
	type?: string;

	@IsNumber({ optional: true, minValue: 1 })
	count?: number;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class UpdateListingContentByHostDto {
	@IsNumber({ optional: true, minValue: 1 })
	bedrooms?: number;

	@IsNested({
		type: UpdateListingContentSleepingArrangementsByHostDto,
		optional: true,
		nullable: true,
		isArray: true,
	})
	@JoiSchema(
		[UpdateListingContentSleepingArrangementsByHostDto],
		(arraySchema) => arraySchema.optional(),
		(schema) => schema.optional(),
	)
	sleepingArrangements?: UpdateListingContentSleepingArrangementsByHostDto[];
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class BedDto {
	@IsString({ optional: true })
	type?: string;

	@IsNumber({ optional: true })
	count?: number;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class EventAndPartyDto {
	@IsString()
	type: string;

	@IsNumber({ optional: true })
	attendees?: number;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class AmenityDto {
	@IsString({ example: Amenities[Object.keys(Amenities)[0]].slug })
	@IsIn(Object.keys(Amenities).map((key) => Amenities[key].slug))
	type: string;

	@IsString({ optional: true, example: Amenities[Object.keys(Amenities)[0]].amenities[0].slug })
	@IsIn(Object.keys(Amenities).flatMap((key) => Amenities[key].amenities.map((amenity) => amenity.slug)))
	slug?: string;

	@IsString({ optional: true })
	name?: string;

	@IsString({ optional: true })
	description?: string;

	@IsString({ optional: true, example: 'private' })
	@IsIn(['public', 'private', 'shared'])
	access?: 'public' | 'private' | 'shared';

	@IsBoolean({ optional: true, example: false })
	paid?: boolean;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class BathroomAmenityDto extends AmenityDto {
	@IsString({ example: Amenities.BATHROOM.slug })
	@IsIn([Amenities.BATHROOM.slug, Amenities.OTHER.slug])
	declare type: string;

	@IsString({ optional: true, example: Amenities.BATHROOM.amenities[0].slug })
	@IsIn(Amenities.BATHROOM.amenities.map((amenity) => amenity.slug))
	declare slug?: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class BedroomAmenityDto extends AmenityDto {
	@IsString({ example: Amenities.BEDROOM.slug })
	@IsIn([Amenities.BEDROOM.slug, Amenities.OTHER.slug])
	declare type: string;

	@IsString({ optional: true, example: Amenities.BEDROOM.amenities[0].slug })
	@IsIn(Amenities.BEDROOM.amenities.map((amenity) => amenity.slug))
	declare slug?: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class BedroomDto {
	@IsString()
	type: string;

	@IsString({ optional: true })
	name?: string;

	@IsString({ optional: true })
	note?: string;

	@IsNested({ type: BedDto, optional: true, nullable: true, isArray: true })
	@JoiSchema([BedDto], (arraySchema) => arraySchema.optional(), (schema) => schema.optional())
	beds?: BedDto[];

	@IsNumber({ optional: true })
	bedCount?: number;

	@IsNumber({ optional: true })
	count?: number;

	@IsNested({ type: BedroomAmenityDto, optional: true, nullable: true, isArray: true })
	@JoiSchema([BedroomAmenityDto], (arraySchema) => arraySchema.optional(), (schema) => schema.optional())
	amenities?: BedroomAmenityDto[];
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class BathroomDto {
	@IsString()
	type: string;

	@IsString({ optional: true })
	name?: string;

	@IsNumber({ optional: true })
	count?: number;

	@IsString({ optional: true })
	note?: string;

	@IsNested({ type: BathroomAmenityDto, optional: true, nullable: true, isArray: true })
	@JoiSchema([BathroomAmenityDto], (arraySchema) => arraySchema.optional(), (schema) => schema.optional())
	amenities?: BathroomAmenityDto[];
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class AdditionalLinkDto {
	@IsString()
	name: string;

	@IsString()
	url: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class DiscountDto {
	@IsString({ example: 'flat' })
	@IsIn(['flat', 'percentage'])
	type: 'flat' | 'percentage';

	@IsString({ example: 'weekly' })
	lookupKey: string;

	@IsString({ example: 'Weekly Discount' })
	name: string;

	@IsNumber({ example: 10 })
	value: number;

	@IsString({ example: 'default' })
	group: string;

	@IsNumber({ example: 0 })
	orderInGroup: number;

	@IsString({ optional: true })
	description?: string;

	@IsNumber({ optional: true })
	minStay?: number;

	@IsString({ example: '2025-03-01', optional: true, pattern: DateStringRegex })
	startDate?: string;

	@IsString({ example: '2025-06-01', optional: true, pattern: DateStringRegex })
	endDate?: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class FeeDto {
	@IsString()
	type: string;

	@IsString({ example: 'weekly' })
	lookupKey: string;

	@IsBoolean({ example: true })
	includeInQuote: boolean;

	@IsString({ example: 'per_night', optional: true })
	@IsIn(['per_night', 'per_week', 'per_month', 'per_stay'])
	duration?: 'per_night' | 'per_week' | 'per_month' | 'per_stay';

	@IsString({ example: 'Extra Guest Fee' })
	name: string;

	@IsNumber({ example: 10 })
	value: number;

	@IsString({ optional: true })
	description?: string;

	@IsBoolean({ optional: true, example: false })
	taxable?: boolean;

	@IsBoolean({ optional: true, example: false })
	isTax?: boolean;

	@IsNumber({ optional: true, example: 0 })
	taxPercentage?: number;

	@IsBoolean({ optional: true, example: false })
	alreadyIncludedInRate?: boolean;

	@IsString({ example: '2025-03-01', optional: true, pattern: DateStringRegex })
	startDate?: string;

	@IsString({ example: '2025-06-01', optional: true, pattern: DateStringRegex })
	endDate?: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class UpdateListingByHostDto {
	@IsNested({ type: PictureDto, optional: true, nullable: true, isArray: true })
	@JoiSchema([PictureDto], (arraySchema) => arraySchema.optional(), (schema) => schema.optional())
	images?: PictureDto[];

	@IsNested({ type: UpdateListingContentByHostDto, optional: true, nullable: true })
	@JoiSchema(getClassSchema(UpdateListingContentByHostDto).optional())
	content?: UpdateListingContentByHostDto;

	@IsBoolean({ optional: true })
	useStayCancellationPolicy?: boolean;

	@IsString({ optional: true })
	cancellationPolicy?: string;

	@IsString({ optional: true })
	additionalRules?: string;

	@IsNested({ type: BedroomDto, optional: true, nullable: true, isArray: true })
	@JoiSchema([BedroomDto], (arraySchema) => arraySchema.optional(), (schema) => schema.optional())
	bedRooms?: BedroomDto[];

	@IsNested({ type: BathroomDto, optional: true, nullable: true, isArray: true })
	@JoiSchema([BathroomDto], (arraySchema) => arraySchema.optional(), (schema) => schema.optional())
	bathrooms?: BathroomDto[];

	@IsNested({ type: EventAndPartyDto, optional: true, nullable: true, isArray: true })
	@JoiSchema([EventAndPartyDto], (arraySchema) => arraySchema.optional(), (schema) => schema.optional())
	eventsAndParties?: EventAndPartyDto[];

	@IsNested({ type: DiscountDto, optional: true, nullable: true, isArray: true })
	@JoiSchema([DiscountDto], (arraySchema) => arraySchema.optional(), (schema) => schema.optional())
	discounts?: DiscountDto[];

	@IsNested({ type: FeeDto, optional: true, nullable: true, isArray: true })
	@JoiSchema([FeeDto], (arraySchema) => arraySchema.optional(), (schema) => schema.optional())
	fees?: FeeDto[];

	@IsNested({ type: AmenityDto, optional: true, nullable: true, isArray: true })
	@JoiSchema([AmenityDto], (arraySchema) => arraySchema.optional(), (schema) => schema.optional())
	amenitiesV4?: AmenityDto[];

	@IsNested({ type: AdditionalLinkDto, optional: true, nullable: true, isArray: true })
	@JoiSchema([AdditionalLinkDto], (arraySchema) => arraySchema.optional(), (schema) => schema.optional())
	additionalLinks?: AdditionalLinkDto[];

	@IsBoolean({ optional: true })
	useExternalBookingUrl?: boolean;

	@IsString({ optional: true })
	externalBookingUrl?: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class UpdateListingByAdminDto extends UpdateListingByHostDto {
	@IsNumber({ optional: true })
	adminScore?: number;

	@IsEnum({ enum: ListingBookingType, optional: true })
	bookingType?: ListingBookingType;

	@IsBoolean({ optional: true })
	scottStay?: boolean;
}
