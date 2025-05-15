import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { JoiSchemaOptions } from 'joi-class-decorators';

/**
 * Data transfer object for creating a support email request.
 * Contains fields for capturing user inquiries and contact information
 * to be sent to the support team.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class SupportEmailDto {
	@ApiProperty({ description: 'Topic of the support request' })
	@IsString()
	@IsNotEmpty()
	topic: string;

	@ApiProperty({ description: 'Email address of the person requesting support' })
	@IsEmail()
	@IsNotEmpty()
	email: string;

	@ApiProperty({ description: 'Phone number of the person requesting support', required: false })
	@IsString()
	@IsOptional()
	phone?: string;

	@ApiProperty({ description: 'Message content of the support request' })
	@IsString()
	@IsNotEmpty()
	message: string;
}
