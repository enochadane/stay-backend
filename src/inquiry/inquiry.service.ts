import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { ListingService } from '../inventory/listing/services/listing.service';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { BaseService } from '@/core';
import { Inquiry, InquiryDocument } from './inquiry.schema';
import { CreateInquiryDto, FilterAdminInquiryDto } from './dto/inquiry.dto';
import { BusinessError } from '@/common/business-error';
import { Listing, ListingBookingType } from '@/inventory/listing/listing.schema';
import { GuestService } from '@/guest/guest.service';
import { UserService } from '@/user/user.service';
import { Guest } from '@/guest/guest.schema';
import { EmailService, SendEmailOptions } from '@/email/email.service';
import { User } from '@/user/user.schema';
import { ConfigService } from '@nestjs/config';
import { Phone } from '@/nest-auth';
import { MergedSearchService } from '@/inventory/merged_search/merged-search.service';
import _ from 'lodash';
import { BookingComPlatform } from '@/inventory/booking_com/dto/search.dto';
import { MergedSearchDto } from '@/inventory/merged_search/dto/merged-search.dto';
import { getPaginationPipeline, getSearchFilter } from '@/core/utils';
import { AggregatorManagerService } from '@/aggregator_manager/aggregator-manager.service';

/**
 * Service class for managing property inquiries.
 * Extends BaseService to provide comprehensive functionality
 * for handling guest inquiries about properties. Manages
 * inquiry creation, tracking, communication with hosts,
 * and status updates while ensuring proper workflow and
 * notification handling.
 */
@Injectable()
export class InquiryService extends BaseService<Inquiry> {
	readonly logger = new AppLogger(InquiryService.name);

	constructor(
		@InjectModel(Inquiry.name)
		model: Model<InquiryDocument>,
		private readonly listingService: ListingService,
		private readonly guestService: GuestService,
		private readonly userService: UserService,
		private readonly emailService: EmailService,
		private readonly configService: ConfigService,
		private readonly mergedSearchService: MergedSearchService,
		private readonly aggregatorManagerService: AggregatorManagerService,
	) {
		super(model, Inquiry);
	}

	/**
	 * Creates a new inquiry.
	 * @param dto - The data transfer object containing inquiry details.
	 * @returns A promise that resolves to the created inquiry.
	 * @throws BusinessError if required fields are missing or invalid.
	 */
	async createInquiry(dto: CreateInquiryDto) {
		if (!dto.guest && !dto.user) {
			throw new BusinessError('REQUIRED_FIELD', 'guest or user is required');
		}
		if (dto.guest && dto.user) {
			throw new BusinessError('REQUIRED_FIELD', "Can't use both guest and user.");
		}
		if (!dto.listing) {
			throw new BusinessError('REQUIRED_FIELD', 'listing is required');
		}
		const listing = await this.listingService.findById(dto.listing, { populate: ['host'] });
		if (!listing) {
			throw new BusinessError('NOT_FOUND', 'Invalid listingId');
		}
		if (listing.bookingType !== ListingBookingType.Inquiry) {
			throw new BusinessError('PRE_CONDITION_FAILED', 'Listing is not of type Inquiry');
		}

		let user: User | Guest;
		if (dto.guest) {
			user = await this.guestService.findById(dto.guest);
			if (!user) {
				throw new BusinessError('NOT_FOUND', 'Invalid guest');
			}
		}
		if (dto.user) {
			user = await this.userService.findById(dto.user);
			if (!user) {
				throw new BusinessError('NOT_FOUND', 'Invalid user');
			}
		}

		const host = listing.host as User;

		const inquiry = await this.create({
			listing: listing.id,
			host: host?._id,
			adults: dto.adults,
			children: dto.children,
			guests: (dto.adults || 0) + (dto.children || 0),
			message: dto.message,
			guest: user?.id,
			user: user?.id,
			checkIn: dto.checkIn,
			checkOut: dto.checkOut,
		});

		this.sendInquiryEmails(inquiry, listing, user, host)
			.then(async () => {
				await this.updateOne({ _id: inquiry.id }, { $set: { sendGridStatus: 'sent' } });
			})
			.catch((error) => {
				this.logger.error(error);
				this.updateOne({ _id: inquiry.id }, { $set: { sendGridStatus: 'failed' } });
			});

		return inquiry;
	}

