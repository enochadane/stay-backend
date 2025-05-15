import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AppLogger } from '@/app.logger';
import { InquiryService } from './inquiry.service';
import { CreateInquiryDto, FilterAdminInquiryDto } from './dto/inquiry.dto';
import { RoleGuard } from '@/auth/guards/role.guard';
import { UserRole } from '@/user/user.schema';
import { ApiFilterQuery } from '@/core/pipes/parse-json.pipe';
import { JwtAuthGuard } from '@/nest-auth';

/**
 * Controller for managing inquiry-related operations within the application.
 * This class handles incoming requests related to inquiry creation, retrieval,
 * updates, and deletions, delegating the business logic to the appropriate services.
 * It serves as the entry point for inquiry management functionalities, ensuring
 * that all operations are performed in a secure and efficient manner.
 */
@Controller('inquiries')
@ApiTags('Inquiry')
@ApiBearerAuth()
export class InquiryController {
	private readonly logger = new AppLogger(InquiryController.name);
	constructor(private readonly service: InquiryService) {}

	/**
	 * Creates a new inquiry.
	 * @param dto - The data transfer object containing inquiry details.
	 * @returns A promise that resolves to the created inquiry.
	 */
	@Post()
	async create(@Body() dto: CreateInquiryDto) {
		return this.service.createInquiry(dto);
	}

	/**
	 * Finds a summary of inquiries.
	 * @returns A promise that resolves to the inquiry summary.
	 */
	@Get('summary')
	@UseGuards(JwtAuthGuard, RoleGuard(UserRole.ADMIN, UserRole.SALE))
	async findSummary() {
		return this.service.findSummary();
	}

	/**
	 * Finds inquiries based on filter criteria.
	 * @param filter - The filter criteria for inquiries.
	 * @returns A promise that resolves to the filtered inquiries.
	 */
	@Get()
	@UseGuards(JwtAuthGuard, RoleGuard(UserRole.ADMIN, UserRole.SALE))
	@ApiFilterQuery('filter', FilterAdminInquiryDto)
	async find(@Query('filter') filter: FilterAdminInquiryDto) {
		return this.service.findInquiries(filter);
	}
}
