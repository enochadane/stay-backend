import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreateQuoteDto } from './dto/quote.dto';
import { QuoteService } from './quote.service';
import { ValidObjectIdPipe } from '@/core/pipes/valid-object-id.pipe';

/**
 * Controller for managing quote-related operations within the application.
 * This class handles incoming requests related to quote creation, retrieval,
 * updates, and deletions, delegating the business logic to the appropriate services.
 * It serves as the entry point for quote management functionalities, ensuring
 * that all operations are performed efficiently and securely.
 */
@Controller('quotes')
@ApiTags('Quote')
export class QuoteController {
	constructor(private readonly service: QuoteService) {}

	@Post()
	async createQuote(@Body() dto: CreateQuoteDto) {
		return this.service.createQuote(dto);
	}

	@Get(':id')
	async findById(@Param('id', new ValidObjectIdPipe()) id: string) {
		return this.service.findById(id);
	}
}
