export const FETCHER_LOGGER_OPTIONS = 'FETCHER_LOGGER_OPTIONS';
export const S3_LOGGER_SERVICE = 'S3_LOGGER_SERVICE'; // Injection token for S3LoggerService
import { FetcherLoggerConfig, S3LoggerOptions } from '../interfaces/fetcher.interfaces';

// Default logger options
export const DEFAULT_LOGGER_CONFIG: Required<Omit<FetcherLoggerConfig, 's3'>> & {
	s3?: Partial<S3LoggerOptions>;
} = {
	enabled: true,
	logRequestHeaders: false,
	logRequestBody: false,
	logResponseHeaders: false,
	logResponseBody: false,
	// s3 defaults are handled in the module if s3 config is provided
};
