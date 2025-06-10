import { DynamicModule, Global, Module, Provider, Logger } from '@nestjs/common';
import { HttpService as NestHttpService } from '@nestjs/axios'; // Alias to avoid name clash
import axios, { AxiosInstance } from 'axios';
import { FetcherService } from './services/fetcher.service';
import { S3LoggerService } from './services/s3-logger.service';
import {
	FetcherOptions,
	FetcherLoggerConfig,
	DEFAULT_LOGGER_CONFIG,
	S3LoggerOptions,
} from './interfaces/fetcher.interfaces';
import { FETCHER_LOGGER_OPTIONS, S3_LOGGER_SERVICE } from './constants/constant';
import {
	createRequestLoggingInterceptor,
	createResponseLoggingInterceptor,
	createErrorLoggingInterceptor,
} from './interceptors/logging.interceptors';

@Global()
@Module({})
export class FetcherModule {
	static register(options?: FetcherOptions): DynamicModule {
		// Merge provided logger options with defaults
		const consoleLoggerPart = {
			enabled: options?.logger?.enabled ?? DEFAULT_LOGGER_CONFIG.enabled,
			logRequestHeaders: options?.logger?.logRequestHeaders ?? DEFAULT_LOGGER_CONFIG.logRequestHeaders,
			logRequestBody: options?.logger?.logRequestBody ?? DEFAULT_LOGGER_CONFIG.logRequestBody,
			logResponseHeaders: options?.logger?.logResponseHeaders ?? DEFAULT_LOGGER_CONFIG.logResponseHeaders,
			logResponseBody: options?.logger?.logResponseBody ?? DEFAULT_LOGGER_CONFIG.logResponseBody,
		};

		const s3LoggerPart = options?.logger?.s3
			? {
					enabled: options.logger.s3.enabled ?? false,
					bucket: options.logger.s3.bucket,
					endpoint: options.logger.s3.endpoint,
					accessKeyId: options.logger.s3.accessKeyId,
					secretAccessKey: options.logger.s3.secretAccessKey,
					region: options.logger.s3.region,
					pathPrefix: options.logger.s3.pathPrefix || 'fetcher-logs/',
				}
			: undefined;

		const mergedLoggerConfig: Required<FetcherLoggerConfig> = {
			...consoleLoggerPart,
			s3: s3LoggerPart as S3LoggerOptions | undefined, // Cast because it could be undefined
		};

		const loggerOptionsProvider: Provider = {
			provide: FETCHER_LOGGER_OPTIONS,
			useValue: mergedLoggerConfig,
		};

		const s3LoggerServiceProvider: Provider = {
			provide: S3_LOGGER_SERVICE, // Use the constant for the token
			useClass: S3LoggerService, // S3LoggerService will inject CUSTOM_FETCHER_LOGGER_OPTIONS
		};

		const httpServiceProvider: Provider = {
			provide: NestHttpService,
			useFactory: (
				// Parameter 1: Injected via CUSTOM_FETCHER_LOGGER_OPTIONS token
				config: Required<FetcherLoggerConfig>,
				// Parameter 2: Injected via S3_LOGGER_SERVICE token.
				// The @Inject decorator is removed. NestJS resolves by type S3LoggerService
				// and its position matching S3_LOGGER_SERVICE in the inject array.
				s3LoggerService: S3LoggerService,
			) => {
				const nestLogger = new Logger('CustomFetcherAxios');
				const axiosInstance: AxiosInstance = axios.create(options?.axiosConfig || {});

				axiosInstance.interceptors.request.use(
					createRequestLoggingInterceptor(config, nestLogger, s3LoggerService),
					(error) => createErrorLoggingInterceptor(config, nestLogger, s3LoggerService)(error),
				);
				axiosInstance.interceptors.response.use(
					createResponseLoggingInterceptor(config, nestLogger, s3LoggerService),
					createErrorLoggingInterceptor(config, nestLogger, s3LoggerService),
				);

				return new NestHttpService(axiosInstance);
			},
			inject: [FETCHER_LOGGER_OPTIONS, S3_LOGGER_SERVICE],
		};

		const providers: Provider[] = [
			loggerOptionsProvider,
			s3LoggerServiceProvider, // Provide S3LoggerService so it can be injected
			httpServiceProvider,
			FetcherService,
			Logger, // General NestJS Logger
		];

		// If S3 is not configured/enabled, S3LoggerService might not be fully useful,
		// but we provide it anyway and let it handle its state.

		return {
			module: FetcherModule,
			providers: providers,
			exports: [
				FetcherService,
				NestHttpService, // Re-export the configured HttpService
				S3_LOGGER_SERVICE, // Export S3LoggerService if direct access is needed
			],
		};
	}
}
