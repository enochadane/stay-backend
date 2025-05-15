import { Profile } from 'passport';
import { User } from '@/nest-auth/user';

export interface NestAuthProfileToUserService {
	profileToUser(profile: Profile): Promise<User>;
}
