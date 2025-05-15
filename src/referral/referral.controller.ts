import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CreateReferralDto } from './dto/create-referral.dto';
import { ReferralService } from './referral.service';
import mongoose from 'mongoose';
import { CurrentToken, JwtAuthGuard } from '@/nest-auth';
import { BusinessError } from '@/common/business-error';
import { ReferralCodeService } from '../referral_code/referral-code.service';
import { JwtPayload } from '@/auth/auth.types';
import { RoleGuard } from '@/auth/guards/role.guard';
import { UserRole } from '@/user/user.schema';

/**
 * Controller for managing referral-related operations within the application.
 * This class handles incoming requests related to referral creation, retrieval,
 * updates, and deletions, delegating the business logic to the appropriate services.
 * It serves as the entry point for referral management functionalities, ensuring
 * that all operations are performed efficiently and securely.
 */
@Controller('referrals')
@ApiTags('Referral')
@ApiBearerAuth()
export class ReferralController {
	constructor(
		private readonly service: ReferralService,
		private readonly referralCodeService: ReferralCodeService,
	) {}

	@Post()
	@UseGuards(JwtAuthGuard)
	async create(@Body() dto: CreateReferralDto, @CurrentToken() token: JwtPayload) {
		const alreadyExistingReferral = await this.service.findOne({
			user: token.sub,
		});

		if (alreadyExistingReferral) {
			throw new BusinessError('ALREADY_EXISTS');
		}

		const referralCode = await this.referralCodeService.findOne({
			referralId: dto.referralId,
			deleted: false,
		});

		if (!referralCode) {
			throw new BusinessError('NOT_FOUND', `referral not found with referralId: ${dto.referralId}`);
		}

		return this.service.create({
			referralCode: referralCode._id,
			user: new mongoose.Types.ObjectId(token.sub),
		});
	}

	@Get('my')
	@UseGuards(JwtAuthGuard)
	async findMy(@CurrentToken() token: JwtPayload) {
		return this.service.findOne({ user: token.sub }, { populate: ['referralCode'] });
	}

	@Get()
	@UseGuards(JwtAuthGuard, RoleGuard(UserRole.ADMIN, UserRole.SALE))
	async find() {
		return this.service.find({}, { populate: ['referralCode'] });
	}
}
