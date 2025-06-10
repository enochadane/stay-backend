import { MongoId } from '@/core/types';
import { IsEnum, IsBoolean, IsNested, IsNumber, IsString } from '@hippo-oss/nest-dto/openapi';
import { IsMongoId } from 'class-validator';
import { JoiSchema, JoiSchemaOptions } from 'joi-class-decorators';
import { BookingStatus } from '../booking.schema';
import { Joi } from '@/core/joi';
import mongoose from 'mongoose';

/**
 * Data Transfer Object (DTO) for booking requests.
 * This class defines the structure and validation rules for booking data,
 * ensuring that all necessary information is provided for creating and managing
 * bookings. It serves as a contract between the client and server, facilitating
 * secure and efficient booking operations within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class CreateBookingDto {
	@IsString({ example: new mongoose.Types.ObjectId() })
	@IsMongoId()
	quoteId: MongoId;

	@IsString({ optional: true, example: new mongoose.Types.ObjectId() })
	@IsMongoId()
	accountId: MongoId;

	// @IsString({ optional: true, example: new mongoose.Types.ObjectId() })
	// @IsMongoId()
	// guest?: string;

	@IsBoolean({ optional: true })
	klarna?: boolean;

	@IsString({ optional: true })
	referralId?: string;
}

export enum HostBookingStatus {
	ACCEPTED = 'ACCEPTED',
	DECLINED = 'DECLINED',
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class UpdateHostBookingStatusDto {
	@IsEnum({ enum: HostBookingStatus })
	status: HostBookingStatus;

	@IsString()
	@IsMongoId()
	host: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class UpdateHostBookingStatusOnlyDto {
	@IsEnum({ enum: HostBookingStatus })
	status: HostBookingStatus;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class WhereBookingDto {
	@IsEnum({ enum: BookingStatus, optional: true })
	status?: BookingStatus;

	@IsString({ optional: true })
	id?: string;

	@IsString({ optional: true })
	hostId?: string;

	@IsString({ optional: true })
	v3AccountId?: string;

	@IsString({ optional: true, example: new mongoose.Types.ObjectId() })
	@IsMongoId()
	guest?: string;

	@IsString({ optional: true, example: new mongoose.Types.ObjectId() })
	@IsMongoId()
	user?: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class GetBookingsDto {
	@IsNested({ type: WhereBookingDto, optional: true })
	where?: WhereBookingDto;

	@IsNumber({ optional: true, example: 10 })
	@JoiSchema(Joi.number().max(10))
	limit? = 10;

	@IsNumber({ optional: true, example: 0 })
	skip? = 0;
}
