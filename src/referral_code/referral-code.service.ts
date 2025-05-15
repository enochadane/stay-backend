import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseService } from '@/core';
import { AppLogger } from '@/app.logger';
import { ReferralCode, ReferralCodeDocument } from './referral-code.schema';

/**
 * Service that manages referral code operations.
 * Extends BaseService to provide CRUD operations for referral codes,
 * handling code generation, validation, and tracking.
 * Integrates with MongoDB for data persistence.
 */
@Injectable()
export class ReferralCodeService extends BaseService<ReferralCode> {
	private readonly logger = new AppLogger(ReferralCodeService.name);
	constructor(
		@InjectModel(ReferralCode.name)
		private readonly model: Model<ReferralCodeDocument>,
	) {
		super(model, ReferralCode);
	}
}
