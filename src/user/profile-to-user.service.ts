import { User, UserStatus } from '@/user/user.schema';
import { UserService } from '@/user/user.service';
import { Inject } from '@nestjs/common';
import { NestAuthProfileToUserService } from '@/nest-auth';
import { Profile } from 'passport';
import { v4 } from 'uuid';

/**
 * Service responsible for mapping third-party authentication profiles to User entities.
 * Implements NestAuthProfileToUserService for integration with the authentication system.
 * Converts external profile information (like OAuth profiles) into local user accounts,
 * handling duplicates by updating existing users rather than creating new ones.
 */
export class ProfileToUserService implements NestAuthProfileToUserService {
	constructor(
		@Inject(UserService)
		private readonly userService: UserService,
	) {}
	async profileToUser(profile: Profile): Promise<User> {
		const user = new User();

		user.email = profile.emails[0].value;
		user.password = v4();
		user.firstName = profile.name?.givenName || profile.displayName || profile.username;
		user.lastName = profile.name?.familyName;
		user.fullName = `${user.firstName} ${user.lastName}`;
		user.emailVerified = true;
		user.emailVerifiedAt = new Date();
		user.status = UserStatus.Active;

		const existingUser = await this.userService.findOne({ email: user.email });
		if (existingUser) {
			await this.userService.updateOne({ _id: existingUser._id }, { status: UserStatus.Active });
		}

		return user;
	}
}
