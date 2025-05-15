import { AppLogger } from '@/app.logger';
import { ObjectCannedACL, PutObjectCommandInput, S3 } from '@aws-sdk/client-s3';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Service class for managing file operations.
 * Provides functionality for interacting with AWS S3
 * or compatible object storage services. Handles file
 * uploads with configurable options like content type,
 * encoding, and access control. Manages storage
 * credentials and bucket configuration while providing
 * a clean interface for file operations.
 */
@Injectable()
export class FileService {
	private readonly logger = new AppLogger(FileService.name);
	s3: S3;
	bucket: string;
	constructor(private readonly configService: ConfigService) {
		this.s3 = new S3({
			endpoint: this.configService.get('STORAGE_ENDPOINT'),
			credentials: {
				accessKeyId: this.configService.get('STORAGE_ACCESS_KEY_ID'),
				secretAccessKey: this.configService.get('STORAGE_SECRET_ACCESS_KEY'),
			},
			region: 'nyc3',
		});
		this.bucket = this.configService.get('BUCKET');
	}

	/**
	 * Uploads a file to the configured S3 bucket.
	 * @param file - The file content to upload.
	 * @param key - The key (path) to store the file at.
	 * @param options - Optional parameters for the upload.
	 * @returns A promise that resolves when the upload is complete.
	 */
	async uploadFile(
		file: PutObjectCommandInput['Body'],
		key: string,
		options?: { contentType?: string; contentEncoding?: string; contentLength?: number; acl?: ObjectCannedACL },
	): Promise<void> {
		this.logger.debug(`Uploading file at: ${key}`);
		await new Promise((resolve, reject) =>
			this.s3.putObject(
				{
					Bucket: this.bucket,
					Key: key,
					Body: file,
					ContentType: options?.contentType,
					ContentEncoding: options?.contentEncoding,
					ContentLength: options?.contentLength,
					ACL: options?.acl,
				},
				(err, data) => (err ? reject(err) : resolve(data)),
			),
		);
	}
}
