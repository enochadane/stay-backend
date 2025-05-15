import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { V3AccountService } from '@/v3/v3-account.service';
import { User, UserRole, UserStatus } from '@/user/user.schema';
import { QueryRunner } from 'typeorm';
import { UserService } from '@/user/user.service';
import { ConfigService } from '@nestjs/config';
import { _map, _uniq } from '@/core/utils';

const BATCH_SIZE = 100;

const FOREIGN_TABLES: (string | { name: string; filterByStatus: boolean })[] = [
	// { name: 'account_terms_agreements', filterByStatus: false },
	'accounts_tiers',
	'addresses',
	'emergency_contacts',
	'profile_photos',
	'credentials',
];

@Injectable()
export class UserMigrationService {
	readonly logger = new AppLogger(UserMigrationService.name);
	constructor(
		private readonly configService: ConfigService,
		private readonly v3AccountService: V3AccountService,
		private readonly userService: UserService,
	) {
		// wait(3000).then(() => this.migrate(null, false));
	}

	/**
	 * @param oldAccountId string
	 * @param dry boolean
	 * @returns Promise<{total: number, alreadyMigrated: number, migrated: number, error: number, errors: any[], dry: boolean}>
	 */
	async migrate(oldAccountId?: string, dry = true) {
		this.logger.debug('Migrating users...');
		const queryRunner = this.v3AccountService.dataSource.createQueryRunner();

		await queryRunner.connect();
		let offset = 0;
		const report = {
			total: 0,
			alreadyMigrated: 0,
			migrated: 0,
			error: 0,
			errors: [],
			dry,
		};
		let oldAccounts;
		do {
			const query = `SELECT * FROM accounts WHERE ${oldAccountId ? `account_id = '${oldAccountId}'` : ``} LIMIT ${BATCH_SIZE} OFFSET ${offset}`;

			this.logger.debug({ query }, 'query');

			oldAccounts = await queryRunner.query(query);

			this.logger.debug({ oldAccounts: oldAccounts.length }, 'oldAccounts');

			report.total += oldAccounts.length;

			const oldAccountIds = oldAccounts.map((oldAccount) => oldAccount.account_id);
			this.logger.debug('Fetching account details...');
			const details = await this.getAccountDetails(oldAccountIds, queryRunner);
			this.logger.debug('Details fetched');
			const mergedData = this.mergeData(oldAccounts, details);

			const newUserObjects = mergedData.map((oldAccount) => this.generateNewUserObject(oldAccount));

			await this.runMigration(newUserObjects, report, dry);

			offset += oldAccounts.length;
		} while (oldAccounts.length === BATCH_SIZE);

		await queryRunner.release();

		this.logger.log(report, 'UserMigrationService:report');
		return report;
	}

	/**
	 * @param oldAccounts any[]
	 * @param details Record<string, any[]>
	 * @returns any[]
	 */
	mergeData(oldAccounts, details) {
		for (const oldAccount of oldAccounts) {
			for (const table of FOREIGN_TABLES) {
				const tableName = typeof table === 'string' ? table : table.name;
				const data = details[tableName].filter((detail) => detail.account_id === oldAccount.account_id);
				oldAccount[tableName] = data;
			}
		}

		return oldAccounts;
	}

	/**
	 * @param oldAccountIds string[]
	 * @param queryRunner QueryRunner
	 * @returns Promise<Record<string, any[]>>
	 */
	async getAccountDetails(oldAccountIds: string[], queryRunner: QueryRunner) {
		const detail = {};
		await Promise.all(
			FOREIGN_TABLES.map(async (table) => {
				const tableName = typeof table === 'string' ? table : table.name;
				const filterByStatus = typeof table === 'string' ? true : table.filterByStatus;
				const data = await queryRunner.query(
					`SELECT * FROM ${tableName} WHERE account_id IN (${oldAccountIds.map((id) => `'${id}'`).join(', ')})${filterByStatus ? " AND status = 'active'" : ''}`,
				);
				detail[tableName] = data;
				this.logger.debug({ [tableName]: data.length }, 'Details fetched');
			}),
		);
		return detail;
	}

