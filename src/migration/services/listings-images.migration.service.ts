import { AppLogger } from '@/app.logger';
import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { ListingService } from '@/inventory/listing/services/listing.service';
import { MongoId } from '@/core/types';
import { Listing } from '@/inventory/listing/listing.schema';
// import { wait } from '@/core/utils';
import Bottleneck from 'bottleneck';
import { Picture } from '@/picture/picture.schema';
import { PictureService } from '@/picture/picture.service';
import axios from 'axios';
import { uuid, wait } from '@/core/utils';
import { UploadOptions } from 'imagekit/dist/libs/interfaces';

const PARALLEL_BATCHES = 2;
const BATCH_SIZE = 1;
const MAX_CONCURRENT = 5;
const MAX_CONCURRENT_DOWNLOAD_UPLOAD = 5;
const MIN_TIME_DOWNLOAD_UPLOAD = 10 * 1000; // 10 seconds
const MAX_RETRIES = 10;
const MAX_DELAY = 10 * 60 * 1000; // 10 minutes

@Injectable()
export class ListingImagesMigrationService {
	readonly logger = new AppLogger(ListingImagesMigrationService.name);
	limitedDownloadImageBuffer: (url: string) => Promise<Buffer | null>;
	limitedUploadImage: (
		image: Buffer | string,
		name: string,
		folder?: string,
		options?: Partial<UploadOptions>,
	) => Promise<Picture>;
	constructor(
		@Inject(forwardRef(() => ListingService))
		private readonly listingService: ListingService,
		private readonly pictureService: PictureService,
	) {
		// wait(7000).then(() => this.migrate(null, false));
	}

	/**
	 * @param ids MongoId[]
	 * @param dry boolean
	 * @param log boolean
	 * @returns Promise<{total: number, migrated: number, error: number, errors: any[], dry: boolean}>
	 */
	async migrate(ids?: MongoId[], dry = true, log = true) {
		if (log) this.logger.debug('Started');

		let skip = 0;
		const report = {
			total: 0,
			migrated: 0,
			error: 0,
			errors: [],
			dry,
		};
		const listings = [];
		const limiter = new Bottleneck({ maxConcurrent: MAX_CONCURRENT });
		this.limitedDownloadImageBuffer = new Bottleneck({
			minTime: MIN_TIME_DOWNLOAD_UPLOAD,
			maxConcurrent: MAX_CONCURRENT_DOWNLOAD_UPLOAD,
		}).wrap(this.downloadImageBuffer.bind(this));
		this.limitedUploadImage = new Bottleneck({ maxConcurrent: MAX_CONCURRENT_DOWNLOAD_UPLOAD }).wrap(
			this.pictureService.upload.bind(this.pictureService),
		);
		const where = ids ? { _id: { $in: ids } } : { provider: 'stayapp' };
		const total = await this.listingService.count(where);
		if (log) this.logger.debug({ total }, 'Total');
		do {
			const promises = [];
			for (let i = 0; i < PARALLEL_BATCHES; i++) {
				promises.push(this.runBatch(listings, where, skip, limiter, dry, report, total, log));
				skip += BATCH_SIZE;
				if (skip >= total) break;
			}
			await Promise.all(promises);
			if (skip >= total) break;
		} while (true);

		if (log) this.logger.log(report, 'Report');
		return report;
	}

	/**
	 * @param listings any[]
	 * @param where {_id: {$in: MongoId[]}} | {_id?: undefined}
	 * @param skip number
	 * @param limiter Bottleneck
	 * @param dry boolean
	 * @param report {total: number, migrated: number, error: number, errors: any[], dry: boolean}
	 * @param total number
	 * @param log boolean
	 * @returns Promise<{listings: any[], skip: number}>
	 */
	private async runBatch(
		listings: any[],
		where: { _id: { $in: MongoId[] } } | { _id?: undefined },
		skip: number,
		limiter: Bottleneck,
		dry: boolean,
		report: {
			total: number;
			migrated: number;
			error: number;
			errors: any[];
			dry: boolean;
		},
		total: number,
		log = true,
	) {
		listings = await this.listingService.find(where, {
			limit: BATCH_SIZE,
			skip,
			fields: ['_id', 'content.photos', 'images'],
		});

		if (log) this.logger.debug({ listings: listings.length }, 'Listings');

		await Promise.all(
			listings.map(
				limiter.wrap(async (listing) => {
					try {
						const images = await this.generateImages(listing, dry);

						if (!dry) await this.listingService.updateOne({ _id: listing._id }, { $set: { images } });

						report.migrated++;
					} catch (error) {
						this.logger.error(error, 'Error');
						report.error++;
						report.errors.push({ _id: listing._id, error: error.message });
					}
				}),
			),
		);

		if (log)
			this.logger.debug(
				{ total, migrated: report.migrated, done: Math.round((report.migrated * 10000) / total) / 100 + '%' },
				'Progress',
			);
		return { listings, skip };
	}

