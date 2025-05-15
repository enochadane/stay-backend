import { PayloadType } from '@/nest-auth';
import { UserRole } from '@/user/user.schema';

export type JwtPayload = {
	role: UserRole;
	sub: string;
	type: PayloadType;
};
