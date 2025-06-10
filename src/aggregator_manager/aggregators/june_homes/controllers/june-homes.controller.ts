// cspell:words coliving diggs june
import {
	Body,
	Controller,
	Get,
	HttpCode,
	HttpException,
	HttpStatus,
	Post,
	UsePipes,
	ValidationPipe,
} from '@nestjs/common';
import { JuneHomesService } from '../services/june-homes.service';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CreateLeadDto } from '../dto/lead.dto';
import { AppLogger } from '@/app.logger';
import { JuneHomesApiService } from '../services/june-homes-api.service';

@ApiTags('June Homes')
@Controller('june-homes')
export class JuneHomesController {
	private readonly logger = new AppLogger(JuneHomesController.name);
	constructor(
		private readonly juneHomesService: JuneHomesService,
		private readonly juneHomeApiService: JuneHomesApiService,
	) {}

	/**
	 * Retrieves property data from the June Homes feed.
	 * @returns A promise that resolves to the feed data.
	 */
	@Get('feeds')
	@ApiOperation({ summary: 'Get all Feeds June Homes properties' })
	@ApiResponse({ status: 200, description: 'Successfully retrieved properties' })
	async getFeedData() {
		try {
			return await this.juneHomesService.getFeedData();
		} catch {
			throw new HttpException('Failed to retrieve June Homes properties', HttpStatus.INTERNAL_SERVER_ERROR);
		}
	}

	/**
	 * Triggers a manual sync of June Homes properties to the database
	 * @returns A promise that resolves to the sync result
	 */
	@Post('feeds/sync')
	@ApiOperation({ summary: 'Trigger manual sync of June Homes properties' })
	@ApiResponse({
		status: 200,
		description: 'Sync completed successfully',
		schema: {
			type: 'object',
			properties: {
				success: { type: 'boolean' },
				syncedCount: { type: 'number' },
				totalCount: { type: 'number' },
				timestamp: { type: 'string', format: 'date-time' },
			},
		},
	})
	@ApiResponse({
		status: 500,
		description: 'Failed to sync properties',
		schema: {
			type: 'object',
			properties: {
				statusCode: { type: 'number' },
				message: { type: 'string' },
				error: { type: 'string' },
			},
		},
	})
	async syncProperties() {
		try {
			const result = await this.juneHomesService.syncJunHomesToDBListing();
			return {
				success: result.success,
				syncedCount: result.syncedCount,
				totalCount: result.syncedCount,
				timestamp: new Date().toISOString(),
			};
		} catch (error) {
			throw new HttpException(
				{
					statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
					message: 'Failed to sync June Homes properties',
					error: error.message,
				},
				HttpStatus.INTERNAL_SERVER_ERROR,
			);
		}
	}

	@Post('lead')
	@UsePipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }))
	@HttpCode(HttpStatus.CREATED)
	async submitLeadToJuneHomes(@Body() createLeadDto: CreateLeadDto) {
		this.logger.log(`Received request to submit lead: ${JSON.stringify(createLeadDto)}`);
		try {
			const result = await this.juneHomeApiService.createLead(createLeadDto);
			this.logger.log(`Lead submitted successfully to June Homes. Result: ${JSON.stringify(result)}`);

			return result; // This will be the response from June Homes API
		} catch (error) {
			this.logger.error(`Error submitting lead to June Homes: ${error.message}`, error.stack);

			throw error;
		}
	}
}
