import { forwardRef, Module } from '@nestjs/common';
import { UserService } from '@/user/user.service';
import { UsersController } from '@/user/user.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from '@/user/user.schema';
import { EmailModule } from '@/email/email.module';
import { V3Module } from '@/v3/v3.module';
import { ProfileToUserService } from './profile-to-user.service';
import { KlaviyoModule } from '@/klaviyo/klaviyo.module';
import { PartnerModule } from '@/aggregator_manager/partner/partner.module';

/**
 * Module that encapsulates user management functionality.
 * Configures the User schema with Mongoose, provides user-related services,
 * and exposes HTTP endpoints through the UsersController.
 * Integrates with email, V3, Klaviyo, and partner modules for comprehensive
 * user management capabilities.
 */
@Module({
	imports: [
		MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
		EmailModule,
		V3Module,
		KlaviyoModule,
		forwardRef(() => PartnerModule),
	],
	controllers: [UsersController],
	providers: [UserService, ProfileToUserService],
	exports: [UserService, ProfileToUserService],
})
export class UserModule {}
