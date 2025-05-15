import { Phone } from '../../user/user.schema';

export class SignUpDto {
	email?: string;

	username?: string;

	phone?: Phone;

	password: string;

	fullName?: string;

	redirect?: string;
}
