import { IsString, IsNested, IsBoolean, IsEnum } from '@hippo-oss/nest-dto/openapi';
import { JoiSchema, JoiSchemaOptions, getClassSchema } from 'joi-class-decorators';
import * as Joi from 'joi';
import { FilterDto } from '@/common/filter.dto';
import { SUBSCRIPTION_TYPE } from '@/payment/payment.constants';
import { DateStringRegex } from '@/core/utils';
import { IsMongoId } from 'class-validator';

/**
 * Data Transfer Object (DTO) for finding property listings in the application.
 * This class defines the structure and validation rules for listing search requests,
 * ensuring that all necessary information is provided for retrieving listings.
 * It serves as a contract between the client and server, facilitating secure
 * and efficient listing search operations.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class DateRangeDto {
	@IsString({ optional: true, pattern: DateStringRegex })
	start?: string;

	@IsString({ optional: true, pattern: DateStringRegex })
	end?: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class WhereListingDto {
	@IsString({ optional: true })
	@IsMongoId()
	id?: string;

	@IsString({ optional: true })
	provider?: string;

	@IsEnum({ optional: true, enum: SUBSCRIPTION_TYPE })
	currentSubscriptionType?: SUBSCRIPTION_TYPE;

	@IsString({ optional: true })
	currentSubscriptionId?: string;

	@IsString({ optional: true })
	city?: string;

	@IsString({ optional: true })
	province?: string;

	@IsString({ optional: true })
	country?: string;

	@IsString({ optional: true })
	postalCode?: string;

	@JoiSchema(getClassSchema(DateRangeDto).optional())
	@IsNested({ type: DateRangeDto, optional: true })
	createdAt?: DateRangeDto;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class IncludeMyListingDto {
	@IsBoolean({ optional: true, example: true })
	futureBookingsCount?: boolean;

	@IsBoolean({ optional: true, example: true })
	license?: boolean;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class FilterHostListingDto extends FilterDto {
	@JoiSchema(getClassSchema(WhereListingDto).optional())
	@IsNested({ type: WhereListingDto, optional: true })
	where?: WhereListingDto;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class WhereMyListingDto extends WhereListingDto {
	@IsBoolean({ optional: true, example: false })
	excludeLicenses?: boolean;

	@IsBoolean({ optional: true, example: true })
	published?: boolean;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class FilterMyListingDto extends FilterDto {
	@JoiSchema(getClassSchema(WhereMyListingDto).optional())
	@IsNested({ type: WhereMyListingDto, optional: true })
	where?: WhereMyListingDto;

	@JoiSchema(getClassSchema(IncludeMyListingDto).optional())
	@IsNested({ type: IncludeMyListingDto, optional: true })
	include?: IncludeMyListingDto;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class WhereAdminListingDto extends WhereMyListingDto {
	@IsString({ optional: true })
	@IsMongoId()
	host?: string;

	@IsString({ optional: true })
	hostEmail?: string;

	@IsString({ optional: true })
	searchQuery?: string;

	@IsEnum({ optional: true, enum: SUBSCRIPTION_TYPE })
	subscriptionPlan?: SUBSCRIPTION_TYPE;

	@JoiSchema(Joi.string().valid('direct', 'byrequest', 'inquiry').optional())
	@IsString({ optional: true })
	bookingType?: string;

	@IsBoolean({ optional: true })
	scottStay?: boolean;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class IncludeAdminListingDto extends IncludeMyListingDto {
	@IsBoolean({ optional: true, example: true })
	host?: boolean;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class FilterAdminListingDto extends FilterDto {
	@JoiSchema(getClassSchema(WhereAdminListingDto).optional())
	@IsNested({ type: WhereAdminListingDto, optional: true })
	where?: WhereAdminListingDto;

	@JoiSchema(getClassSchema(IncludeAdminListingDto).optional())
	@IsNested({ type: IncludeAdminListingDto, optional: true })
	include?: IncludeAdminListingDto;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class WhereGeoReportDto {
	@IsString({ optional: true })
	city?: string;

	@IsString({ optional: true })
	province?: string;

	@IsString({ optional: true })
	country?: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class FilterGeoReportDto extends FilterDto {
	@JoiSchema(getClassSchema(WhereGeoReportDto).optional())
	@IsNested({ type: WhereGeoReportDto, optional: true })
	where?: WhereGeoReportDto;
}
