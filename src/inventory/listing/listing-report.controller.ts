import { Controller, Get, Query, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { ListingReportService } from './services/listing-report.service';
import { ApiFilterQuery } from '@/core/pipes/parse-json.pipe';
import { FilterAdminListingDto, FilterGeoReportDto } from '../dto/find-listings.dto';
import { JwtAuthGuard } from '@/nest-auth';
import { RoleGuard } from '@/auth/guards/role.guard';
import { UserRole } from '@/user/user.schema';
import { AppLogger } from '@/app.logger';
import { GeoReportService } from './services/geo-report.service';
import { ListingSearchService } from './services/listing-search.service';

@Controller('listings-reports')
@ApiTags('Listing Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RoleGuard(UserRole.ADMIN, UserRole.SALE))
export class ListingReportController {
	private readonly logger = new AppLogger(ListingReportController.name);

	constructor(
		private readonly listingReportService: ListingReportService,
		private readonly geoReportService: GeoReportService,
		private readonly listingSearchService: ListingSearchService,
	) {}

	/**
	 * Downloads listings as a CSV file based on filter criteria.
	 * @param filter - The filter criteria for listings.
	 * @param res - The response object for streaming the CSV.
	 * @returns A promise that resolves when the CSV is streamed.
	 */
	@Get('download-csv')
	@ApiFilterQuery('filter', FilterAdminListingDto)
	async downloadCsv(@Query('filter') filter: FilterAdminListingDto, @Res() res: Response) {
		this.logger.log(`Downloading listings CSV with filter: ${JSON.stringify(filter)}`);

		// Set response headers for CSV download
		res.setHeader('Content-Type', 'text/csv');
		res.setHeader('Content-Disposition', 'attachment; filename=listings.csv');

		// Get CSV stream and pipe it to the response
		const csvStream = await this.listingReportService.downloadListingsCsv(filter);
		csvStream.pipe(res);
	}

	/**
	 * Finds listings based on filter criteria using optimized MongoDB query engine.
	 * @param filter - The filter criteria for listings.
	 * @returns A promise that resolves to the filtered listings.
	 */
	@Get()
	@UseGuards(JwtAuthGuard, RoleGuard(UserRole.ADMIN, UserRole.SALE))
	@ApiFilterQuery('filter', FilterAdminListingDto)
	async find(@Query('filter') filter: FilterAdminListingDto) {
		this.logger.log(`Finding listings with filter: ${JSON.stringify(filter)}`);
		return this.listingSearchService.findListings(filter);
	}

	/**
	 * Generates a geographical report based on filter criteria.
	 * @param filter - The filter criteria for the report.
	 * @returns A promise that resolves to the geographical report.
	 */
	@Get('geo')
	@UseGuards(JwtAuthGuard, RoleGuard(UserRole.ADMIN, UserRole.SALE))
	@ApiFilterQuery('filter', FilterGeoReportDto)
	async geoReport(@Query('filter') filter: FilterGeoReportDto) {
		return this.geoReportService.report(filter);
	}

	/**
	 * Downloads a geographical report as a CSV file based on filter criteria.
	 * @param filter - The filter criteria for the report.
	 * @param res - The response object for streaming the CSV.
	 * @returns A promise that resolves when the CSV is streamed.
	 */
	@Get('download-geo-report-csv')
	@ApiFilterQuery('filter', FilterGeoReportDto)
	async downloadGeoReportCsv(@Query('filter') filter: FilterGeoReportDto, @Res() res: Response) {
		this.logger.log(`Downloading geo report CSV with filter: ${JSON.stringify(filter)}`);

		// Set response headers for CSV download
		res.setHeader('Content-Type', 'text/csv');
		res.setHeader('Content-Disposition', 'attachment; filename=geo-report.csv');

		// Get CSV stream and pipe it to the response
		const csvStream = await this.geoReportService.downloadGeoReportCsv(filter);
		csvStream.pipe(res);
	}
}