	/**
	 * Gets relevant properties data for an inquiry.
	 * @param inquiry - The inquiry to get relevant properties for.
	 * @param listing - The listing the inquiry is about.
	 * @param radius - The radius in which to search for relevant properties.
	 * @returns A promise that resolves to an array of relevant properties data.
	 */
	async getRelevantPropertiesData(inquiry: Inquiry, listing: Listing, radius: number = 10) {
		const relevantPropertiesQuery: MergedSearchDto = {
			// checkIn: inquiry.checkIn,
			// checkOut: inquiry.checkOut,
			guests: {
				adults: inquiry.adults,
				children: _.times(inquiry.children || 0, _.constant(8)),
				rooms: Math.ceil(inquiry.adults / 2),
			},
			coordinates: {
				radius: radius,
				latitude: listing.content?.location?.geoCode.lat || listing.location[1],
				longitude: listing.content?.location?.geoCode.lng || listing.location[0],
			},
			booker: {
				country: _.toLower(listing.content?.location?.address?.country || 'US'),
				platform: BookingComPlatform.DESKTOP,
			},
			providers: ['stayapp', 'redawning', 'hostaway', 'ownerrez'],
		};

		const relevantProperties = await this.mergedSearchService.search(relevantPropertiesQuery);

		if (relevantProperties.data?.length) {
			relevantProperties.data = relevantProperties.data.filter((p) => p.id?.toString() !== listing.id.toString());
		}

		if (!relevantProperties.data?.length || relevantProperties.data.length < 4) {
			return this.getRelevantPropertiesData(inquiry, listing, 2 * radius);
		}

		const relevantPropertiesData = relevantProperties.data.slice(0, 4).map((property) => ({
			url: `${this.configService.get('CLIENT_URL')}/property/${property.id.toString()}`,
			title: property.content?.title || 'n/a',
			imageURL: property.content?.photos[0]?.url || listing?.images?.[0]?.url || '',
			price: property.fromPrice + '/night',
		}));
		return relevantPropertiesData;
	}

	/**
	 * Finds inquiries based on filter criteria.
	 * @param filter - The filter criteria for inquiries.
	 * @returns A promise that resolves to the filtered inquiries.
	 */
	async findInquiries(filter: FilterAdminInquiryDto) {
		const pipeline: mongoose.PipelineStage[] = [];

		if (filter.where?.id) {
			pipeline.push({ $match: { _id: new mongoose.Types.ObjectId(filter.where.id) } });
		}

		if (filter.where?.listing) {
			pipeline.push({ $match: { listing: new mongoose.Types.ObjectId(filter.where.listing) } });
		}

		if (filter.where?.user) {
			pipeline.push({ $match: { user: new mongoose.Types.ObjectId(filter.where.user) } });
		}

		if (filter.where?.host) {
			pipeline.push({ $match: { host: new mongoose.Types.ObjectId(filter.where.host) } });
		}

		pipeline.push(
			{
				$lookup: {
					from: 'listings',
					localField: 'listing',
					foreignField: '_id',
					as: 'listing',
					pipeline: [
						{
							$project: {
								_id: 1,
								'content.title': 1,
							},
						},
					],
				},
			},
			{
				$unwind: {
					path: '$listing',
					preserveNullAndEmptyArrays: true,
				},
			},
			{
				$lookup: {
					from: 'users',
					localField: 'host',
					foreignField: '_id',
					as: 'host',
					pipeline: [
						{
							$project: {
								_id: 1,
								firstName: 1,
								lastName: 1,
								email: 1,
								phone: 1,
							},
						},
					],
				},
			},
			{
				$unwind: {
					path: '$host',
					preserveNullAndEmptyArrays: true,
				},
			},
			{
				$lookup: {
					from: 'users',
					localField: 'user',
					foreignField: '_id',
					as: 'user',
					pipeline: [
						{
							$project: {
								_id: 1,
								firstName: 1,
								lastName: 1,
								email: 1,
								phone: 1,
							},
						},
					],
				},
			},
			{
				$unwind: {
					path: '$user',
					preserveNullAndEmptyArrays: true,
				},
			},
			{
				$lookup: {
					from: 'guests',
					localField: 'guest',
					foreignField: '_id',
					as: 'guest',
					pipeline: [
						{
							$project: {
								_id: 1,
								firstName: 1,
								lastName: 1,
								email: 1,
								phone: 1,
							},
						},
					],
				},
			},
			{
				$unwind: {
					path: '$guest',
					preserveNullAndEmptyArrays: true,
				},
			},
		);

		if (filter.where?.searchTerm) {
			pipeline.push({
				$match: getSearchFilter(filter.where.searchTerm, [
					'message',
					'guest.firstName',
					'guest.lastName',
					'guest.email',
					'guest.phone',
					'user.firstName',
					'user.lastName',
					'user.email',
					'user.phone',
					'host.firstName',
					'host.lastName',
					'host.email',
					'host.phone',
					'listing.content.title',
				]),
			});
		}

		const countPipeline = [...pipeline, { $count: 'count' }];
		const resultsPipeline = [...pipeline, ...getPaginationPipeline(filter)];

		this.logger.log({ resultsPipeline }, 'resultsPipeline');

		const [[{ count } = { count: 0 }], results] = await Promise.all([
			this.aggregate(countPipeline),
			this.aggregate(resultsPipeline),
		]);

		return {
			total: count,
			results: results.map((inquiry) => new Inquiry(inquiry)),
		};
	}

