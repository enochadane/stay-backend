import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AppLogger } from '@/app.logger';
import { AggregatorManagerService } from './aggregator-manager.service';
import { AdminGuard } from '@/auth/guards/admin.guard';

/**
 * Controller class for managing aggregator configurations.
 * Provides endpoints for retrieving aggregator secret keys
 * and managing aggregator settings. Restricted to admin
 * users only to ensure secure access to sensitive
 * configuration data.
 */
@Controller('aggregator-managers')
@ApiTags('Aggregator Manager')
@ApiBearerAuth()
export class AggregatorManagerController {
	private readonly logger = new AppLogger(AggregatorManagerController.name);
	constructor(private readonly service: AggregatorManagerService) {}

	/**
	 * Input: none
	 * Output: Promise<Record<string, string>>
	 */
	@Get('secret-keys')
	@UseGuards(AdminGuard)
	async getSecretKeys() {
		return this.service.getSecretKeys();
	}
}
