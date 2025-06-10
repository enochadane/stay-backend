// cspell:words coliving diggs digitalocean junehomes
import { forwardRef, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { JuneHomesService } from './services/june-homes.service';
import { JuneHomesController } from './controllers/june-homes.controller';
import { JuneHomesFeedParserService } from './services/june-homes-feed-parser.service';
import { JuneHomesCronService } from './services/june-homes-cron.service';
import { Joi } from '@/core/joi';
import { FetcherModule } from '../../../fetcher/fetcher.module';
import { ListingCalendarService } from '@/inventory/listing/services/listing-calendar.service';
import { ListingModule } from '@/inventory/listing/listing.module';
import { Listing, ListingSchema } from '@/inventory/listing/listing.schema';
import { MongooseModule } from '@nestjs/mongoose';
import { MigrationModule } from '@/migration/migration.module';
import { JuneHomesApiService } from './services/june-homes-api.service';
import { HttpModule } from '@nestjs/axios';
import { UserModule } from '@/user/user.module';

@Module({
	imports: [
		forwardRef(() => ListingModule),
		forwardRef(() => UserModule),
		forwardRef(() => MigrationModule),
		ScheduleModule.forRoot(),
		MongooseModule.forFeature([{ name: Listing.name, schema: ListingSchema }]),

		HttpModule.register({
			// Configure HttpModule if needed (e.g., timeout)
			timeout: 10000, // 10 seconds timeout
			maxRedirects: 5,
		}),

		FetcherModule.register({
			logger: {
				enabled: true, // Console logging
				logRequestHeaders: true,
				logRequestBody: true,
				logResponseHeaders: true,
				logResponseBody: true,
				s3: {
					// S3 logging configuration
					enabled: true, // Enable S3 logging
					bucket: process.env.STORAGE_BUCKET,
					endpoint: process.env.STORAGE_ENDPOINT, // e.g., https://nyc3.digitaloceanspaces.com
					accessKeyId: process.env.STORAGE_ACCESS_KEY_ID,
					secretAccessKey: process.env.STORAGE_SECRET_ACCESS_KEY,
					region: process.env.STORAGE_REGION, // e.g., 'nyc3' for DO, or 'us-east-1' for AWS
					pathPrefix: 'june-homes',
				},
			},
			axiosConfig: {
				baseURL: process.env.JUNE_HOME_LEAD_API_URL,
				timeout: 5000,
			},
		}),
		ConfigModule.forRoot({
			isGlobal: true,
			validationSchema: Joi.object({
				JUNE_HOMES_API_KEY: Joi.string().required(),
				JUNE_HOMES_COLIVING_FEED_URL: Joi.string().required(),
				JUNE_HOME_LEAD_API_URL: Joi.string().required(),
				STORAGE_ENDPOINT: Joi.string().required(),
				STORAGE_BUCKET: Joi.string().required(),
				STORAGE_REGION: Joi.string().default('tor1'),
				STORAGE_ACCESS_KEY_ID: Joi.string().required(),
				STORAGE_SECRET_ACCESS_KEY: Joi.string().required(),
			}),
		}),
	],
	controllers: [JuneHomesController],
	providers: [
		JuneHomesService,
		JuneHomesFeedParserService,
		JuneHomesCronService,
		ListingCalendarService,
		JuneHomesApiService,
	],
	exports: [JuneHomesService, JuneHomesCronService, JuneHomesFeedParserService],
})
export class JuneHomesModule {}
