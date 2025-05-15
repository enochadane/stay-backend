import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class PhoneDto {
	@ApiProperty()
	@IsString()
	@MinLength(9)
	@MaxLength(14)
	number: string;

	@IsOptional()
	@ApiProperty({ required: false })
	@IsString()
	@MinLength(1)
	@MaxLength(4)
	countryCode?: string;

	@IsOptional()
	@ApiProperty({ required: false })
	@IsString()
	@MinLength(1)
	@MaxLength(4)
	countryCodeText?: string;
}
