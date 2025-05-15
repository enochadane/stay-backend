import { Injectable } from '@nestjs/common';
import { User, UserDocument, UserStatus, UserTier } from '@/user/user.schema';
import { compare, hash, genSalt } from 'bcrypt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { UserService as NestAuthUserService, Phone } from '@/nest-auth';
import { BaseService } from '@/core';
import { EmittedFields, MongoId } from '@/core/types';
import { V3AccountService } from '@/v3/v3-account.service';
import { TIdentifier } from '@/auth/otp/otp.schema';
import { AppLogger } from '@/app.logger';
import { KlaviyoService } from '@/klaviyo/klaviyo.service';
// import { wait } from '@/core/utils';

const SALT_ROUNDS = 10;
const MAX_FAILED_LOGIN_ATTEMPTS = 10;

/**
 * Core service responsible for user management operations.
 * Handles user creation, authentication, account verification, password management,
 * and synchronization with V3 systems. Implements NestAuthUserService for
 * integration with the auth module and extends BaseService for common CRUD operations.
 * Manages security aspects like password hashing and account locking mechanisms.
 */
@Injectable()
export class UserService extends BaseService<User> implements NestAuthUserService {
	private readonly logger = new AppLogger(UserService.name);
	constructor(
		@InjectModel(User.name)
		private readonly model: Model<UserDocument>,
		private readonly v3AccountService: V3AccountService,
		private readonly klaviyoService: KlaviyoService,
	) {
		super(model, User);
		// wait(3000).then(() => this.syncTierForAll());
	}

	async create(userData: Omit<User, EmittedFields>, passwordAlreadyHashed = false): Promise<User> {
		const hashedPassword = passwordAlreadyHashed ? userData.password : await this.hashPassword(userData.password);

		const user = await super.create({
			...userData,
			email: userData.email.toLowerCase(),
			password: hashedPassword,
			fullName: `${userData.firstName} ${userData.lastName}`,
			status: (userData as any).status || UserStatus.Active,
			tier: (userData as any).tier || UserTier.PhoneEmailNotVerified,
			source: (userData as any).oldAccountId ? 'v3' : 'v4',
		});
		if (!(userData as any).oldAccountId) {
			const oldAccount = await this.v3AccountService.findOrCreateV3User(user);
			await this.updateOne({ _id: user._id }, { $set: { oldAccountId: oldAccount.account_id } });
			user.oldAccountId = oldAccount.account_id;
		}

		await this.klaviyoService.addToKlaviyo(user);
		return user;
	}

	async hashPassword(plainPassword: string): Promise<string> {
		const salt = await genSalt(SALT_ROUNDS);
		return hash(plainPassword, salt);
	}

	async verifyPassword(id: MongoId, plainPassword: string, hashedPassword?: string): Promise<boolean> {
		if (!hashedPassword) {
			const user = await this.findById(id);
			hashedPassword = user.password;
		}

		return compare(plainPassword, hashedPassword);
	}

	async findByPhone(phone: Phone, verificationRequired?: boolean): Promise<User> {
		const user = await this.model.findOne({ 'phone.number': phone.number, 'phone.countryCode': phone.countryCode });
		if (verificationRequired && !user?.phoneVerified) return null;
		return user;
	}

	async findByEmail(email: string): Promise<User> {
		const user = await this.model.findOne({ email: email.toLowerCase() });
		return user;
	}

	async findByEmailOrUsername(emailOrUsername: string): Promise<User> {
		return this.findByEmail(emailOrUsername);
	}

	async findByIdentifier(identifier: TIdentifier): Promise<User> {
		return identifier.type === 'email' ? this.findByEmail(identifier.value) : this.findByPhone(identifier.value);
	}

	async isRegistered(email: string): Promise<boolean> {
		if (!email) return false;
		const user = await this.findByEmail(email);
		return !!user;
	}

	async updatePassword(id: MongoId, password: string) {
		const hashedPassword = await this.hashPassword(password);
		const acknowledgement = await this.model.updateOne(
			{ _id: id },
			{ $set: { password: hashedPassword, passwordSet: true } },
		);
		return acknowledgement;
	}

	async onLoginFailed(id?: MongoId, identifier?: TIdentifier): Promise<void> {
		if (!id && !identifier) throw new Error('Either id or identifier must be provided');
		const user = id ? await this.findById(id) : await this.findByIdentifier(identifier);
		if (!user) return;
		const failedLoginAttempts = user.failedLoginAttempts + 1;
		if (failedLoginAttempts === MAX_FAILED_LOGIN_ATTEMPTS) {
			// await this.emailService.sendAccountLockedEmail(user.email);
		}
		if (failedLoginAttempts >= MAX_FAILED_LOGIN_ATTEMPTS) {
			await this.model.updateOne({ _id: user._id }, { $set: { status: UserStatus.Locked } });
		}

		await this.model.updateOne({ _id: user._id }, { $inc: { failedLoginAttempts: 1 } });
	}

	async resetFailedLoginAttempts(id: MongoId) {
		const user = await this.findById(id);
		await this.updateOne(
			{ _id: user._id },
			{
				$set: {
					failedLoginAttempts: 0,
					status: user.status === UserStatus.Locked ? UserStatus.Active : user.status,
				},
			},
		);
	}

	async syncTier(id?: MongoId, user?: User) {
		if (!id && !user) {
			this.logger.error(`syncTier: id or user is required`);
			return false;
		}

		if (!user) {
			user = await this.findById(id, {
				fields: ['_id', 'kycVerified', 'emailVerified', 'phoneVerified', 'tier', 'oldAccountId'],
			});
		}

		if (!user) {
			this.logger.error({ id }, `syncTier: user not found`);
			return false;
		}
		if (user.kycVerified && user.tier < UserTier.KYCVerified) {
			this.logger.debug(`Updating user[${user._id}] tier to KYCVerified`);
			await this.updateOne({ _id: user._id }, { $set: { tier: UserTier.KYCVerified } });
			await this.v3AccountService.findOrCreateAccountTier(user, UserTier.KYCVerified);
			return true;
		} else if (user.emailVerified && user.phoneVerified && user.tier < UserTier.PhoneEmailVerified) {
			this.logger.debug(`Updating user[${user._id}] tier to PhoneEmailVerified`);
			await this.updateOne({ _id: user._id }, { $set: { tier: UserTier.PhoneEmailVerified } });
			await this.v3AccountService.findOrCreateAccountTier(user, UserTier.PhoneEmailVerified);
			return true;
		}
		return false;
	}

	async syncTierForAll() {
		const total = await this.count({});
		const limit = 50;
		let done = 0;
		let modified = 0;

		this.logger.debug(`Found ${total} users`);
		do {
			const users = await this.find(
				{},
				{
					limit,
					skip: done,
					fields: ['_id', 'kycVerified', 'emailVerified', 'phoneVerified', 'tier', 'oldAccountId'],
				},
			);
			await Promise.allSettled(
				users.map(async (user) => {
					try {
						const isModified = await this.syncTier(null, user);
						modified += isModified ? 1 : 0;
					} catch (error) {
						this.logger.error(error);
					}
				}),
			);
			done += users.length;
			this.logger.debug(`Done: ${done}, Modified: ${modified}, Total: ${total}`);
		} while (done < total);
		this.logger.debug('Completed');
	}
}
