import { Module } from '@nestjs/common';
import { ReferralService } from './referral.service';
import { ReferralController } from './referral.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { Referral, ReferralSchema } from './referral.schema';
import { ReferralCodeModule } from '../referral_code/referral-code.module';

/**
 * Module for managing referral functionalities within the application.
 * This module encapsulates all components, services, and controllers related to
 * referral management, providing a cohesive structure for handling referral data.
 * It promotes modularity and separation of concerns, ensuring that referral-related
 * operations are efficiently managed and easily maintainable.
 */
@Module({
	imports: [MongooseModule.forFeature([{ name: Referral.name, schema: ReferralSchema }]), ReferralCodeModule],
	controllers: [ReferralController],
	providers: [ReferralService],
	exports: [ReferralService],
})
export class ReferralModule {}
