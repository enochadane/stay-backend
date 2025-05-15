import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { InjectDataSource } from '@nestjs/typeorm';
import { User, UserTier } from '@/user/user.schema';
import { uuid } from '@/core/utils';

/**
 * Service class for managing V3 account operations.
 * Provides functionality for interacting with legacy V3
 * account data, including user profiles, tiers, addresses,
 * and profile pictures. Handles data synchronization and
 * migration between V3 and current systems while maintaining
 * backward compatibility with legacy account structures.
 */
@Injectable()
export class V3AccountService {
	readonly logger = new AppLogger(V3AccountService.name);
	constructor(
		@InjectDataSource('Account')
		public dataSource: DataSource,
	) {}

	async findAccountByAccountId(accountId: string) {
		if (!accountId) return null;
		const [account] = await this.dataSource.query(`SELECT * FROM accounts WHERE account_id = '${accountId}'`);
		return account;
	}

	async findAccountByAccountIds(accountIds: string[]) {
		if (!accountIds.length) return [];
		const accounts = await this.dataSource.query(
			`SELECT * FROM accounts WHERE account_id IN ('${accountIds.join("','")}')`,
		);
		return accounts;
	}

	async findAccountByEmail(email: string) {
		if (!email) return null;
		const [account] = await this.dataSource.query(`SELECT * FROM accounts WHERE email_address = '${email}'`);
		return account;
	}

	async findAddressByAccountId(accountId: string) {
		if (!accountId) return null;
		const [address] = await this.dataSource.query(
			`SELECT * FROM addresses WHERE account_id = '${accountId}' AND status = 'active' LIMIT 1`,
		);
		return address;
	}

	async findProfilePicByAccountId(accountId: string) {
		if (!accountId) return null;
		const [profilePic] = await this.dataSource.query(
			`SELECT * FROM profile_photos WHERE account_id = '${accountId}' AND status = 'active' AND size = 'original' LIMIT 1`,
		);
		return profilePic;
	}

	async findTierByAccountId(accountId: string): Promise<number> {
		if (!accountId) return null;
		const [maxTier] = await this.dataSource.query(
			`SELECT * FROM accounts_tiers WHERE account_id = '${accountId}' AND status = 'active' ORDER BY tier_id DESC LIMIT 1`,
		);
		return maxTier?.tier_id ? parseInt(maxTier.tier_id) : null;
	}

	async findOrCreateAccountTier(user: User, tier: UserTier) {
		if (!user?.oldAccountId) return null;
		const oldTier = await this.findTierByAccountId(user.oldAccountId);
		if (oldTier == tier) return oldTier;
		if (oldTier || oldTier === 0) {
			await this.dataSource.query(
				`UPDATE accounts_tiers SET status = 'inactive' WHERE account_id = '${user.oldAccountId}' AND status = 'active'`,
			);
		}
		await this.dataSource.query(
			`INSERT INTO accounts_tiers (account_id, tier_id, status) VALUES ('${user.oldAccountId}', ${tier}, 'active')`,
		);

		return this.findTierByAccountId(user.oldAccountId);
	}

	async findOrCreateV3User(user: User) {
		const email = user.email;

		const alreadyExistingV3User = await this.findAccountByEmail(email);

		if (alreadyExistingV3User) return alreadyExistingV3User;

		const account_id = uuid();
		try {
			await this.dataSource
				.createQueryBuilder()
				.insert()
				.into('accounts')
				.values([
					{
						account_id,
						email_address: user.email,
						phone_number: user.phone?.number,
						phone_country_code: user.phone?.countryCodeText || 'US',
						phone_country_prefix: user.phone?.countryCode || '+1',
						first_name: user.firstName,
						last_name: user.lastName,
						marketing_email_opt_in: user.marketingEmailOptIn,
						status: 'active',
						tax_id: user.taxId,
					},
				])
				.execute();
			return this.findAccountByAccountId(account_id);
		} catch (error) {
			this.logger.error(error);
			throw error;
		}
	}
}
