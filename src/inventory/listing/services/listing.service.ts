import { AppLogger } from '@/app.logger';
import { BaseService } from '@/core';
import { Inject, Injectable, forwardRef } from '@nestjs/common';
import { Listing, ListingDocument, ListingStatus } from '../listing.schema';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { EmittedFields, MongoId } from '@/core/types';
import { BusinessError } from '@/common/business-error';
import { RedawningService } from '../../redawning/redawning.service';
import { nextDate } from '@/core/dayjs';
import { _sortBy } from '@/core/utils';
import { V3InventoryService } from '@/v3/v3-inventory.service';
import { UserService } from '@/user/user.service';

/**
 * Core service class for managing property listings.
 * Extends the BaseService to provide comprehensive functionality
 * for creating, updating, and managing property listings.
 * Handles listing metadata, content management, status updates,
 * and integration with external services. Supports complex
 * queries and data transformations for listing operations.
 */
@Injectable()
export class ListingService extends BaseService<Listing> {
	readonly logger = new AppLogger(ListingService.name);

	constructor(
		@InjectModel(Listing.name)
		model: Model<ListingDocument>,
		@Inject(forwardRef(() => RedawningService))
		private readonly redawningService: RedawningService,
		private readonly v3InventoryService: V3InventoryService,
		private readonly userService: UserService,
	) {
		super(model, Listing);
	}

	/**
	 * @param modelData Omit<Listing, EmittedFields>
	 * @returns Promise<Listing>
	 */
	async create(modelData: Omit<Listing, EmittedFields>): Promise<Listing> {
		if (modelData.listingId) {
			const alreadyExists = await this.findOne({ listingId: modelData.listingId });
			if (alreadyExists) {
				throw new BusinessError('INTERNAL_SERVER_ERROR', 'Listing with the same listingId already exists.', {
					listingId: modelData.listingId,
				});
			}
		}
		if (modelData.oldListingId) {
			const alreadyExists = await this.findOne({ oldListingId: modelData.oldListingId });
			if (alreadyExists) {
				throw new BusinessError('INTERNAL_SERVER_ERROR', 'Listing with the same oldListingId already exists.', {
					oldListingId: modelData.oldListingId,
				});
			}
		}
		const response = await super.create(modelData);
		if (!modelData.host) {
			this.logger.warn(
				{ listingId: modelData.listingId, oldListingId: modelData.oldListingId, response },
				'No host found for listing',
			);
		}
		if (modelData.provider !== 'redawning' && modelData.host) {
			const host = await this.userService.findById(modelData.host as MongoId);
			const oldListingId = await this.v3InventoryService.createV3Listing(response, host.oldAccountId);
			await this.updateOne({ _id: response._id }, { $set: { oldListingId, hostId: host.oldAccountId } });
			response.hostId = host.oldAccountId;
			response.oldListingId = oldListingId;
		}
		return response;
	}

	/**
	 * @param listing Listing
	 * @param checkIn string
	 * @param checkOut string
	 * @param bookingId MongoId
	 * @returns Promise<any>
	 */
	async book(listing: Listing, checkIn: string, checkOut: string, bookingId?: MongoId) {
		let calendar = listing.calendar;
		for (let currentDate = checkIn; currentDate < checkOut; currentDate = nextDate(currentDate)) {
			const calendarDateIndex = calendar.findIndex((a) => a.date === currentDate);
			if (calendarDateIndex !== -1) {
				calendar[calendarDateIndex].blocked = true;
				calendar[calendarDateIndex].source = 'booking';
				calendar[calendarDateIndex].sourceId = bookingId && new mongoose.Types.ObjectId(bookingId);
			} else {
				calendar.push({
					date: currentDate,
					blocked: true,
					source: 'booking',
					sourceId: bookingId && new mongoose.Types.ObjectId(bookingId),
					checkInAllowed: true,
					checkOutAllowed: true,
				});
			}
		}
		calendar = _sortBy(calendar, 'date');

		await this.updateOne(
			{ _id: listing._id },
			{
				$set: {
					calendar,
				},
			},
		);
	}

	/**
	 * @param id MongoId
	 * @param bookingId MongoId
	 * @returns Promise<any>
	 */
	async deleteBooking(id: MongoId, bookingId: MongoId) {
		if (!bookingId) {
			throw new BusinessError('REQUIRED_FIELD', 'bookingId');
		}
		const listing = await this.findById(id);
		if (!listing) {
			throw new BusinessError('NOT_FOUND', 'Invalid id');
		}
		const calendar = listing.calendar?.filter((a) => a?.sourceId?.toString() !== bookingId.toString()) || [];

		return this.updateOne(
			{ _id: id },
			{
				$set: {
					calendar,
				},
			},
		);
	}

