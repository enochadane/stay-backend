import { forwardRef, Module } from '@nestjs/common';
import { PartnerService } from './partner.service';
import { MongooseModule } from '@nestjs/mongoose';
import { Partner, PartnerSchema } from './partner.schema';
import { PartnerController } from './partner.controller';
import { UserModule } from '@/user/user.module';
import { AggregatorManagerModule } from '../aggregator-manager.module';

/**
 * Module for managing partner functionalities within the application.
 * This module encapsulates all components, services, and controllers related
 * to partner management, providing a cohesive structure for handling partner data.
 * It promotes modularity and separation of concerns, ensuring that partner-related
 * operations are efficiently managed and easily maintainable.
 */
@Module({
	imports: [
		MongooseModule.forFeature([{ name: Partner.name, schema: PartnerSchema }]),
		UserModule,
		forwardRef(() => AggregatorManagerModule),
	],
	providers: [PartnerService],
	exports: [PartnerService],
	controllers: [PartnerController],
})
export class PartnerModule {}
