import * as mongoose from 'mongoose';

export type UserDocument = User & Document;

export class Phone {
	number: string;

	countryCode?: string;

	countryCodeText?: string;
}

export interface User {
	_id?: mongoose.Types.ObjectId;

	id: mongoose.Types.ObjectId;

	createdAt: Date;

	updatedAt: Date;

	email?: string;

	username?: string;

	emailVerified?: boolean;

	phone?: Phone;

	phoneVerified?: boolean;

	fullName?: string;

	password?: string;

	toJSON?: () => any;
}
