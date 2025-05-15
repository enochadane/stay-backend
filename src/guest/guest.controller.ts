import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreateGuestDto } from './dto/guest.dto';
import { GuestService } from './guest.service';

/**
 * Controller for managing guest-related operations within the application.
 * This class handles incoming requests related to guest creation, retrieval,
 * updates, and deletions, delegating the business logic to the appropriate services.
 * It serves as the entry point for guest management functionalities, ensuring
 * that all operations are performed efficiently and securely.
 */
@Controller('guests')
@ApiTags('Guest')
export class GuestController {
	constructor(private readonly service: GuestService) {}

	/**
	 * Creates a new guest.
	 * @param dto - The data transfer object containing guest details.
	 * @returns A promise that resolves to the created guest.
	 */
	@Post()
	async create(@Body() dto: CreateGuestDto) {
		return this.service.create({ ...dto, type: dto.type || 'checkout' });
	}

	/**
	 * Finds a guest by ID.
	 * @param id - The ID of the guest to find.
	 * @returns A promise that resolves to the guest if found.
	 */
	@Get(':id')
	async findById(@Param('id') id: string) {
		return this.service.findById(id);
	}
}
