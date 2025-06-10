import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AppLogger } from '@/app.logger';
import { PartnerService } from './partner.service';
import { AdminGuard } from '@/auth/guards/admin.guard';
import { ApiFilterQuery } from '@/core/pipes/parse-json.pipe';
import { handleWhereSearchTerm } from '@/core/utils';
import { CreatePartnerDto, UpdatePartnerDto } from './dto/create-partner.dto';
import { FindPartnerDto } from './dto/find-partner.dto';
import { ValidatePartnerCredentialsDto, GetAvailableListingsDto } from './dto/validate-partner.dto';
import { AggregatorManagerService } from '../aggregator-manager.service';
import mongoose from 'mongoose';
import { Request } from '@/core/types';

/**
 * Controller for managing partner-related operations in the application.
 * This class handles incoming requests related to partner creation, retrieval,
 * updates, and deletions, delegating the business logic to the appropriate services.
 * It serves as the entry point for partner management functionalities, ensuring
 * that all operations are performed in a secure and efficient manner.
 */
@Controller('aggregator/partners')
@ApiTags('Aggregator partners')
@ApiBearerAuth()
export class PartnerController {
	private readonly logger = new AppLogger(PartnerController.name);
	constructor(
		private readonly service: PartnerService,
		private readonly aggregatorManagerService: AggregatorManagerService,
	) {}

	/**
	 * Input: dto: CreatePartnerDto
	 * Output: Promise<any>
	 */
	@Post()
	@UseGuards(AdminGuard)
	async create(@Body() dto: CreatePartnerDto) {
		return this.service.createPartner(dto);
	}

	/**
	 * Input:
	 *   id: string
	 *   dto: UpdatePartnerDto
	 * Output: Promise<any>
	 */
	@Patch(':id')
	@UseGuards(AdminGuard)
	async update(@Param('id') id: string, @Body() dto: UpdatePartnerDto) {
		return this.service.updatePartner(id, dto);
	}

	/**
	 * Input: query: FindPartnerDto
	 * Output: Promise<any[]>
	 */
	@Get()
	@UseGuards(AdminGuard)
	@ApiFilterQuery('filter', FindPartnerDto)
	async find(@Query('filter') query: FindPartnerDto) {
		const where = handleWhereSearchTerm(query.where, ['name', 'accountId', 'aggregator']);
		if (where?.ids) {
			where._id = { $in: where.ids.map((id: string) => new mongoose.Types.ObjectId(id)) };
			delete where.ids;
		}
		if (where?.accountIds) {
			where.accountId = { $in: where.accountIds };
			delete where.accountIds;
		}

		return this.service.find(where, { limit: query.limit, skip: query.skip, populate: ['host'] });
	}

	/**
	 * Input: id: string
	 * Output: Promise<{ success: boolean; report?: any; error?: string }>
	 */
	@Post(':id/sync')
	@UseGuards(AdminGuard)
	async sync(@Param('id') id: string) {
		this.logger.debug(`Syncing partner ${id}`);

		try {
			const report = await this.aggregatorManagerService.sync(id, 0, false, true);
			await this.service.updateOne({ _id: id }, { $set: { lastSyncedAt: new Date(), lastSyncError: null } });
			return {
				success: true,
				report,
			};
		} catch (error) {
			this.logger.error(error);
			await this.service.updateOne({ _id: id }, { $set: { lastSyncError: JSON.stringify(error, null, 4) } });
			return {
				success: false,
				error: error.message,
			};
		}
	}

	/**
	 * Input: req: Request
	 * Output: Promise<{ acknowledge: boolean }>
	 */
	@Get('changes-webhook')
	async changes(@Req() req: Request) {
		await this.aggregatorManagerService.syncWebhookChanges('rentals_united', req);

		return {
			acknowledge: true,
		};
	}

	/**
	 * Validates partner credentials and account information
	 * Input: dto: ValidatePartnerCredentialsDto
	 * Output: Promise<any>
	 */
	@Post('validate-credentials')
	@UseGuards(AdminGuard)
	async validateCredentials(@Body() dto: ValidatePartnerCredentialsDto) {
		return this.aggregatorManagerService.validatePartnerCredentials(dto);
	}

	/**
	 * Fetches available listings for partner selection
	 * Input: dto: GetAvailableListingsDto
	 * Output: Promise<any>
	 */
	@Post('available-listings')
	@UseGuards(AdminGuard)
	async getAvailableListings(@Body() dto: GetAvailableListingsDto) {
		return this.aggregatorManagerService.getAvailableListings(dto);
	}
}
