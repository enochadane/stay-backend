import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsString, ValidateNested } from 'class-validator';
import { PhoneDto } from './phone.dto';

export class PhoneVerificationDto {
	@ValidateNested()
	@ApiProperty()
	@Type(() => PhoneDto)
	phone: PhoneDto;

	@ApiProperty()
	@IsString()
	token: string;
}
