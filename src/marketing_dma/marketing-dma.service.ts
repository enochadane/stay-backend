import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { BaseService } from '@/core';
import { MarketingDMA, MarketingDMADocument } from './marketing-dma.schema';
import { CronExpression } from '@nestjs/schedule';
import { Cron } from '@nestjs/schedule';
import { ListingService } from '@/inventory/listing/services/listing.service';
import { InquiryService } from '@/inquiry/inquiry.service';
import { InquiryDocument } from '@/inquiry/inquiry.schema';
import { MongoId } from '@/core/types';
import { PassThrough } from 'stream';
import * as csv from '@fast-csv/format';

const EARTH_RADIUS_KM = 6378;

/**
 * Service class for managing Designated Market Area (DMA) operations.
 * Extends the BaseService to provide specialized functionality
 * for handling marketing regions, market analysis, and geographic
 * targeting. Supports market segmentation, demographic analysis,
 * and location-based marketing strategies while maintaining
 * data consistency across the platform.
 */
@Injectable()
export class MarketingDMAService extends BaseService<MarketingDMA> {
	readonly logger = new AppLogger(MarketingDMAService.name);

	constructor(
		@InjectModel(MarketingDMA.name)
		model: Model<MarketingDMADocument>,
		private readonly listingService: ListingService,
		private readonly inquiryService: InquiryService,
	) {
		super(model, MarketingDMA);
	}

	/**
	 * @param id MongoId
	 * @returns Promise<void>
	 */
	@Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
	async updateMarketingDMAs(id?: MongoId) {
		const marketingDMAs = await this.find(id ? { _id: id } : {});
		for (const marketingDMA of marketingDMAs) {
			const { location, radius } = marketingDMA;
			const activeListings = await this.listingService.find(
				{
					location: { $geoWithin: { $centerSphere: [location, radius / EARTH_RADIUS_KM] } },
					'status.open': true,
					'status.published': true,
					'status.bookable': true,
				},
				{
					fields: ['_id', 'host'],
				},
			);

			const inquiryWhereClause: FilterQuery<InquiryDocument> = {
				listing: { $in: activeListings.map((property) => property._id) },
			};
			if (marketingDMA.inquiryStartDate && marketingDMA.inquiryEndDate) {
				inquiryWhereClause.createdAt = {
					$gte: marketingDMA.inquiryStartDate,
					$lte: marketingDMA.inquiryEndDate,
				};
			} else if (marketingDMA.inquiryStartDate) {
				inquiryWhereClause.createdAt = { $gte: marketingDMA.inquiryStartDate };
			} else if (marketingDMA.inquiryEndDate) {
				inquiryWhereClause.createdAt = { $lte: marketingDMA.inquiryEndDate };
			}
			const inquiries = await this.inquiryService.count(inquiryWhereClause);
			const uniqueOwners = [...new Set(activeListings.map((listing) => listing.host?.toString()))].filter(
				Boolean,
			).length;

			await this.updateOne(
				{ _id: marketingDMA._id },
				{
					$set: {
						activeListings: activeListings.length,
						uniqueOwners,
						inquiries,
					},
				},
			);
		}
	}

	/**
	 * @returns Promise<PassThrough>
	 */
	async downloadCsv(): Promise<PassThrough> {
		// Create CSV formatter stream
		const csvStream = csv.format({
			headers: [
				'Location',
				'Radius',
				'Active Listings',
				'Unique Owners',
				'Inquiries',
				'Inquiry Start Date',
				'Inquiry End Date',
			],
		});

		const marketingDMAs = await this.find({});

		for (const marketingDMA of marketingDMAs) {
			const row = {
				Location: marketingDMA.address,
				Radius: marketingDMA.radius,
				'Active Listings': marketingDMA.activeListings,
				'Unique Owners': marketingDMA.uniqueOwners,
				Inquiries: marketingDMA.inquiries,
				'Inquiry Start Date': marketingDMA.inquiryStartDate?.toISOString()?.split('T')[0],
				'Inquiry End Date': marketingDMA.inquiryEndDate?.toISOString()?.split('T')[0],
			};
			csvStream.write(row);
		}

		csvStream.end();

		return csvStream;
	}
}