	/**
	 * Finds a summary of inquiries.
	 * @returns A promise that resolves to the inquiry summary.
	 */
	async findSummary() {
		const now = new Date();
		const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
		const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
		const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

		const pipeline: mongoose.PipelineStage[] = [
			{
				$facet: {
					last24Hours: [{ $match: { createdAt: { $gte: oneDayAgo } } }, { $count: 'count' }],
					last7Days: [{ $match: { createdAt: { $gte: sevenDaysAgo } } }, { $count: 'count' }],
					last30Days: [{ $match: { createdAt: { $gte: thirtyDaysAgo } } }, { $count: 'count' }],
					last24HoursSent: [
						{ $match: { createdAt: { $gte: oneDayAgo }, sendGridStatus: 'sent' } },
						{ $count: 'count' },
					],
					last7DaysSent: [
						{ $match: { createdAt: { $gte: sevenDaysAgo }, sendGridStatus: 'sent' } },
						{ $count: 'count' },
					],
					last30DaysSent: [
						{ $match: { createdAt: { $gte: thirtyDaysAgo }, sendGridStatus: 'sent' } },
						{ $count: 'count' },
					],
				},
			},
			{
				$project: {
					last24Hours: { $first: '$last24Hours.count' },
					last7Days: { $first: '$last7Days.count' },
					last30Days: { $first: '$last30Days.count' },
					last24HoursSent: { $first: '$last24HoursSent.count' },
					last7DaysSent: { $first: '$last7DaysSent.count' },
					last30DaysSent: { $first: '$last30DaysSent.count' },
				},
			},
		];

		const [result] = await this.aggregate(pipeline);

		return {
			last24Hours: result.last24Hours || 0,
			last7Days: result.last7Days || 0,
			last30Days: result.last30Days || 0,
			last24HoursSent: result.last24HoursSent || 0,
			last7DaysSent: result.last7DaysSent || 0,
			last30DaysSent: result.last30DaysSent || 0,
		};
	}

