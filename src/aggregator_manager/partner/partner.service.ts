import { AppLogger } from '@/app.logger';
import { BaseService } from '@/core';
import { Inject, forwardRef, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as crypto from 'crypto';
import { Partner, PartnerDocument } from './partner.schema';
import { ConfigService } from '@nestjs/config';
import { UserService } from '@/user/user.service';
import { CreatePartnerDto, UpdatePartnerDto } from './dto/create-partner.dto';
import { BusinessError } from '@/common/business-error';
import { generateRandomString } from '@/core/utils';
import { AggregatorManagerService } from '../aggregator-manager.service';
import _ from 'lodash';

/**
 * Service class for managing partner integrations.
 * Extends BaseService to provide comprehensive functionality
 * for managing partner relationships and configurations.
 * Handles partner onboarding, authentication, settings
 * management, and integration synchronization while
 * maintaining security and data consistency.
 */
@Injectable()
export class PartnerService extends BaseService<Partner> {
	readonly logger = new AppLogger(PartnerService.name);
	private readonly algorithm = 'aes-256-cbc';
	private readonly key: Buffer;
	private readonly iv: Buffer;

	constructor(
		@InjectModel(Partner.name)
		model: Model<PartnerDocument>,
		private readonly configService: ConfigService,
		private readonly userService: UserService,
		@Inject(forwardRef(() => AggregatorManagerService))
		private readonly aggregatorManagerService: AggregatorManagerService,
	) {
		super(model, Partner);
		const secret = this.configService.get<string>('JWT_SECRET');
		this.key = Buffer.from(secret.padEnd(32, '0').slice(0, 32), 'utf8'); // Ensure key is 32 bytes
		this.iv = crypto.randomBytes(16); // Initialization vector
	}

	/**
	 * Encrypts a message using AES-256-CBC.
	 * @param message - The message to encrypt.
	 * @returns The encrypted message as a string.
	 */
	encode(message: string): string {
		if (!message) return null;
		const cipher = crypto.createCipheriv(this.algorithm, this.key, this.iv);
		let encrypted = cipher.update(message, 'utf8', 'hex');
		encrypted += cipher.final('hex');
		return `${this.iv.toString('hex')}:${encrypted}`; // Include IV for decryption
	}

	/**
	 * Decrypts an encrypted message using AES-256-CBC.
	 * @param encryptedMessage - The encrypted message to decrypt.
	 * @returns The decrypted message as a JSON object or string.
	 */
	decode(encryptedMessage: string): Record<string, any> | string {
		const [iv, encrypted] = encryptedMessage.split(':');
		const decipher = crypto.createDecipheriv(this.algorithm, this.key, Buffer.from(iv, 'hex'));
		let decrypted = decipher.update(encrypted, 'hex', 'utf8');
		decrypted += decipher.final('utf8');
		try {
			const json = JSON.parse(decrypted);
			return json;
		} catch {
			return decrypted;
		}
	}

	/**
	 * Creates a new partner with the provided details.
	 * @param dto - The data transfer object containing partner details.
	 * @returns A promise that resolves to the created partner document.
	 */
	async createPartner(dto: CreatePartnerDto) {
		const existingPartner = await this.findOne({ accountId: dto.accountId, aggregator: dto.aggregator });
		if (existingPartner) {
			throw new BusinessError('CONFLICT', 'Partner already exists with accountId: ' + dto.accountId);
		}

		let host = await this.userService.findByEmail(dto.hostEmail);
		if (host && dto.hostPhone?.number && host.phone?.number !== dto.hostPhone?.number) {
			const hostPhone = dto.hostPhone?.number;
			const currentHostPhone = host?.phone?.number;
			if (host && currentHostPhone && hostPhone && currentHostPhone !== hostPhone) {
				throw new BusinessError(
					'CONFLICT',
					'Host phone number mismatch. Current phone number: ' + host.phone?.number,
				);
			}
		}

		if (!host && dto.hostPhone?.number) {
			host = await this.userService.findByPhone(dto.hostPhone);
			if (host) {
				throw new BusinessError('CONFLICT', 'Host email number mismatch. Current email: ' + host.email);
			}
		}

		if (!host) {
			if (!dto.hostFirstName || !dto.hostLastName) {
				throw new BusinessError('BAD_REQUEST', 'Host first name and last name is required');
			}
			host = await this.userService.create({
				email: dto.hostEmail,
				phone: dto.hostPhone,
				firstName: dto.hostFirstName,
				lastName: dto.hostLastName,
				password: generateRandomString(16),
				emailVerified: true,
				emailVerifiedAt: new Date(),
				phoneVerified: dto.hostPhone?.number ? true : false,
				phoneVerifiedAt: dto.hostPhone?.number ? new Date() : null,
				inquiryEmails: [],
			});
		}

		const secretKeys = await this.aggregatorManagerService.getSecretKeys();

		const validSecretKeys = secretKeys.find((key) => key.aggregator === dto.aggregator)?.secretKeys;

		if (!validSecretKeys) {
			throw new BusinessError('BAD_REQUEST', 'Invalid secrets');
		}
		for (const secretKey of validSecretKeys) {
			if (!dto.secrets[secretKey]) {
				throw new BusinessError('BAD_REQUEST', `Secret key ${secretKey} is required`);
			}
		}

		for (const secretKey of Object.keys(dto.secrets)) {
			if (!validSecretKeys.includes(secretKey)) {
				throw new BusinessError('BAD_REQUEST', `Invalid secret key ${secretKey}`);
			}
		}

		const response = await super.create({
			aggregator: dto.aggregator,
			accountId: dto.accountId,
			secrets: this.encode(JSON.stringify(dto.secrets)),
			name: dto.name,
			host: host._id,
			includeListingIds: dto.includeListingIds,
			excludeListingIds: dto.excludeListingIds,
		});

		await this.aggregatorManagerService.init();
		return response;
	}

	/**
	 * Updates an existing partner with the provided details.
	 * @param id - The ID of the partner to update.
	 * @param dto - The data transfer object containing updated partner details.
	 * @returns A promise that resolves to the updated partner document.
	 */
	async updatePartner(id: string, dto: UpdatePartnerDto) {
		const partner = await this.findOne({ _id: id });
		if (!partner) {
			throw new BusinessError('NOT_FOUND', 'Partner not found');
		}
		const updates: any = _.pick(dto, ['name', 'accountId', 'enabled', 'includeListingIds', 'excludeListingIds']);

		if (dto.secrets) {
			const secretKeys = await this.aggregatorManagerService.getSecretKeys();

			const validSecretKeys = secretKeys.find((key) => key.aggregator === partner.aggregator)?.secretKeys;

			if (!validSecretKeys) {
				throw new BusinessError('BAD_REQUEST', 'Invalid secrets');
			}

			for (const secretKey of Object.keys(dto.secrets)) {
				if (!validSecretKeys.includes(secretKey)) {
					throw new BusinessError('BAD_REQUEST', `Invalid secret key ${secretKey}`);
				}
			}
			updates.secrets = this.encode(JSON.stringify(dto.secrets));
		}

		const response = await super.updateOne({ _id: id }, { $set: updates });
		if (dto.secrets && updates.secrets) {
			await this.aggregatorManagerService.refreshPartnerInMemory(id, updates.secrets);
		}
		return response;
	}

	/**
	 * Updates the inquiry emails for a partner.
	 * @param partner - The partner whose inquiry emails are to be updated.
	 * @param inquiryEmails - The new list of inquiry emails.
	 * @returns A promise that resolves when the update is complete.
	 */
	async updateInquiryEmails(partner: Partner, inquiryEmails: string[]) {
		await this.userService.updateOne({ _id: partner.host }, { $set: { inquiryEmails } });
	}
}
