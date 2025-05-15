import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { MergedSearchService } from './merged-search.service';
import { MergedSearchDto } from './dto/merged-search.dto';
import { CurrentToken, JwtAuthGuard } from '@/nest-auth';
import { JwtPayload } from '@/auth/auth.types';

/**
 * Controller for managing merged search operations within the application.
 * This class handles incoming requests related to merged search data retrieval,
 * delegating the business logic to the appropriate services. It serves as the
 * entry point for merged search functionalities, ensuring that all operations
 * are performed efficiently and securely.
 */
@Controller('merged-search')
@ApiTags('Merged Search')
export class MergedSearchController {
	constructor(private readonly service: MergedSearchService) {}

	@Post('search')
	@UseGuards(new JwtAuthGuard(true))
	/**
	 * @param dto MergedSearchDto
	 * @param token JwtPayload | undefined
	 * @returns Promise<any>
	 */
	async search(@Body() dto: MergedSearchDto, @CurrentToken() token?: JwtPayload) {
		return this.service.search(dto, 0, token?.sub);
	}
}
