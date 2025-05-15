import { IsDate, IsNumber, IsString } from '@hippo-oss/nest-dto/openapi';
import { JoiSchemaOptions } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for marketing DMA operations.
 * This class defines the structure and validation rules for marketing-related data,
 * ensuring that all necessary information is provided for managing marketing campaigns.
 * It serves as a contract between the client and server, facilitating secure and
 * efficient marketing management within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class CreateMarketingDMADto {
	@IsString()
	address: string;

	@IsNumber()
	radius: number;

	@IsNumber({ isArray: true })
	location: [number, number];

	@IsDate({ optional: true })
	inquiryStartDate?: Date;

	@IsDate({ optional: true })
	inquiryEndDate: Date;
}
