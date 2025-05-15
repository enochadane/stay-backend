import { Body, Controller, Delete, Get, Param, Post, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AppLogger } from '@/app.logger';
import { ValidObjectIdPipe } from '@/core/pipes/valid-object-id.pipe';
import { MarketingDMAService } from './marketing-dma.service';
import { CreateMarketingDMADto } from './dto/marketing-dma.dto';
import { AdminGuard } from '@/auth/guards/admin.guard';
import { Response } from 'express';

@Controller('marketing-dma')
@ApiTags('Marketing DMA')
@ApiBearerAuth()
@UseGuards(AdminGuard)
export class MarketingDMAController {
	private readonly logger = new AppLogger(MarketingDMAController.name);
	constructor(private readonly service: MarketingDMAService) {}

	/**
	 * @param dto CreateMarketingDMADto
	 * @returns Promise<any>
	 */
	@Post()
	async create(@Body() dto: CreateMarketingDMADto) {
		const marketingDMA = await this.service.create(dto);
		await this.service.updateMarketingDMAs(marketingDMA._id);
		return this.service.findById(marketingDMA._id);
	}

	/**
	 * @param id string
	 * @returns Promise<any>
	 */
	@Delete(':id')
	async delete(@Param('id', new ValidObjectIdPipe()) id: string) {
		return this.service._model.deleteOne({ _id: id });
	}

	/**
	 * @param res Response
	 * @returns Promise<void>
	 */
	@Get('download-csv')
	async downloadCsv(@Res() res: Response) {
		// Set response headers for CSV download
		res.setHeader('Content-Type', 'text/csv');
		res.setHeader('Content-Disposition', 'attachment; filename=marketing-dma.csv');

		// Get CSV stream and pipe it to the response
		const csvStream = await this.service.downloadCsv();
		csvStream.pipe(res);
	}

	/**
	 * @returns Promise<any>
	 */
	@Get()
	async get() {
		return this.service.find({});
	}
}
