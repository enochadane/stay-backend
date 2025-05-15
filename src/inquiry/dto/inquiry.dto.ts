import { FilterDto } from '@/common/filter.dto';
import { DateStringRegex } from '@/core/utils';
import { IsString, IsNumber, IsNested } from '@hippo-oss/nest-dto/openapi';
import { IsMongoId } from 'class-validator';
import { getClassSchema, JoiSchema, JoiSchemaOptions } from 'joi-class-decorators';
import mongoose from 'mongoose';

/**
 * Data Transfer Object (DTO) for inquiry-related operations.
 * This class defines the structure and validation rules for inquiry data,
 * ensuring that all necessary information is provided for creating and managing
 * inquiries. It serves as a contract between the client and server, facilitating
 * secure and efficient inquiry management within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class CreateInquiryDto {
	@IsString({ example: new mongoose.Types.ObjectId() })
	@IsMongoId()
	listing: string;

	@IsString({ example: new mongoose.Types.ObjectId(), optional: true })
	@IsMongoId()
	guest?: string;

	@IsString({ example: new mongoose.Types.ObjectId(), optional: true })
	@IsMongoId()
	user?: string;

	@IsString({ example: '2024-05-01', pattern: DateStringRegex })
	checkIn: string;

	@IsString({ example: '2024-05-10', pattern: DateStringRegex })
	checkOut: string;

	@IsNumber({ example: 2, minValue: 1 })
	adults = 2;

	@IsNumber({ optional: true })
	children = 0;

	@IsString({})
	message: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class WhereAdminInquiryDto {
	@IsString({ example: new mongoose.Types.ObjectId(), optional: true })
	@IsMongoId()
	id?: string;

	@IsString({ example: new mongoose.Types.ObjectId(), optional: true })
	@IsMongoId()
	listing?: string;

	@IsString({ example: new mongoose.Types.ObjectId(), optional: true })
	@IsMongoId()
	user?: string;

	@IsString({ example: new mongoose.Types.ObjectId(), optional: true })
	@IsMongoId()
	host?: string;

	@IsString({ optional: true })
	searchTerm?: string;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class FilterAdminInquiryDto extends FilterDto {
	@JoiSchema(getClassSchema(WhereAdminInquiryDto).optional())
	@IsNested({ type: WhereAdminInquiryDto, optional: true })
	where?: WhereAdminInquiryDto;
}
