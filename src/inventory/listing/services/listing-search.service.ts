import { Injectable } from '@nestjs/common';
import { AppLogger } from '@/app.logger';
import { InjectModel } from '@nestjs/mongoose';
import { Listing, ListingDocument } from '../listing.schema';
import { Model } from 'mongoose';
import { FilterAdminListingDto } from '../../dto/find-listings.dto';
import { ListingQueryBuilderService } from './listing-query-builder.service';
import { ListingReportSearchService } from './listing-report-search.service';

/**
 * Service responsible for executing optimized listing searches
 * Uses the ListingQueryBuilderService to create efficient MongoDB queries
 */
@Injectable()
export class ListingSearchService {
	private readonly logger = new AppLogger(ListingSearchService.name);

	constructor(
		@InjectModel(Listing.name) private readonly listingModel: Model<ListingDocument>,
		private readonly queryBuilderService: ListingQueryBuilderService,
		private readonly listingReportSearchService: ListingReportSearchService,
	) {}

	/**
	 * Finds listings based on filter criteria with optimized MongoDB queries.
	 * This method now delegates to ListingReportSearchService for enhanced performance and features.
	 * @param filter The filter criteria to apply
	 * @returns An object containing total count, results, and location facets
	 */
	async findListings(filter: FilterAdminListingDto) {
		this.logger.log(`Finding listings with filter: ${JSON.stringify(filter)} using ListingReportSearchService.`);

		// Delegate to the new ListingReportSearchService
		return this.listingReportSearchService.findListingReports(filter);
	}

	/**
	 * Gets count of listings matching the filter criteria
	 * @param filter The filter criteria to apply
	 * @returns The count of matching listings
	 */
	private async getTotalCount(filter: FilterAdminListingDto): Promise<number> {
		// Create a simplified version of the pipeline just for counting
		const countPipeline = [
			...this.queryBuilderService.buildListingsPipeline({
				...filter,
				limit: undefined,
				skip: undefined,
				include: undefined,
			}),
			{ $count: 'total' },
		];

		// Remove any projection stages that might interfere with counting
		const filteredPipeline = countPipeline.filter(
			(stage) => !stage['$project'] && !stage['$skip'] && !stage['$limit'],
		);

		// Execute the count pipeline
		const countResult = await this.listingModel.aggregate(filteredPipeline).exec();
		return countResult[0]?.total || 0;
	}

	/**
	 * Gets location facets for faceted navigation
	 * @param filter The filter criteria to apply
	 * @returns An object containing city, province, and country facets
	 */
	private async getLocationFacets(filter: FilterAdminListingDto) {
		// Create a base filter for faceting
		const baseFilter = { ...filter };
		delete baseFilter.limit;
		delete baseFilter.skip;

		// Build facet pipeline for location data
		const facetPipeline = [
			// Match stages from query builder
			...this.queryBuilderService
				.buildListingsPipeline({
					...baseFilter,
					include: undefined,
				})
				.filter((stage) => !stage['$project'] && !stage['$skip'] && !stage['$limit']),

			// Add facets
			{
				$facet: {
					city: [
						{ $group: { _id: '$content.location.address.city', count: { $sum: 1 } } },
						{ $match: { _id: { $ne: null } } },
						{ $sort: { count: -1 as 1 | -1 } },
						{ $limit: 50 },
					],
					province: [
						{ $group: { _id: '$content.location.address.province', count: { $sum: 1 } } },
						{ $match: { _id: { $ne: null } } },
						{ $sort: { count: -1 as 1 | -1 } },
						{ $limit: 50 },
					],
					country: [
						{ $group: { _id: '$content.location.address.country', count: { $sum: 1 } } },
						{ $match: { _id: { $ne: null } } },
						{ $sort: { count: -1 as 1 | -1 } },
						{ $limit: 50 },
					],
				},
			},
		];

		// Execute facet pipeline
		const facetResults = await this.listingModel.aggregate(facetPipeline).exec();
		return facetResults[0] || { city: [], province: [], country: [] };
	}
}
