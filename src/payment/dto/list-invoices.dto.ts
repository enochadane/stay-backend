import { IsString, IsNested, IsNumber } from '@hippo-oss/nest-dto/openapi';
import { JoiSchema, JoiSchemaOptions, getClassSchema } from 'joi-class-decorators';
import { IsMongoId } from 'class-validator';
import { DateRangeDto } from '@/inventory/dto/find-listings.dto';

/**
 * Data Transfer Object (DTO) for listing invoices.
 * This class defines the structure and validation rules for invoice listing requests,
 * ensuring that all necessary information is provided for retrieving invoices.
 * It serves as a contract between the client and server, facilitating secure and
 * efficient invoice management within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class WhereInvoiceDto {
	@IsString({ optional: true })
	@IsMongoId()
	listing?: string;

	@IsString({ optional: true })
	invoiceNumber?: string;

	@IsString({ optional: true })
	email?: string;

	@IsString({ optional: true })
	subscription?: string;

	@JoiSchema(getClassSchema(DateRangeDto).optional())
	@IsNested({ type: DateRangeDto, optional: true })
	createdAt?: DateRangeDto;
}

@JoiSchemaOptions({
	allowUnknown: true,
})
export class FilterInvoiceDto {
	@JoiSchema(getClassSchema(WhereInvoiceDto).optional())
	@IsNested({ type: WhereInvoiceDto, optional: true })
	where?: WhereInvoiceDto;

	@IsNumber({ optional: true, example: 10 })
	limit? = 10;

	@IsString({ optional: true })
	startingAfter?: string;
}
