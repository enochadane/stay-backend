import { AxiosRequestConfig, InternalAxiosRequestConfig, RawAxiosRequestHeaders } from 'axios'; // Import RawAxiosRequestHeaders

/**
 * Configuration for S3 logging.
 */
export interface S3LoggerOptions {
	/**
	 * Enable or disable S3 logging.
	 * @default false
	 */
	enabled?: boolean;
	/**
	 * S3 bucket name.
	 */
	bucket: string;
	/**
	 * S3-compatible endpoint (e.g., 'nyc3.digitaloceanspaces.com').
	 */
	endpoint: string;
	/**
	 * S3 access key ID.
	 */
	accessKeyId: string;
	/**
	 * S3 secret access key.
	 */
	secretAccessKey: string;
	/**
	 * S3 region (e.g., 'us-east-1').
	 */
	region: string; // Required for AWS SDK v3 S3Client
	/**
	 * Optional prefix for S3 log objects.
	 * @example 'logs/my-app/'
	 * @default 'fetcher-logs/'
	 */
	pathPrefix?: string;

	logRequestBody?: boolean;
	logRequestHeaders?: boolean;

	logResponseHeaders?: boolean;
	logResponseBody?: boolean;
}

/**
 * Configuration options for the logger within the CustomFetcher.
 */
export interface FetcherLoggerConfig {
	/**
	 * Enable or disable console logging.
	 * @default true
	 */
	enabled?: boolean;
	/**
	 * Log request headers to console.
	 * @default false
	 */
	logRequestHeaders?: boolean;
	/**
	 * Log request body to console.
	 * @default false
	 */
	logRequestBody?: boolean;
	/**
	 * Log response headers to console.
	 * @default false
	 */
	logResponseHeaders?: boolean;
	/**
	 * Log response body to console.
	 * @default false
	 */
	logResponseBody?: boolean;
	/**
	 * Configuration for S3 logging.
	 */
	s3?: S3LoggerOptions;
}

/**
 * Overall configuration options for the CustomFetcherModule.
 */
export interface FetcherOptions {
	/**
	 * Logger configuration (console and S3).
	 */
	logger?: FetcherLoggerConfig;
	/**
	 * Default Axios request configuration for the HttpService instance.
	 */
	axiosConfig?: AxiosRequestConfig;
}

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

// Custom AxiosRequestConfig to include our internal _requestId
export interface CustomAxiosRequestConfig extends AxiosRequestConfig {
	_requestId?: string;
	headers?: RawAxiosRequestHeaders; // Ensure headers is correctly typed
}

// Define a type that includes _requestId on top of InternalAxiosRequestConfig
// This is used internally by the interceptors to pass the requestId.
export interface ExtendedInternalAxiosRequestConfig extends InternalAxiosRequestConfig {
	_requestId?: string;
}
