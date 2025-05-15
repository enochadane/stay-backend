import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UserIdentityRepository } from './user-identity.repository';
import { UserIdentity, UserIdentitySchema } from './user-identity.schema';
import { UserIdentityService } from './user-identity.service';

@Module({
	imports: [MongooseModule.forFeature([{ name: UserIdentity.name, schema: UserIdentitySchema }])],
	providers: [UserIdentityRepository, UserIdentityService],
	exports: [UserIdentityRepository, UserIdentityService],
})
export class UserIdentityModule {}
