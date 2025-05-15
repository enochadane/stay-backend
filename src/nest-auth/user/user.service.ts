import { User, UserDocument, Phone } from './user.schema';
import { MongoId } from '../common/types';
import { FilterQuery, UpdateQuery, UpdateWriteOpResult } from 'mongoose';

export interface UserService {
	hashPassword(plainPassword: string): Promise<string>;
	verifyPassword(id: MongoId, plainPassword: string, hashedPassword?: string): Promise<boolean>;
	create(userData: Omit<User, 'id' | '_id' | 'createdAt' | 'updatedAt'>): Promise<User>;
	updateOne(
		filterQuery: FilterQuery<UserDocument>,
		updateQuery: UpdateQuery<UserDocument>,
	): Promise<UpdateWriteOpResult>;
	updateMany(
		filterQuery: FilterQuery<UserDocument>,
		updateQuery: UpdateQuery<UserDocument>,
	): Promise<UpdateWriteOpResult>;
	findByPhone(Phone: Phone, verificationRequired?: boolean): Promise<User>;
	findByEmail(email: string): Promise<User>;
	findByEmailOrUsername(emailOrUsername: string): Promise<User>;
	findById(id: MongoId): Promise<User>;
	isRegistered(email: string): Promise<boolean>;
	updatePassword(id: MongoId, password: string): Promise<UpdateWriteOpResult>;
}
