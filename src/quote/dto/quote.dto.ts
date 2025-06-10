import { DateStringRegex } from '@/core/utils';
import { IsNumber, IsString, IsUUID } from '@hippo-oss/nest-dto/openapi';
import { IsMongoId } from 'class-validator';
import { JoiSchemaOptions } from 'joi-class-decorators';
import mongoose from 'mongoose';

/**
 * Data Transfer Object (DTO) for managing quote-related operations.
 * This class defines the structure and validation rules for quote data,
 * ensuring that all necessary information is provided for creating and managing quotes.
 * It serves as a contract between the client and server, facilitating secure and
 * efficient quote management within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class CreateQuoteDto {
	@IsString({ example: new mongoose.Types.ObjectId() })
	@IsMongoId()
	listingId: string;

	@IsString({ optional: true, example: new mongoose.Types.ObjectId() })
	@IsMongoId()
	user?: string;

	@IsUUID({ optional: true })
	v3AccountId?: string;

	@IsString({ optional: true, example: new mongoose.Types.ObjectId() })
	@IsMongoId()
	guest?: string;

	@IsString({ example: '2024-05-01', pattern: DateStringRegex })
	checkIn: string;

	@IsString({ example: '2024-05-10', pattern: DateStringRegex })
	checkOut: string;

	@IsNumber({ example: 2, minValue: 1 })
	adults = 2;

	@IsNumber({ optional: true })
	children = 0;

	@IsNumber({ optional: true })
	infants = 0;

	@IsNumber({ optional: true })
	pets = 0;
}