	/**
	 * @param id MongoId
	 * @param status ListingStatus
	 * @returns Promise<any>
	 */
	async updateStatus(id: MongoId, status: ListingStatus) {
		if (!id) throw new BusinessError('INTERNAL_SERVER_ERROR', 'id is required.');

		const listing = await this.findById(id);

		if (!listing) throw new BusinessError('INTERNAL_SERVER_ERROR', 'Invalid listingId');
		const oldStatus = listing.status;

		const { isSame, closeToOpen } = this.compareStatus(oldStatus, status);

		if (isSame) {
			return this.updateOne(
				{ _id: id },
				{
					$set: {
						status,
						lastStatusUpdate: new Date(),
					},
				},
			);
		}

		if (closeToOpen && listing.provider === 'redawning' && listing.listingId) {
			return this.redawningService.syncRedawningListing(listing.listingId, true);
		}

		await this.v3InventoryService.updateStatus(
			listing.oldListingId,
			status.open && status.bookable && status.published ? 'published' : 'unpublished',
		);

		return this.updateOne(
			{ _id: id },
			{
				$set: {
					status,
					lastStatusUpdate: new Date(),
				},
				$push: {
					statusHistory: {
						...status,
						createdAt: new Date(),
					},
				},
			},
		);
	}

	/**
	 * @param oldStatus ListingStatus
	 * @param newStatus ListingStatus
	 * @returns {isSame: boolean, closeToOpen: boolean, openToClose: boolean}
	 */
	compareStatus(oldStatus: ListingStatus, newStatus: ListingStatus) {
		const isSame =
			oldStatus.open === newStatus.open &&
			oldStatus.bookable === newStatus.bookable &&
			oldStatus.published === newStatus.published;

		const closeToOpen =
			newStatus.open &&
			newStatus.bookable &&
			newStatus.published &&
			!(oldStatus.open && oldStatus.bookable && oldStatus.published);
		const openToClose =
			oldStatus.open &&
			oldStatus.bookable &&
			oldStatus.published &&
			!(newStatus.open && newStatus.bookable && newStatus.published);
		return { isSame, closeToOpen, openToClose };
	}

	/**
	 * @param listingId string
	 * @param status ListingStatus
	 * @param oldStatus ListingStatus
	 * @returns Promise<any>
	 */
	async updateStatusByListingId(listingId: string, status: ListingStatus, oldStatus?: ListingStatus) {
		if (!listingId) throw new BusinessError('INTERNAL_SERVER_ERROR', 'ListingId is required.');
		if (!oldStatus) {
			const listing = await this.findOne({ listingId });

			if (!listing) throw new BusinessError('INTERNAL_SERVER_ERROR', 'Invalid listingId');
			oldStatus = listing.status;
		}

		const { isSame, closeToOpen } = this.compareStatus(oldStatus, status);

		if (isSame) {
			return this.updateMany(
				{ listingId },
				{
					$set: {
						status,
						lastStatusUpdate: new Date(),
					},
				},
			);
		}

		if (closeToOpen) {
			return this.redawningService.syncRedawningListing(listingId, true);
		}

		return this.updateMany(
			{ listingId },
			{
				$set: {
					status,
					lastStatusUpdate: new Date(),
				},
				$push: {
					statusHistory: { ...status, createdAt: new Date() },
				},
			},
		);
	}

	/**
	 * @param id MongoId
	 * @param hostId string
	 * @returns Promise<any>
	 */
	async toggleMessageHost(id: MongoId, hostId?: string) {
		const listing = await this.findById(id);
		if (!listing) {
			throw new BusinessError('NOT_FOUND', 'Invalid id');
		}

		if (listing.provider !== 'stayapp') {
			throw new BusinessError('BAD_REQUEST', 'Only stayapp properties can toggle messageHost.');
		}

		if (listing.hostId) {
			throw new BusinessError('BAD_REQUEST', 'Listing does not have a hostId to toggle messageHost');
		}

		if (hostId && listing.hostId !== hostId) {
			throw new BusinessError('FORBIDDEN');
		}

		return this.updateOne(
			{ _id: id },
			{
				$set: {
					messageHost: !Boolean(listing.messageHost),
				},
			},
		);
	}

	/**
	 * @param hostId MongoId
	 * @returns Promise<{avgRating: number, numReviews: number}>
	 */
	async getHostRating(hostId: MongoId) {
		const [ratingAggregation] = await this.aggregate([
			{
				$match: {
					host: new mongoose.Types.ObjectId(hostId),
					'status.open': true,
					'status.published': true,
					'status.bookable': true,
					deleted: false,
				},
			},
			{
				$addFields: {
					avgRating: {
						$sum: '$reviews.rating',
					},
				},
			},
			{
				$group: {
					_id: '$hostId',
					totalAvgRating: {
						$sum: '$avgRating',
					},
					totalNumReviews: {
						$sum: '$reviewsSummary.numReviews',
					},
				},
			},
		]);

		return {
			avgRating:
				Math.round((ratingAggregation?.totalAvgRating / ratingAggregation?.totalNumReviews) * 100) / 100 || 0,
			numReviews: ratingAggregation?.totalNumReviews || 0,
		};
	}
}
