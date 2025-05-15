import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { RedawningService } from './redawning.service';
import { RedawningChangeService } from './redawning-change.service';
import { SyncRedawningListingDto } from './dto/sync-redawning-listing.dto';
import Bottleneck from 'bottleneck';

/**
 * Controller for managing Redawning-related operations within the application.
 * This class handles incoming requests related to Redawning data retrieval, updates,
 * and management, delegating the business logic to the appropriate services.
 * It serves as the entry point for Redawning functionalities, ensuring that all
 * operations are performed efficiently and securely.
 */
@Controller('redawning')
@ApiTags('Redawning')
export class RedawningController {
	constructor(
		private readonly service: RedawningService,
		private readonly changeService: RedawningChangeService,
	) {}

	@Post('fixRedawningListingToNewSchema')
	async fixRedawningListingToNewSchema() {
		this.service.fixRedawningListingToNewSchema();
		return { ok: true };
	}

	@Post('syncAvailableDatesForAll')
	async syncAvailableDatesForAll() {
		this.service.syncAvailableDatesForAll();
		return { ok: true };
	}

	@Post('importRedawningChanges')
	async importRedawningChanges() {
		this.changeService.importRedawningChanges();
		return { ok: true };
	}

	@Post('syncLastStatusUpdate')
	async syncLastStatusUpdate() {
		this.changeService.syncLastStatusUpdate();
		return { ok: true };
	}

	@Post('syncRedawningListing')
	async syncRedawningListing(@Body() dto: SyncRedawningListingDto) {
		const limiter = new Bottleneck({ maxConcurrent: 10 });
		const sync = async (listingId) => this.service.syncRedawningListing(listingId, true);
		const limitedSync = limiter.wrap(sync);
		await Promise.allSettled(dto.listingIds.map(limitedSync));
		return { ok: true };
	}
}
