import { Body, Controller, Get, Param, Patch, Post, Query, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AppLogger } from '@/app.logger';
import { PropertyInfoCaptureService } from './property-info-capture.service';
import { CreatePropertyInfoCaptureDto } from './dto/property-info-capture.dto';
import { ValidObjectIdPipe } from '@/core/pipes/valid-object-id.pipe';
import { Response } from 'express';
import { RoleGuard } from '@/auth/guards/role.guard';
import { UserRole } from '@/user/user.schema';
import { JwtAuthGuard } from '@/nest-auth';
import { ApiFilterQuery } from '@/core/pipes/parse-json.pipe';
import { FilterDto } from '@/common/filter.dto';

@Controller('property-info-captures')
@ApiTags('PropertyInfoCapture')
export class PropertyInfoCaptureController {
	private readonly logger = new AppLogger(PropertyInfoCaptureController.name);
	constructor(private readonly service: PropertyInfoCaptureService) {}

	@Post()
	async create(@Body() dto: CreatePropertyInfoCaptureDto) {
		return this.service.create(dto);
	}

	@Patch(':id')
	async update(@Param('id', new ValidObjectIdPipe()) id: string, @Body() dto: CreatePropertyInfoCaptureDto) {
		return this.service.updateOne({ _id: id }, { $set: dto });
	}

	/**
	 * Download property info capture as CSV
	 */
	@Get('download-csv')
	@ApiBearerAuth()
	@UseGuards(JwtAuthGuard, RoleGuard(UserRole.ADMIN, UserRole.SALE))
	async downloadCsv(@Res() res: Response) {
		// Set response headers for CSV download
		res.setHeader('Content-Type', 'text/csv');
		res.setHeader('Content-Disposition', 'attachment; filename=property-info-capture.csv');

		// Get CSV stream and pipe it to the response
		const csvStream = await this.service.downloadCsv();
		csvStream.pipe(res);
	}

	@Get(':id')
	async get(@Param('id', new ValidObjectIdPipe()) id: string) {
		return this.service.findOne({ _id: id });
	}

	@Get()
	@ApiBearerAuth()
	@ApiFilterQuery('filter', FilterDto)
	@UseGuards(JwtAuthGuard, RoleGuard(UserRole.ADMIN, UserRole.SALE))
	async getAll(@Query('filter') filter: FilterDto) {
		const total = await this.service.count({});
		const results = await this.service.find(
			{},
			{ limit: filter?.limit || 10, skip: filter?.skip || 0, sort: { createdAt: -1 } },
		);
		return {
			total,
			results,
		};
	}
}
