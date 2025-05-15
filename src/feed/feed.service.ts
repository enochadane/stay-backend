import { AppLogger } from '@/app.logger';
import { ListingService } from '@/inventory/listing/services/listing.service';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import { FileService } from '@/file/file.service';
import { State, Country } from 'country-state-city';
import _ from 'lodash';
import * as csv from '@fast-csv/format';
import Bottleneck from 'bottleneck';
import { error } from 'console';

// import { wait } from '@/core/utils';

const KLAVIYO_FEED_FILE = 'klaviyo/klaviyo-feed.json';
const META_FEED_FILE = 'meta/meta-feed.csv';

/**
 * Service class for managing property listing feeds.
 * Handles generation and management of data feeds for
 * external platforms and partners. Supports multiple
 * feed formats, scheduling, and customization options
 * while ensuring data consistency and compliance with
 * partner requirements.
 */
@Injectable()
export class FeedService {
	readonly logger = new AppLogger(FeedService.name);

	constructor(
		private readonly configService: ConfigService,
		private readonly listingService: ListingService,
		private readonly fileService: FileService,
	) {
		// wait(5000).then(() => this.syncKlaviyoFeed());
	}

	/**
	 * Creates a Klaviyo feed from available listings.
	 * @returns A promise that resolves to the feed data array.
	 */
	async createKlaviyoFeed() {
		this.logger.debug('Creating klaviyo feed');
		const where = {
			'status.open': true,
			'status.published': true,
			'status.bookable': true,
		};
		const limit = 500;
		let done = false;
		const listings = [];
		const total = await this.listingService.count(where);
		do {
			const listingsPage = await this.listingService.find(where, {
				fields: {
					id: 1,
					'content.title': 1,
					'content.description': 1,
					'content.location.address.city': 1,
					'content.location.address.province': 1,
					'content.location.address.country': 1,
					imageUrl: { $first: '$content.photos.url' },
					provider: 1,
				},
				limit,
				skip: listings.length,
			});
			listings.push(...listingsPage);
			done = listingsPage.length < limit;
			this.logger.debug(`Fetched ${listings.length} of ${total} listings`);
		} while (!done);

		this.logger.debug(`Found ${listings.length} listings`);
		const feed = listings.map((listing) => {
			const address = listing.content?.location?.address;
			const state =
				State.getStateByCodeAndCountry(address?.province?.toUpperCase(), address?.country?.toUpperCase())
					?.name || address?.province;
			const country = Country.getCountryByCode(address?.country?.toUpperCase())?.name || address?.country;
			let city = address?.city;
			if (city === 'New York') {
				city = 'New York City';
			}
			return {
				id: listing.id.toString(),
				title: listing.content?.title || 'n/a',
				brand: listing.provider === 'stayapp' ? 'Stay' : _.capitalize(listing.provider),
				description: listing.content?.description || 'n/a',
				image_link: (listing as any).imageUrl || 'n/a',
				url: this.configService.get('CLIENT_URL') + `/property/${listing.id.toString()}`,
				categories: [country, state, address?.city].filter((c) => c),
			};
		});
		return feed;
	}

	/**
	 * Creates a Meta feed as a CSV string.
	 * @returns A promise that resolves to the CSV string.
	 */
	async createMetaFeed() {
		const csvStream = await this.createMetaFeedStream();
		return new Promise<string>((resolve, reject) => {
			let feed = '';
			csvStream.on('data', (data) => {
				feed += data.toString();
			});
			csvStream.on('end', () => {
				resolve(feed);
			});
			csvStream.on('error', () => {
				reject(error);
			});
		});
	}

	/**
	 * Creates a stream for the Meta feed CSV.
	 * @returns A promise that resolves to the CSV formatter stream.
	 */
	async createMetaFeedStream() {
		const csvStream = csv.format({
			headers: [
				'hotel_id',
				'name',
				'brand',
				'address.addr1',
				'address.city',
				'address.region',
				'address.country',
				'latitude',
				'longitude',
				'neighborhood[0]',
				'image[0].url',
				'image[0].tag[0]',
				'image[1].url',
				'image[1].tag[0]',
				'image[2].url',
				'image[2].tag[0]',
				'description',
				'base_price',
				'url',
			],
		});

		this.fetchMetaListings(csvStream).catch((err) => {
			this.logger.error(err);
			csvStream.end();
		});
		return csvStream;
	}

