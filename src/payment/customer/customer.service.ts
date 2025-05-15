import { Injectable } from '@nestjs/common';
import Stripe from 'stripe';
import { AppLogger } from 'src/app.logger';
import { PaymentCustomer, PaymentCustomerDocument } from './customer.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseService } from '@/core';
import { StripeService } from '../stripe/stripe.service';
import { V3AccountService } from '@/v3/v3-account.service';
import { V3ReservationService } from '@/v3/v3-reservation.service';
import { BusinessError } from '@/common/business-error';
import { MongoId } from '@/core/types';
import { GuestService } from '@/guest/guest.service';
import { UserService } from '@/user/user.service';
import { ReferralService } from '@/referral/referral.service';
import { ReferralCode } from '@/referral_code/referral-code.schema';
import dayjs from 'dayjs';

/**
 * Service that handles payment customer operations.
 * Extends BaseService to provide customer management functionality
 * for payment processing. Manages customer data, payment methods,
 * and integrates with payment gateways for customer operations.
 */
@Injectable()
export class CustomerService extends BaseService<PaymentCustomer> {
	private readonly logger = new AppLogger(CustomerService.name);
	constructor(
		@InjectModel(PaymentCustomer.name)
		private readonly model: Model<PaymentCustomerDocument>,
		private readonly stripeService: StripeService,
		private readonly v3AccountService: V3AccountService,
		private readonly v3ReservationService: V3ReservationService,
		private readonly guestService: GuestService,
		private readonly userService: UserService,
		private readonly referralService: ReferralService,
	) {
		super(model, PaymentCustomer);
	}

	async findByV3AccountId(v3AccountId: string) {
		return await this.model.findOne({ v3AccountId });
	}

	async findByGuestId(guestId: MongoId) {
		return await this.model.findOne({ guest: guestId });
	}

	async findByUserId(userId: MongoId) {
		const customer = await this.model.findOne({ user: userId });
		if (customer) return customer;

		const user = await this.userService.findById(userId);
		if (!user) {
			throw new BusinessError('NOT_FOUND', 'user not found', { userId });
		}
		if (!user.oldAccountId) return null;
		const customerByV3AccountId = await this.findByV3AccountId(user.oldAccountId);

		if (customerByV3AccountId) {
			await this.updateOne({ _id: customerByV3AccountId.id }, { $set: { user: user.id } });
			return customerByV3AccountId;
		}

		return null;
	}

	async findOrCreateByV3AccountId(v3AccountId: string) {
		if (!v3AccountId) {
			throw new BusinessError('REQUIRED_FIELD', 'v3AccountId is required');
		}

		const customer = await this.findByV3AccountId(v3AccountId);
		if (customer) {
			return customer;
		}

		const v3Account = await this.v3AccountService.findAccountByAccountId(v3AccountId);
		if (!v3Account) {
			throw new BusinessError('NOT_FOUND', 'v3Account not found', { v3AccountId });
		}

		let stripeCustomer = await this.migrateV3Customer(v3AccountId);

		if (!stripeCustomer) {
			const v3CustomerData = await this.getV3CustomerData(v3AccountId);
			stripeCustomer = await this.stripeService.stripe.customers.create(v3CustomerData);
		}
		const newCustomer = await this.create({ v3AccountId, stripeCustomerId: stripeCustomer.id });

		return newCustomer;
	}

	async findOrCreateByGuestId(guestId: MongoId) {
		if (!guestId) {
			throw new BusinessError('REQUIRED_FIELD', 'guestId is required');
		}

		const customer = await this.findByGuestId(guestId);
		if (customer) {
			return customer;
		}

		const guest = await this.guestService.findById(guestId);
		if (!guest) {
			throw new BusinessError('NOT_FOUND', 'guest not found', { guestId });
		}

		const stripeCustomer = await this.stripeService.stripe.customers.create({
			name: guest.firstName + ' ' + guest.lastName,
			email: guest.email,
			phone: guest.phone,
		});

		const newCustomer = await this.create({ guest: guest.id, stripeCustomerId: stripeCustomer.id });

		return newCustomer;
	}
	async findOrCreateByUserId(userId: MongoId) {
		if (!userId) {
			throw new BusinessError('REQUIRED_FIELD', 'userId is required');
		}

		const customer = await this.findByUserId(userId);
		if (customer) {
			return customer;
		}

		const user = await this.userService.findById(userId);
		if (!user) {
			throw new BusinessError('NOT_FOUND', 'user not found', { userId });
		}
		const referral = await this.referralService.findOne({ user: user._id }, { populate: ['referralCode'] });

		let referralId: string;

		if (referral?.createdAt >= dayjs().subtract(30, 'days').toDate()) {
			referralId = (referral?.referralCode as ReferralCode)?.referralId;
		}
		const stripeCustomer = await this.stripeService.stripe.customers.create({
			name: user.firstName + ' ' + user.lastName,
			email: user.email,
			phone: user.phone?.number,
			metadata: {
				referralId,
			},
		});

		const newCustomer = await this.create({ user: user.id, stripeCustomerId: stripeCustomer.id });

		return newCustomer;
	}

	async getV3CustomerData(v3AccountId: string): Promise<Stripe.CustomerCreateParams> {
		const v3Account = await this.v3AccountService.findAccountByAccountId(v3AccountId);
		if (!v3Account) return null;

		const v3Address = await this.v3AccountService.findAddressByAccountId(v3AccountId);
		const name = v3Account.first_name + (v3Account.last_name ? ' ' + v3Account.last_name : '');

		return {
			name,
			email: v3Account.email_address,
			phone: v3Account.phone_number,
			address: {
				city: v3Address?.city,
				country: v3Address?.city,
				line1: v3Address?.street,
				line2: v3Address?.street2,
				postal_code: v3Address?.postal_code,
				state: v3Address?.region,
			},
			description: 'StayApp Customer Registration',
			metadata: { stayapp_account_id: v3AccountId },
		};
	}

	async migrateV3Customer(v3AccountId: string) {
		const v3Customer = await this.v3ReservationService.findStripeCustomerByAccountId(v3AccountId);
		if (!v3Customer) return null;

		const stripe_customer = await this.stripeService.stripe.customers.retrieve(v3Customer.stripe_customer_id);

		if (!stripe_customer) return null;

		const v3CustomerData = await this.getV3CustomerData(v3AccountId);

		const updatedCustomer = await this.stripeService.stripe.customers.update(
			v3Customer.stripe_customer_id,
			v3CustomerData,
		);

		return updatedCustomer;
	}
}
