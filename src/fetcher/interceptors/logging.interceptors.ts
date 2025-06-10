import { Logger as NestLogger } from '@nestjs/common'; // Renamed to avoid conflict
import { AxiosResponse, AxiosError, AxiosHeaders, InternalAxiosRequestConfig } from 'axios';
import { v4 as uuidv4 } from 'uuid'; // For generating unique request IDs
import {
	FetcherLoggerConfig,
	CustomAxiosRequestConfig,
	ExtendedInternalAxiosRequestConfig,
} from '../interfaces/fetcher.interfaces';
import { S3LoggerService } from '../services/s3-logger.service';

function safeStringify(obj: any, fallback = '[Could not stringify object]'): string {
	try {
		return typeof obj === 'string' ? obj : JSON.stringify(obj, null, 2);
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
	} catch (_err) {
		return fallback;
	}
}

/**
 * Creates an Axios request interceptor for logging (console and S3).
 */
/**
 * Creates an Axios request interceptor for logging (console and S3).
 */
export function createRequestLoggingInterceptor(
	loggerConfig: Required<FetcherLoggerConfig>,
	nestLogger: NestLogger,
	s3LoggerService?: S3LoggerService,
) {
	return (config: InternalAxiosRequestConfig): InternalAxiosRequestConfig | Promise<InternalAxiosRequestConfig> => {
		const extendedConfig = config as ExtendedInternalAxiosRequestConfig;

		// Retrieve or generate requestId. AxiosHeaders.get returns string | null | undefined.
		const existingRequestId =
			config.headers && typeof config.headers.get === 'function' ? config.headers.get('x-request-id') : undefined;
		const requestId =
			extendedConfig._requestId ||
			(typeof existingRequestId === 'string' ? existingRequestId : undefined) ||
			uuidv4();

		extendedConfig._requestId = requestId;

		// config.headers is guaranteed to be an AxiosHeaders instance by Axios for InternalAxiosRequestConfig
		config.headers.set('x-request-id', requestId);

		// Console Logging
		if (loggerConfig.enabled) {
			let logMessage = `[Request ID: ${requestId}] ${config.method?.toUpperCase()} ${config.url}`;

			if (loggerConfig.logRequestHeaders) {
				logMessage += `\nHeaders: ${safeStringify(config.headers)}`; // AxiosHeaders will be handled by safeStringify
			}
			if (loggerConfig.logRequestBody && config.data) {
				logMessage += `\nBody: ${safeStringify(config.data)}`;
			}
			nestLogger.log(logMessage, 'CustomFetcher');
		}

		// S3 Logging
		if (s3LoggerService?.isS3LoggingEnabled()) {
			const s3LogData: Record<string, any> = {
				method: config.method?.toUpperCase(),
				url: config.url,
				baseURL: config.baseURL,
				params: config.params,
			};
			if (loggerConfig.s3?.logRequestHeaders ?? loggerConfig.logRequestHeaders) {
				s3LogData.headers = (config.headers as AxiosHeaders).toJSON(); // Send plain object
			}
			if ((loggerConfig.s3?.logRequestBody ?? loggerConfig.logRequestBody) && config.data) {
				s3LogData.body = config.data;
			}
			s3LoggerService
				.uploadLog(requestId, 'request', s3LogData)
				.catch((err) =>
					nestLogger.error(
						`S3 request log upload failed for ID ${requestId}: ${err.message}`,
						err.stack,
						'CustomFetcher-S3',
					),
				);
		}
		return config; // Return InternalAxiosRequestConfig
	};
}

/**
 * Creates an Axios response interceptor for logging (console and S3).
 */