	/**
	 * Fetches listings and writes them to the Meta CSV stream.
	 * @param csvStream - The CSV formatter stream to write to.
	 * @returns A promise that resolves when all listings have been written.
	 */
	async fetchMetaListings(csvStream: csv.CsvFormatterStream<csv.Row, csv.Row>) {
		this.logger.debug('Creating meta feed');
		const where = {
			'status.open': true,
			'status.published': true,
			'status.bookable': true,
		};
		const limit = 50;
		const total = await this.listingService.count(where);
		const pages = [];

		for (let i = 0; i < total; i += limit) {
			pages.push(pages.length);
		}

		const limiter = new Bottleneck({
			maxConcurrent: 10,
		});

		await Promise.allSettled(
			pages.map(async (page) =>
				limiter.schedule(async () => {
					const listingsPage = await this.listingService.find(where, {
						fields: {
							id: 1,
							'content.title': 1,
							'content.description': 1,
							location: 1,
							fromPrice: 1,
							'content.location.address.streetAddress': 1,
							'content.location.address.city': 1,
							'content.location.address.province': 1,
							'content.location.address.country': 1,
							'content.location.geoCode': 1,
							'content.photos.url': 1,
							imageUrl: { $first: '$content.photos.url' },
							provider: 1,
							'defaultCalendarDate.currency': 1,
						},
						limit,
						skip: page * limit,
					});
					this.logger.debug(`Fetched ${listingsPage.length} listings on page ${page}`);
					listingsPage.forEach((listing) => {
						const address = listing.content?.location?.address;
						const state =
							State.getStateByCodeAndCountry(
								address?.province?.toUpperCase(),
								address?.country?.toUpperCase(),
							)?.name || address?.province;
						const country =
							Country.getCountryByCode(address?.country?.toUpperCase())?.name || address?.country;
						let city = address?.city;
						if (city === 'New York') {
							city = 'New York City';
						}
						csvStream.write({
							hotel_id: listing.id.toString(),
							name: listing.content?.title || 'n/a',
							brand: listing.provider === 'stayapp' ? 'Stay' : _.capitalize(listing.provider),
							'address.addr1': address?.streetAddress,
							'address.city': city,
							'address.region': state,
							'address.country': country,
							latitude: listing.content?.location?.geoCode?.lat || listing.location?.[1],
							longitude: listing.content?.location?.geoCode?.lng || listing.location?.[0],
							'neighborhood[0]': city,
							'image[0].url': listing.content?.photos?.[0]?.url,
							'image[0].tag[0]': listing.content?.photos?.[0]?.url && 'Property Image',
							'image[1].url': listing.content?.photos?.[1]?.url,
							'image[1].tag[0]': listing.content?.photos?.[1]?.url && 'Property Image',
							'image[2].url': listing.content?.photos?.[2]?.url,
							'image[2].tag[0]': listing.content?.photos?.[2]?.url && 'Property Image',
							description: listing.content?.description?.slice(0, 5000) || 'n/a',
							base_price: `${listing.fromPrice || 0} ${listing.defaultCalendarDate?.currency || 'USD'}`,
							url: this.configService.get('CLIENT_URL') + `/property/${listing.id.toString()}`,
						});
					});
				}),
			),
		);

		this.logger.debug(`Done`);

		csvStream.end();
	}

	/**
	 * Synchronizes the Klaviyo feed by generating and uploading it.
	 * @returns A promise that resolves to an object containing the feed URL.
	 */
	@Cron(process.env.KLAVIYO_FEED_SYNC_SCHEDULE)
	async syncKlaviyoFeed() {
		const feed = await this.createKlaviyoFeed();
		await this.fileService.uploadFile(JSON.stringify(feed, null, 2), KLAVIYO_FEED_FILE, {
			contentType: 'application/json',
			acl: 'public-read',
		});
		const url = `${this.configService.get('STORAGE_ENDPOINT')}/${this.configService.get('BUCKET')}/${KLAVIYO_FEED_FILE}`;
		this.logger.log(url);
		return {
			url,
		};
	}

	/**
	 * Synchronizes the Meta feed by generating and uploading it.
	 * @returns A promise that resolves to an object containing the feed URL.
	 */
	@Cron(process.env.META_FEED_SYNC_SCHEDULE)
	async syncMetaFeed() {
		const feedStream = await this.createMetaFeed();
		await this.fileService.uploadFile(feedStream, META_FEED_FILE, {
			contentType: 'text/csv',
			acl: 'public-read',
		});
		const url = `${this.configService.get('STORAGE_ENDPOINT')}/${this.configService.get('BUCKET')}/${META_FEED_FILE}`;
		this.logger.log(url);
		return {
			url,
		};
	}
}