	/**
	 * @param url string
	 * @param tryDifferentUrl boolean
	 * @param retry number
	 * @returns Promise<Buffer | null>
	 */
	async downloadImageBuffer(url: string, tryDifferentUrl = true, retry = MAX_RETRIES) {
		url = url.replace('https://assets.stayapp.co', 'https://assets.staywithstay.com');
		url = url.replace('https://assets.staging.stayapp.co', 'https://assets-staging.staywithstay.com');
		url = url.replace('https://assets-staging.stayapp.co', 'https://assets-staging.staywithstay.com');

		try {
			this.logger.debug({ url }, 'Downloading image');
			const imageResponse = await axios.get(url, {
				responseType: 'arraybuffer',
			});
			return imageResponse?.data;

			// eslint-disable-next-line @typescript-eslint/no-unused-vars
		} catch (error) {
			if (tryDifferentUrl) {
				const stagingUrl = 'https://assets-staging.staywithstay.com';
				const productionUrl = 'https://assets.staywithstay.com';
				if (url.includes(stagingUrl)) {
					url = url.replace(stagingUrl, productionUrl);
					return this.downloadImageBuffer(url, false);
				} else if (url.includes(productionUrl)) {
					url = url.replace(productionUrl, stagingUrl);
					return this.downloadImageBuffer(url, false);
				}
			}
			this.logger.warn(`Error downloading image: ${url}`);
			if (retry > 0) {
				const waitTime = Math.floor(MAX_DELAY / retry);
				this.logger.debug({ waitTime }, `Waiting ${waitTime}ms before retrying`);
				await wait(waitTime);
				return this.downloadImageBuffer(url, true, retry - 1);
			}
			return null;
		}
	}

	/**
	 * @param listing Listing
	 * @param dry boolean
	 * @returns Promise<Picture[]>
	 */
	async generateImages(listing: Listing, dry = true) {
		const photos = listing.content.photos || [];
		const images = listing.images || [];
		const newImages: Picture[] = [];

		await Promise.all(
			photos.map(async (photo) => {
				if (!photo.url) {
					this.logger.warn({ photo }, 'Photo URL not found');
					return;
				}
				const alreadyMigrated = images.find(
					(image) =>
						(image.oldRecId &&
							(image.oldRecId === photo.photoId?.toString() ||
								image.oldRecId === photo.oldRecId?.toString() ||
								image.oldRecId === photo.oldPhotoId?.toString())) ||
						image.originalUrl === photo.url,
				);
				if (alreadyMigrated) {
					newImages.push(new Picture(alreadyMigrated));
					return;
				}
				const imageBuffer = (await this.limitedDownloadImageBuffer(photo.url)) as Buffer;
				if (!imageBuffer) {
					this.logger.warn({ photo }, 'Image buffer not found');
					return;
				}
				const image = dry
					? new Picture({})
					: await this.limitedUploadImage(
							imageBuffer,
							photo.title ||
								photo.photoId?.toString() ||
								photo.oldRecId?.toString() ||
								photo.oldPhotoId?.toString() ||
								uuid(),
							'listings',
						);
				image.oldRecId =
					photo.photoId?.toString() || photo.oldRecId?.toString() || photo.oldPhotoId?.toString();
				image.originalUrl = photo.url;
				newImages.push(image);
			}),
		);

		for (const image of images) {
			if (!image.url) {
				this.logger.warn({ image }, 'Image URL not found');
				continue;
			}
			if (image.oldRecId) {
				const oldPhoto = photos.find(
					(photo) =>
						image.oldRecId === photo.photoId?.toString() ||
						image.oldRecId === photo.oldRecId?.toString() ||
						image.oldRecId === photo.oldPhotoId?.toString(),
				);
				if (!oldPhoto) {
					this.logger.warn({ image }, 'Old photo not found. Removing image');
					continue;
				}
			}
			const imageInNewImages = newImages.find(
				(newImage) => newImage.url === image.url || newImage._id?.toString() === image._id?.toString(),
			);
			if (!imageInNewImages) {
				newImages.push(image);
			}
		}

		const sortedNewImages = [];

		for (const image of images) {
			const imageInNewImages = newImages.find(
				(newImage) => newImage.url === image.url || newImage._id?.toString() === image._id?.toString(),
			);
			if (imageInNewImages) {
				sortedNewImages.push(imageInNewImages);
			}
		}
		for (const image of newImages) {
			if (!image._id || !sortedNewImages.find((i) => i._id?.toString() === image._id?.toString())) {
				sortedNewImages.push(image);
			}
		}

		return sortedNewImages;
	}
}
