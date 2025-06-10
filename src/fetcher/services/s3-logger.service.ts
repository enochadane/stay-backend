import { Inject, Injectable, Logger } from '@nestjs/common';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { FetcherLoggerConfig, S3LoggerOptions } from '../interfaces/fetcher.interfaces';
import { FETCHER_LOGGER_OPTIONS } from '../constants/constant';

@Injectable()
export class S3LoggerService {
	private readonly s3Client?: S3Client;
	private readonly s3Options?: S3LoggerOptions;
	private readonly logger = new Logger(S3LoggerService.name);

	constructor(
		@Inject(FETCHER_LOGGER_OPTIONS)
		private readonly loggerConfig: Required<FetcherLoggerConfig>,
	) {
		if (this.loggerConfig.s3?.enabled && this.loggerConfig.s3.bucket) {
			this.s3Options = {
				...this.loggerConfig.s3,
				pathPrefix: this.loggerConfig.s3.pathPrefix || 'fetcher-logs/',
			};
			try {
				this.s3Client = new S3Client({
					endpoint: this.s3Options.endpoint,
					region: this.s3Options.region,
					credentials: {
						accessKeyId: this.s3Options.accessKeyId,
						secretAccessKey: this.s3Options.secretAccessKey,
					},
					forcePathStyle: true,
				});
				this.logger.log('S3LoggerService initialized and S3 client configured.');
			} catch (error) {
				this.logger.error('Failed to initialize S3Client for S3LoggerService', error.stack);
				this.s3Client = undefined; // Ensure client is not used if init fails
			}
		} else {
			this.logger.log('S3LoggerService: S3 logging is disabled or not fully configured.');
		}
	}

	async uploadLog(
		requestId: string,
		logType: 'request' | 'response' | 'error',
		logData: Record<string, any>,
	): Promise<void> {
		if (!this.s3Client || !this.s3Options?.enabled || !this.s3Options.bucket) {
			// S3 logging not enabled or client not initialized
			return;
		}

		const timestamp = new Date().toISOString();
		const key = `${this.s3Options.pathPrefix}${logType}/${requestId}/${timestamp}-${logType}.json`;

		const logPayload = {
			requestId,
			timestamp,
			type: logType,
			...logData,
		};

		try {
			const command = new PutObjectCommand({
				Bucket: this.s3Options.bucket,
				Key: key,
				Body: JSON.stringify(logPayload, null, 2),
				ContentType: 'application/json',
			});
			await this.s3Client.send(command);
			this.logger.log(`Successfully uploaded log to S3: ${key}`);
		} catch (error) {
			this.logger.error(`Failed to upload log to S3 (${key}): ${error.message}`, error.stack);
		}
	}

	isS3LoggingEnabled(): boolean {
		return !!(this.s3Client && this.s3Options?.enabled);
	}
}
