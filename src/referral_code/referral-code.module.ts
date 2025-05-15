import { Module } from '@nestjs/common';
import { ReferralCodeService } from './referral-code.service';
import { ReferralCodeController } from './referral-code.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { ReferralCode, ReferralCodeSchema } from './referral-code.schema';

/**
 * Module that manages referral code functionality.
 * Provides services and controllers for handling referral codes,
 * enabling user referral tracking and reward management.
 * Integrates with MongoDB for storing referral code data.
 */
@Module({
	imports: [MongooseModule.forFeature([{ name: ReferralCode.name, schema: ReferralCodeSchema }])],
	controllers: [ReferralCodeController],
	providers: [ReferralCodeService],
	exports: [ReferralCodeService],
})
export class ReferralCodeModule {}