	/**
	 * @param newUserObjects User[]
	 * @param report {alreadyMigrated: number, migrated: number, errors: any[], error: number}
	 * @param dry boolean
	 * @returns Promise<void>
	 */
	private async runMigration(
		newUserObjects: User[],
		report: { alreadyMigrated: number; migrated: number; errors: any[]; error: number },
		dry = true,
	) {
		this.logger.debug({ newUserObjects: newUserObjects.length, dry }, 'Starting migration...');
		const oldAccountIds = newUserObjects.map((user) => user.oldAccountId);
		const existingUsers = await this.userService.find({ oldAccountId: oldAccountIds });
		for (const newUserObject of newUserObjects) {
			const prevMigratedUser = existingUsers.find(
				(existingUser) => existingUser.oldAccountId === newUserObject.oldAccountId,
			);
			if (prevMigratedUser) {
				report.alreadyMigrated++;
				continue;
			}
			if (!dry) {
				try {
					await this.userService.create(newUserObject, true);
					report.migrated++;
				} catch (error) {
					this.logger.warn(error);
					report.errors.push(error);
					report.error++;
				}
			}
		}

		this.logger.debug({ report, dry }, 'Migration finished');
	}

	/**
	 * @param oldAccount any
	 * @returns User
	 */
	generateNewUserObject(oldAccount: any) {
		const photos = [];
		const photoIds = _uniq(_map(oldAccount.profile_photos, 'photo_id'));

		for (const photoId of photoIds) {
			for (const size of ['original', '2xl', 'xl', 'lg', 'md', 'sm', 'thumbnail']) {
				const photo = oldAccount.profile_photos.find((p) => p.photo_id === photoId && p.size === size);
				if (!photo) continue;

				photos.push({
					oldPhotoId: photo.photo_id,
					oldRecId: photo.rec_id,
					size: photo.size,
					url: `${this.configService.get('ASSETS_URL')}/${photo.s3_key}`,
				});
				break;
			}
		}

		const statusMap = {
			active: UserStatus.Active,
			inactive: UserStatus.InActive,
			suspended: UserStatus.Suspended,
		};

		const password = oldAccount.credentials.find((cred) => cred.identifier_type === 'email')?.secret;

		const newUserObject = new User({
			oldAccountId: oldAccount.account_id,
			email: oldAccount.email_address,
			password: password,
			firstName: oldAccount.first_name,
			lastName: oldAccount.last_name,
			phone: {
				number: oldAccount.phone_number,
				countryCode: oldAccount.phone_country_prefix,
				countryCodeText: oldAccount.phone_country_code,
			},
			tier:
				oldAccount.accounts_tiers[0]?.tier_id ||
				Number(Boolean(oldAccount.email_verification_time)) +
					Number(Boolean(oldAccount.phone_verification_time)),
			emailVerifiedAt: oldAccount.email_verification_time,
			phoneVerifiedAt: oldAccount.phone_verification_time,
			dateOfBirth: oldAccount.date_of_birth,
			status: statusMap[oldAccount.status],
			lastLoginAt: oldAccount.last_login,
			role: oldAccount.is_professional_host ? UserRole.HOST : UserRole.USER,
			createdAt: oldAccount.created_at,
			updatedAt: oldAccount.updated_at,
			taxId: oldAccount.tax_id,
			marketingEmailOptIn: oldAccount.marketing_email_opt_in,
			emailVerified: Boolean(oldAccount.email_verification_time),
			phoneVerified: Boolean(oldAccount.phone_verification_time),
			fullName: `${oldAccount.first_name} ${oldAccount.last_name}`,
			kycVerified: oldAccount.accounts_tiers[0]?.tier_id === 2,
			kycVerifiedAt:
				oldAccount.accounts_tiers[0]?.tier_id === 2 ? oldAccount.accounts_tiers[0]?.created_at : null,
			twoFaEnabled: oldAccount.mfa_enabled,
			address: {
				city: oldAccount.addresses[0]?.city,
				country: oldAccount.addresses[0]?.country_code,
				zip: oldAccount.addresses[0]?.postal_code,
				street: oldAccount.addresses[0]?.street,
				street2: oldAccount.addresses[0]?.street2,
				street3: oldAccount.addresses[0]?.street3,
				region: oldAccount.addresses[0]?.region,
			},
			emergencyContact: {
				name: oldAccount.emergency_contacts[0]?.name,
				phone: {
					number: oldAccount.emergency_contacts[0]?.phone_number,
					countryCode: oldAccount.emergency_contacts[0]?.phone_country_prefix,
					countryCodeText: oldAccount.emergency_contacts[0]?.phone_country_code,
				},
				relationship: oldAccount.emergency_contacts[0]?.relationship,
			},
			photos,
		});

		return newUserObject;
	}
}
