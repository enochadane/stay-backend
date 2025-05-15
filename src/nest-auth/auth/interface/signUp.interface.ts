import { User } from '@/nest-auth/user/user.schema';

export interface SignUpInterface {
	user: User;
	emailDetails: {
		emailVerificationSent: boolean;
		emailErrorStack: {
			message: string;
			code: number;
			response: {
				headers: any;
				body: any;
			};
		};
	};
}
