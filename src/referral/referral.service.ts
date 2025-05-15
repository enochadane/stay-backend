import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseService } from '@/core';
import { AppLogger } from '@/app.logger';
import { Referral, ReferralDocument } from './referral.schema';

/**
 * Service that handles referral management functionality.
 * Extends BaseService to provide CRUD operations for referrals,
 * managing referral tracking, rewards, and related operations.
 * Integrates with MongoDB for data persistence.
 */
@Injectable()
export class ReferralService extends BaseService<Referral> {
	private readonly logger = new AppLogger(ReferralService.name);
	constructor(
		@InjectModel(Referral.name)
		private readonly model: Model<ReferralDocument>,
	) {
		super(model, Referral);
	}
}
