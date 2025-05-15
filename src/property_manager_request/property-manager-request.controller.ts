import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AppLogger } from '@/app.logger';
import { PropertyManagerRequestService } from './property-manager-request.service';
import { CreatePropertyManagerRequestDto } from './dto/property-manager-request.dto';

/**
 * Controller for managing property manager request operations within the application.
 * This class handles incoming requests related to property manager request creation,
 * retrieval, updates, and deletions, delegating the business logic to the appropriate services.
 * It serves as the entry point for property manager request functionalities, ensuring
 * that all operations are performed efficiently and securely.
 */
@Controller('property-manager-requests')
@ApiTags('PropertyManagerRequest')
export class PropertyManagerRequestController {
	private readonly logger = new AppLogger(PropertyManagerRequestController.name);
	constructor(private readonly service: PropertyManagerRequestService) {}

	@Post()
	async create(@Body() dto: CreatePropertyManagerRequestDto) {
		return this.service.createPropertyManagerRequest(dto);
	}
}
