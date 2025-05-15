import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { AppLogger } from '../app.logger';
import { SubscriptionService } from '@/payment/service/subscription.service';
import { CreateLicensesSubscriptionDto } from './dto/create-licenses-subscription.dto';
import { MongoId } from '@/core/types';
import { License, LicenseDocument, LicenseStatus, LicenseStatusHistory } from './license.schema';
import { BaseService } from '@/core';
import { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { OTPService } from '@/auth/otp/otp.service';
import { BusinessError } from '@/common/business-error';
import { UserService } from '@/user/user.service';
import { SUBSCRIPTION_TYPE } from '@/payment/payment.constants';
import { ListingService } from '@/inventory/listing/services/listing.service';
import { defaultListingBuilder } from '@/inventory/listing/default-listing-builder';
import { User } from '@/user/user.schema';
import { Listing, ListingBookingType } from '@/inventory/listing/listing.schema';
import { EmailService } from '@/email/email.service';
import _ from 'lodash';
import Stripe from 'stripe';
import dayjs from '@/core/dayjs';

export interface RenewLicenseInput {
	user: MongoId;
	subscriptionId: string;
	lineItems: {
		productId: string;
		lineItemId: string;
		quantity: number;
		subscriptionType?: SUBSCRIPTION_TYPE;
	}[];
}

export interface RenewLineItemInput {
	user: MongoId;
	subscriptionId: string;
	productId: string;
	lineItemId: string;
	quantity: number;
	subscriptionType?: SUBSCRIPTION_TYPE;
}

/**
 * Service for managing property listing licenses in the system.
 * Extends BaseService to provide core CRUD operations while adding specialized
 * functionality for handling property listing licenses, subscriptions, and renewals.
 *
 * Key features:
 * - License creation and management for property listings
 * - Subscription handling including creation, renewal, and cancellation
 * - Status tracking and history management
 * - Integration with payment systems (Stripe)
 * - Email notifications for subscription events
 * - Automatic OTP verification on successful subscription
 */
@Injectable()
export class LicenseService extends BaseService<License> {
	private readonly logger = new AppLogger(LicenseService.name);
	constructor(
		@InjectModel(License.name)
		private readonly model: Model<LicenseDocument>,
		private readonly otpService: OTPService,
		@Inject(forwardRef(() => SubscriptionService))
		private readonly subscriptionService: SubscriptionService,
		private readonly userService: UserService,
		@Inject(forwardRef(() => ListingService))
		private readonly listingService: ListingService,
		private readonly emailService: EmailService,
	) {
		super(model, License);
	}

	/**
	 * @param dto CreateLicensesSubscriptionDto
	 * @param userId MongoId
	 * @returns Promise<any>
	 */
	async createLicensesSubscription(dto: CreateLicensesSubscriptionDto, userId: MongoId) {
		return this.subscriptionService.createSubscription(dto, userId);
	}

	/**
	 * @param input RenewLicenseInput
	 * @param event 'renewal' | 'cancellation'
	 * @returns Promise<void>
	 */
	async updateLicensesRenewal(input: RenewLicenseInput, event: 'renewal' | 'cancellation') {
		const user = await this.userService.findById(input.user);
		if (!user) {
			throw new BusinessError('NOT_FOUND', 'User not found.');
		}

		for (const lineItem of input.lineItems) {
			await this.renewLineItem({
				user: new Types.ObjectId(input.user),
				subscriptionId: input.subscriptionId,
				productId: lineItem.productId,
				lineItemId: lineItem.lineItemId,
				quantity: lineItem.quantity,
				subscriptionType: lineItem.subscriptionType,
			});
		}

		await Promise.allSettled([
			user.email && this.otpService.markVerified(user._id, 'email'),
			user.phone?.number && this.otpService.markVerified(user._id, 'phone'),
		]);

		const subscription = await this.subscriptionService.getSubscription(input.subscriptionId);

		let order_tier = '';
		if (input.lineItems.length > 1) {
			order_tier = input.lineItems.map((l) => l.quantity + ' ' + _.capitalize(l.subscriptionType)).join(', ');
		} else {
			order_tier = _.capitalize(input.lineItems[0].subscriptionType);
		}

		if (event === 'renewal') {
			await this.emailService.sendEmail({
				to: user.email,
				template: 'subscription_payment_confirmation_host',
				data: {
					host_first_name: user.firstName,
					order_number: (subscription.latest_invoice as Stripe.Invoice)?.number,
					order_tier: order_tier,
					order_price:
						'$' +
						(subscription.latest_invoice as Stripe.Invoice).total / 100 +
						' ' +
						_.toUpper(subscription.currency),
					order_start_date: dayjs(new Date(subscription.current_period_start * 1000)).format('MMMM DD, YYYY'),
					order_end_date: dayjs(new Date(subscription.current_period_end * 1000)).format('MMMM DD, YYYY'),
				},
				from: this.emailService.salesEmail,
			});
		}
	}

	/**
	 * @param input RenewLineItemInput
	 * @returns Promise<void>
	 */
	private async renewLineItem(input: RenewLineItemInput) {
		const activeLicenses = await this.find(
			{
				user: new Types.ObjectId(input.user),
				productId: input.productId,
				subscriptionId: input.subscriptionId,
				lineItemId: input.lineItemId,
				status: LicenseStatus.ACTIVE,
			},
			{ fields: ['_id', 'listing'], sort: { listing: -1 } },
		);

		const renewLicenses = activeLicenses.slice(0, input.quantity);
		const expireLicenses = activeLicenses.slice(input.quantity);
		const newLicensesQuantity = input.quantity - activeLicenses.length;

		await this.updateLicensesStatus(
			renewLicenses.map((l) => l._id),
			LicenseStatus.ACTIVE,
			input.user,
			input.subscriptionType,
		);
		await this.updateLicensesStatus(
			expireLicenses.map((l) => l._id),
			LicenseStatus.EXPIRED,
			input.user,
		);

		const renewListingIds = renewLicenses.map((l) => l.listing).filter(Boolean);
		const expireListingIds = expireLicenses.map((l) => l.listing).filter(Boolean);

		if (renewListingIds.length) {
			await this.listingService.updateMany(
				{ _id: { $in: renewListingIds } },
				{ $set: { currentSubscriptionType: input.subscriptionType } },
			);
		}

		if (expireListingIds.length) {
			await this.listingService.updateMany(
				{ _id: { $in: expireListingIds } },
				{ $set: { currentSubscriptionType: null } },
			);
		}

		for (let i = 0; i < newLicensesQuantity; i++) {
			await this.create({
				user: new Types.ObjectId(input.user),
				productId: input.productId,
				subscriptionId: input.subscriptionId,
				lineItemId: input.lineItemId,
				status: LicenseStatus.ACTIVE,
				statusHistory: [
					new LicenseStatusHistory({
						status: LicenseStatus.ACTIVE,
						user: new Types.ObjectId(input.user),
					}),
				],
				paymentFailed: false,
				currentSubscriptionId: input.subscriptionId,
				currentSubscriptionProductId: input.productId,
				currentSubscriptionType: input.subscriptionType,
				subscriptionCancelled: false,
			});
		}
	}

	/**
	 * @param ids MongoId[]
	 * @param status LicenseStatus
	 * @param userId MongoId
	 * @param subscriptionType SUBSCRIPTION_TYPE
	 * @returns Promise<any>
	 */
	async updateLicensesStatus(
		ids: MongoId[],
		status: LicenseStatus,
		userId: MongoId,
		subscriptionType: SUBSCRIPTION_TYPE = null,
	) {
		if (!ids?.length) {
			return null;
		}
		return this.updateMany(
			{ _id: { $in: ids } },
			{
				$set: { status, currentSubscriptionType: subscriptionType },
				$push: {
					statusHistory: {
						status,
						date: new Date(),
						user: new Types.ObjectId(userId),
						currentSubscriptionType: subscriptionType,
						subscriptionCancelled: status !== LicenseStatus.ACTIVE,
					},
				},
			},
		);
	}

	/**
	 * @param id MongoId
	 * @returns Promise<Listing>
	 */
	async createListing(id: MongoId) {
		const license = await this.findById(id, { populate: ['user'] });

		if (license.status !== LicenseStatus.ACTIVE) {
			throw new BusinessError('BAD_REQUEST', 'License not active');
		}

		if (license.listing) {
			throw new BusinessError('CONFLICT', 'Listing already created for this license');
		}

		const host = license.user as User;

		const product = await this.subscriptionService.getProduct(license.productId);

		const listing = await this.listingService.create(
			defaultListingBuilder({
				host: host._id,
				hostId: host.oldAccountId,
				bookingType: ListingBookingType.Inquiry,
				content: {
					title: `${product.name} Subscription Listing`,
				} as Listing['content'],
				currentSubscriptionType: license.currentSubscriptionType,
			}),
		);

		await this.updateOne({ _id: id }, { $set: { listing: listing._id } });

		return listing;
	}
}
