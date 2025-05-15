import { Controller, Get, Post, Query, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PaymentService } from '../service/payment.service';
import { AppLogger } from '@/app.logger';
import { CurrentToken, JwtAuthGuard } from '@/nest-auth';
import { JwtPayload } from '@/auth/auth.types';
import { UserRole } from '@/user/user.schema';
import { RoleGuard } from '@/auth/guards/role.guard';
import { ApiFilterQuery } from '@/core/pipes/parse-json.pipe';
import { FilterInvoiceDto } from '../dto/list-invoices.dto';
import { Response } from 'express';

@Controller('payments')
@ApiTags('Payment')
@ApiBearerAuth()
export class PaymentController {
	private readonly logger = new AppLogger(PaymentController.name);
	constructor(private readonly service: PaymentService) {}

	@Post('setup-intent')
	@UseGuards(JwtAuthGuard)
	async createSetupIntent(@CurrentToken() token: JwtPayload) {
		return this.service.createSetupIntent(token.sub);
	}

	@Get('invoices')
	@UseGuards(JwtAuthGuard, RoleGuard(UserRole.ADMIN, UserRole.SALE))
	@ApiFilterQuery('filter', FilterInvoiceDto)
	async listInvoices(@Query('filter') filter: FilterInvoiceDto) {
		return this.service.listInvoices(filter);
	}

	/**
	 * Download invoices as CSV based on filter criteria
	 */
	@Get('invoices-csv')
	@ApiFilterQuery('filter', FilterInvoiceDto)
	async downloadInvoicesCsv(@Query('filter') filter: FilterInvoiceDto, @Res() res: Response) {
		this.logger.log(`Downloading invoices CSV with filter: ${JSON.stringify(filter)}`);

		// Set response headers for CSV download
		res.setHeader('Content-Type', 'text/csv');
		res.setHeader('Content-Disposition', 'attachment; filename=invoices.csv');

		// Get CSV stream and pipe it to the response
		const csvStream = await this.service.downloadInvoicesCsv(filter);
		csvStream.pipe(res);
	}
}
