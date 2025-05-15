import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AppLogger } from '@/app.logger';
import { KlaviyoService } from './klaviyo.service';

/**
 * Controller that handles Klaviyo-related operations.
 * Manages interactions with the Klaviyo email marketing platform,
 * providing endpoints for tracking events, managing lists,
 * and handling email marketing operations.
 */
@Controller('klaviyo')
@ApiTags('Klaviyo')
export class KlaviyoController {
	private readonly logger = new AppLogger(KlaviyoController.name);
	constructor(private readonly service: KlaviyoService) {}
}