export function createResponseLoggingInterceptor(
	loggerConfig: Required<FetcherLoggerConfig>,
	nestLogger: NestLogger,
	s3LoggerService?: S3LoggerService,
) {
	return (response: AxiosResponse): AxiosResponse | Promise<AxiosResponse> => {
		const config = response.config as CustomAxiosRequestConfig;
		const requestId = config._requestId || (config.headers?.['x-request-id'] as string) || 'unknown-request-id';

		// Console Logging
		if (loggerConfig.enabled) {
			const { status, statusText, headers, data } = response;
			const requestUrl = config.url;
			const requestMethod = config.method?.toUpperCase();
			let logMessage = `[Response ID: ${requestId}] ${requestMethod} ${requestUrl} - ${status} ${statusText}`;

			if (loggerConfig.logResponseHeaders) {
				logMessage += `\nHeaders: ${safeStringify(headers)}`;
			}
			if (loggerConfig.logResponseBody && data) {
				logMessage += `\nBody: ${safeStringify(data)}`;
			}
			nestLogger.log(logMessage, 'CustomFetcher');
		}

		// S3 Logging
		if (s3LoggerService?.isS3LoggingEnabled()) {
			const s3LogData: Record<string, any> = {
				requestMethod: config.method?.toUpperCase(),
				requestUrl: config.url,
				status: response.status,
				statusText: response.statusText,
			};
			if (loggerConfig.s3?.logResponseHeaders ?? loggerConfig.logResponseHeaders) {
				s3LogData.headers = response.headers;
			}
			if ((loggerConfig.s3?.logResponseBody ?? loggerConfig.logResponseBody) && response.data) {
				s3LogData.body = response.data;
			}
			// Fire and forget S3 upload
			s3LoggerService
				.uploadLog(requestId, 'response', s3LogData)
				.catch((err) =>
					nestLogger.error(
						`S3 response log upload failed for ID ${requestId}: ${err.message}`,
						err.stack,
						'CustomFetcher-S3',
					),
				);
		}
		return response;
	};
}

/**
 * Creates an Axios error interceptor for logging (console and S3).
 */
export function createErrorLoggingInterceptor(
	loggerConfig: Required<FetcherLoggerConfig>,
	nestLogger: NestLogger,
	s3LoggerService?: S3LoggerService,
) {
	return (error: AxiosError): Promise<AxiosError> => {
		const config = error.config as CustomAxiosRequestConfig;
		const requestId = config?._requestId || (config?.headers?.['x-request-id'] as string) || 'unknown-request-id';

		// Console Logging
		if (loggerConfig.enabled) {
			let logMessage = `[Error ID: ${requestId}]`;
			if (config) {
				logMessage += ` ${config.method?.toUpperCase()} ${config.url}`;
			}
			if (error.response) {
				logMessage += ` - Status: ${error.response.status} ${error.response.statusText}`;
				if (loggerConfig.logResponseHeaders) {
					logMessage += `\nResponse Headers: ${safeStringify(error.response.headers)}`;
				}
				if (loggerConfig.logResponseBody && error.response.data) {
					logMessage += `\nResponse Body: ${safeStringify(error.response.data)}`;
				}
			} else if (error.request) {
				logMessage += ` - No response received. Request made.`;
			} else {
				logMessage += ` - Error setting up request: ${error.message}`;
			}
			if (config && loggerConfig.logRequestHeaders) {
				logMessage += `\nRequest Headers: ${safeStringify(config.headers)}`;
			}
			if (config && config.data && loggerConfig.logRequestBody) {
				logMessage += `\nRequest Body: ${safeStringify(config.data)}`;
			}
			nestLogger.error(logMessage, error.stack, 'CustomFetcher');
		}

		// S3 Logging
		if (s3LoggerService?.isS3LoggingEnabled()) {
			const s3LogData: Record<string, any> = {
				message: error.message,
				stack: error.stack,
				code: error.code,
			};
			if (config) {
				s3LogData.requestMethod = config.method?.toUpperCase();
				s3LogData.requestUrl = config.url;
				if (loggerConfig.s3?.logRequestHeaders ?? loggerConfig.logRequestHeaders) {
					s3LogData.requestHeaders = config.headers;
				}
				if ((loggerConfig.s3?.logRequestBody ?? loggerConfig.logRequestBody) && config.data) {
					s3LogData.requestBody = config.data;
				}
			}
			if (error.response) {
				s3LogData.responseStatus = error.response.status;
				s3LogData.responseStatusText = error.response.statusText;
				if (loggerConfig.s3?.logResponseHeaders ?? loggerConfig.logResponseHeaders) {
					s3LogData.responseHeaders = error.response.headers;
				}
				if ((loggerConfig.s3?.logResponseBody ?? loggerConfig.logResponseBody) && error.response.data) {
					s3LogData.responseBody = error.response.data;
				}
			}
			// Fire and forget S3 upload
			s3LoggerService
				.uploadLog(requestId, 'error', s3LogData)
				.catch((err) =>
					nestLogger.error(
						`S3 error log upload failed for ID ${requestId}: ${err.message}`,
						err.stack,
						'CustomFetcher-S3',
					),
				);
		}
		return Promise.reject(error);
	};
}
