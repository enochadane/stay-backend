import { DateStringRegex } from '@/core/utils';
import { IsBoolean, IsNested, IsNumber, IsString } from '@hippo-oss/nest-dto/openapi';
import { JoiSchemaOptions } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for updating calendar information for property listings.
 * This class defines the structure and validation rules for calendar update requests,
 * ensuring that all necessary information is provided for managing listing availability.
 * It serves as a contract between the client and server, facilitating secure and
 * efficient calendar management within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class UpdateDefaultCalendarDto {
	@IsNumber({ optional: true, nullable: true })
	price?: number;

	@IsNumber({ optional: true, nullable: true })
	minStay?: number;

	@IsNumber({ optional: true, nullable: true })
	maxStay?: number;

	@IsBoolean({ optional: true, nullable: true })
	checkInAllowed?: boolean;

	@IsBoolean({ optional: true, nullable: true })
	checkOutAllowed?: boolean;

	@IsString({ optional: true, isArray: true })
	notes?: string[];

	@IsNumber({ optional: true, nullable: true })
	bookingLeadHours?: number;

	@IsString({ optional: true, nullable: true })
	currency?: string;

	@IsNumber({ optional: true, nullable: true })
	weekendPrice?: number;

	@IsNumber({ optional: true, nullable: true })
	weeklyPrice?: number;

	@IsNumber({ optional: true, nullable: true })
	monthlyPrice?: number;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class UpdateCalendarDateDto {
	@IsString({ example: '2025-01-01', pattern: DateStringRegex })
	date: string;

	@IsBoolean({ optional: true, nullable: true })
	blocked: boolean;

	@IsNumber({ optional: true, nullable: true })
	price?: number;

	@IsNumber({ optional: true, nullable: true })
	minStay?: number;

	@IsNumber({ optional: true, nullable: true })
	maxStay?: number;

	@IsBoolean({ optional: true, nullable: true })
	checkInAllowed?: boolean;

	@IsBoolean({ optional: true, nullable: true })
	checkOutAllowed?: boolean;

	@IsString({ optional: true, isArray: true })
	notes?: string[];

	@IsNumber({ optional: true, nullable: true })
	bookingLeadHours?: number;

	@IsString({ optional: true, nullable: true })
	currency?: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class UpdateCalendarDto {
	@IsNested({ type: UpdateCalendarDateDto, isArray: true })
	calendar: UpdateCalendarDateDto[];
}
