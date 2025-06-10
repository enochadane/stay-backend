import { Injectable } from '@nestjs/common';
import { AppLogger } from '@/app.logger';
import { InjectModel } from '@nestjs/mongoose';
import { Listing, ListingDocument } from '../listing.schema';
import { Model } from 'mongoose';
import { FilterAdminListingDto } from '../../dto/find-listings.dto';
import { ListingReportQueryBuilderService } from './listing-report-query-builder.service';

@Injectable()
export class ListingReportSearchService {
	private readonly logger = new AppLogger(ListingReportSearchService.name);

	constructor(
		@InjectModel(Listing.name) private readonly listingModel: Model<ListingDocument>,
		private readonly reportQueryBuilderService: ListingReportQueryBuilderService,
	) {}

	async findListingReports(filter: FilterAdminListingDto) {
		// Always include host data when doing a search on hostEmail or searchQuery
		if (!filter.include) {
			filter.include = {};
		}

		if (filter.where?.hostEmail || filter.where?.searchQuery) {
			filter.include.host = true;
		}

		// Always include license if searching by searchQuery (for subscription id search)
		if (filter.where?.searchQuery) {
			filter.include.license = true;
		}

		// Map published string values to boolean
		if (filter.where && typeof filter.where.published === 'string') {
			if (filter.where.published === 'active') filter.where.published = true;
			else if (filter.where.published === 'inactive') filter.where.published = false;
		}

		// Handle scottStay filter if present
		if (filter.where?.scottStay !== undefined) {
			this.logger.log(`Scott Stay filter applied: ${filter.where.scottStay}`);
		}

		this.logger.log(`Finding listing reports with filter: ${JSON.stringify(filter)} using parallelized queries.`);

		const resultsPipeline = this.reportQueryBuilderService.buildResultsPipeline(filter);
		const countPipeline = this.reportQueryBuilderService.buildCountPipeline(filter);
		const locationFacetPipeline = this.reportQueryBuilderService.buildLocationFacetPipeline(filter);

		try {
			const [paginatedResults, countResult, locationFacetResult] = await Promise.all([
				this.listingModel.aggregate(resultsPipeline).exec(),
				this.listingModel.aggregate(countPipeline).exec(),
				this.listingModel.aggregate(locationFacetPipeline).exec(),
			]);

			const results = paginatedResults.map((doc: any) => {
				return new Listing(doc);
			});

			const totalCount = countResult[0]?.total || 0;

			let facets = { city: [], province: [], country: [] };
			if (locationFacetResult[0]) {
				facets = {
					city: locationFacetResult[0].cityFacets || [],
					province: locationFacetResult[0].provinceFacets || [],
					country: locationFacetResult[0].countryFacets || [],
				};
			}

			return {
				total: totalCount,
				results: results,
				facets: facets,
			};
		} catch (error) {
			this.logger.error('Error executing parallel listing report queries', error.stack, filter);
			return {
				total: 0,
				results: [],
				facets: { city: [], province: [], country: [] },
			};
		}
	}
}
