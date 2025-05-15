import { AppLogger } from '@/app.logger';
import ErrorCodes from './error-codes.json';
import { HttpException } from '@nestjs/common';

export enum LogLevel {
	error = 'error',
	warn = 'warn',
	info = 'info',
	debug = 'debug',
	off = 'off',
}

/**
 * Custom error class for handling business logic exceptions.
 * Extends HttpException to provide standardized error handling
 * for business-specific error cases. Includes support for
 * error codes, custom messages, and additional metadata.
 * Used throughout the application for consistent error reporting.
 */
export class BusinessError extends HttpException {
	message: string;
	httpStatusCode = 400;
	errorCode: TErrorCode;
	context: { [key: string]: unknown };
	logLevel: LogLevel = LogLevel.warn;
	constructor(
		errorCode: TErrorCode,
		message?: string,
		context?: { [key: string]: unknown },
		httpStatusCode?: number,
		logLevel?: LogLevel,
	) {
		super(
			{
				statusCode: httpStatusCode || ErrorCodes[errorCode].httpStatusCode,
				timestamp: new Date().toISOString(),
				errorCode,
				message: message || ErrorCodes[errorCode].message,
				context,
			},
			httpStatusCode || ErrorCodes[errorCode].httpStatusCode,
		);
		this.message = message || ErrorCodes[errorCode].message;
		this.name = `${BusinessError.name}: ${errorCode}`;
		this.errorCode = errorCode;
		this.httpStatusCode = httpStatusCode || ErrorCodes[errorCode].httpStatusCode;
		this.context = context;
		this.logLevel = logLevel || (ErrorCodes[errorCode].logLevel as LogLevel);
		Error.captureStackTrace(this, this.constructor);
	}
}

const logger = new AppLogger('App');
process.on('unhandledRejection', function (reason) {
	if (reason instanceof BusinessError) {
		logger[reason.logLevel]({ ...reason.context, stack: reason.stack }, reason.message);
	} else {
		logger.error(reason);
	}
});

type TErrorCode = keyof typeof ErrorCodes;