	/**
	 * Sends inquiry emails to the host and user.
	 * @param inquiry - The inquiry to send emails for.
	 * @param listing - The listing the inquiry is about.
	 * @param user - The user or guest who created the inquiry.
	 * @param host - The host of the listing.
	 * @returns A promise that resolves when all emails are sent.
	 */
	async sendInquiryEmails(inquiry: Inquiry, listing: Listing, user: User | Guest, host: User) {
		const gravatarUrl = `https://ui-avatars.com/api/?name=${user?.firstName} ${user?.lastName}`;

		// Default messages to use when message is blank
		const defaultMessages = [
			"Hi, your property looks great. Could you let me know if it's available?",
			"Hello, I'm interested in your property. Could you confirm availability?",
			"Hi there, I'd really like to stay at your property. Is it currently available?",
			"I'd like to book your property. Can you please confirm if it's open?",
			"Hello, I came across your property and I'm interested in staying there. Could you please tell me if it's available?",
		];

		// Use original message or select a random default one if blank
		let message = inquiry.message;
		if (!message || message.trim() === '') {
			const randomIndex = Math.floor(Math.random() * defaultMessages.length);
			message = defaultMessages[randomIndex];
		}

		const sendHostEmailOptions: SendEmailOptions = {
			to:
				this.configService.get('INQUIRY_CREATED_HOST_EMAIL') ||
				(host?.inquiryEmails?.length ? host.inquiryEmails : host?.email),
			template: 'inquiry_created_host',
			data: {
				property_url: `${this.configService.get('CLIENT_URL')}/property/${listing.id.toString()}`,
				property_id: listing.id.toString(),
				property_title: listing.content?.title || 'n/a',
				property_imageURL: listing.content?.photos[0]?.url || listing?.images?.[0]?.url || '',
				user_imageURL: gravatarUrl,
				user_phone: (user?.phone as Phone)?.number ? (user?.phone as Phone)?.number : user.phone,
				user_name: user?.firstName + ' ' + user?.lastName,
				user_email: user?.email,
				inquiry_checkIn: inquiry.checkIn,
				inquiry_checkOut: inquiry.checkOut,
				inquiry_children: inquiry.children,
				inquiry_adults: inquiry.adults,
				inquiry_guests: inquiry.guests,
				inquiry_message: message,
			},
			bcc: this.configService.get('BCC_INQUIRY_EMAIL'),
		};
		await this.aggregatorManagerService.preSendInquiryEmailToHost(
			inquiry,
			listing,
			user,
			host,
			sendHostEmailOptions,
		);
		await this.emailService.sendEmail(sendHostEmailOptions);

		const relevantPropertiesData = await this.getRelevantPropertiesData(inquiry, listing);

		await Promise.all([
			this.emailService.sendEmail({
				to: this.configService.get('INQUIRY_CREATED_GUEST_EMAIL') || user?.email,
				template: 'inquiry_created_guest',
				data: {
					property_url: `${this.configService.get('CLIENT_URL')}/property/${listing.id.toString()}`,
					property_city: listing.content?.location?.address?.city || 'n/a',
					host_name: host?.firstName + ' ' + host?.lastName,
					host_logo_imageURL: host?.photos[0]?.url || '',
					property_title: listing.content?.title || 'n/a',
					inquiry_checkIn: inquiry.checkIn,
					inquiry_checkOut: inquiry.checkOut,
					inquiry_children: inquiry.children,
					inquiry_adults: inquiry.adults,
					property_imageURL: listing.content?.photos[0]?.url || listing?.images?.[0]?.url || '',
					relevant_properties: relevantPropertiesData,
				},
			}),
			this.emailService.sendEmail({
				to: this.configService.get('INQUIRY_CREATED_GUEST_EMAIL') || user?.email,
				template: 'inquiry_created_guest_follow_up_2',
				data: {
					property_city: listing.content?.location?.address?.city || 'n/a',
					relevant_properties: relevantPropertiesData,
					property_title: listing.content?.title || 'n/a',
				},
				sendAt: new Date(new Date().getTime() + 24 * 60 * 60 * 1000), // After 1 day
			}),
			this.emailService.sendEmail({
				to: this.configService.get('INQUIRY_CREATED_GUEST_EMAIL') || user?.email,
				template: 'inquiry_created_guest_follow_up_3',
				data: {
					user_firstname: user?.firstName,
					property_city: listing.content?.location?.address?.city || 'n/a',
					relevant_properties: relevantPropertiesData,
				},
				sendAt: new Date(new Date().getTime() + 2 * 24 * 60 * 60 * 1000), // After 2 days
			}),
			this.emailService.sendEmail({
				to: this.configService.get('INQUIRY_CREATED_GUEST_EMAIL') || user?.email,
				template: 'inquiry_created_guest_follow_up_4',
				data: {
					property_city: listing.content?.location?.address?.city || 'n/a',
					relevant_properties: relevantPropertiesData,
					property_title: listing.content?.title || 'n/a',
				},
				sendAt: new Date(new Date().getTime() + 3 * 24 * 60 * 60 * 1000), // After 3 days
			}),
		]);
	}
}
