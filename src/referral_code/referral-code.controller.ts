import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CreateReferralCodeDto } from './dto/create-referral-code.dto';
import { ReferralCodeService } from './referral-code.service';
import { generateRandomString } from '@/core/utils';
import { RoleGuard } from '@/auth/guards/role.guard';
import { UserRole } from '@/user/user.schema';
import { JwtAuthGuard } from '@/nest-auth';

/**
 * Controller for managing referral code-related operations within the application.
 * This class handles incoming requests related to referral code creation, retrieval,
 * updates, and deletions, delegating the business logic to the appropriate services.
 * It serves as the entry point for referral code management functionalities, ensuring
 * that all operations are performed efficiently and securely.
 */
@Controller('referral-codes')
@ApiTags('ReferralCode')
@ApiBearerAuth()
export class ReferralCodeController {
	constructor(private readonly service: ReferralCodeService) {}

	@Post()
	@UseGuards(JwtAuthGuard, RoleGuard(UserRole.ADMIN, UserRole.SALE))
	async create(@Body() dto: CreateReferralCodeDto) {
		return this.service.create({ ...dto, referralId: generateRandomString(6) });
	}

	@Get()
	@UseGuards(JwtAuthGuard, RoleGuard(UserRole.ADMIN, UserRole.SALE))
	async find() {
		return this.service.find({ deleted: false });
	}
}
