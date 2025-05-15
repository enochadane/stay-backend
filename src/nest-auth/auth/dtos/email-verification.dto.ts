import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional } from 'class-validator';

export class EmailVerificationDto {
	@IsString()
	@ApiProperty()
	email: string;

	@IsOptional()
	@IsString()
	@ApiProperty({ required: false })
	redirect?: string;
}
