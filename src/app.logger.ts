import { ConsoleLogger, LoggerService } from '@nestjs/common';
import { RequestNamespace } from './middlewares/req-log.middleware';
import { LogLayer, LogLevel } from 'loglayer';
import { PinoTransport } from '@loglayer/transport-pino';
import { redactionPlugin } from '@loglayer/plugin-redaction';
import { pino } from 'pino';
import { DataDogTransport } from '@loglayer/transport-datadog';
import { serializeError } from 'serialize-error';
import os from 'os';

const hostname = os.hostname();

export const newLogger = new LogLayer({
	errorSerializer: serializeError,
	transport: [
		...(process.env.DATADOG_API_KEY
			? [
					new DataDogTransport({
						options: {
							ddClientConf: {
								authMethods: {
									apiKeyAuth: process.env.DATADOG_API_KEY,
								},
							},
							ddServerConf: {
								site: process.env.DATADOG_SERVER_SITE || 'datadoghq.com',
							},
							onDebug: (msg) => {
								console.log(msg);
							},
							onError: (err, logs) => {
								console.error(err, logs);
							},
							ddtags: `appname:stayapp,env:${process.env.ENVIRONMENT},hostname:${hostname}`,
						},
					}),
				]
			: []),
		new PinoTransport({
			logger: pino({
				level: 'debug',
				transport: {
					targets: [{ level: 'debug', target: 'pino-pretty', options: { singleLine: true, colorize: true } }],
				},
			}),
		}),
	],
	// Plugins modify log data before it's shipped to your logging library.
	plugins: [
		redactionPlugin({
			paths: ['password'],
			censor: '[REDACTED]',
		}),
	],
	// Put context data in a specific field (default is flattened)
	contextFieldName: 'context',
	// Put metadata in a specific field (default is flattened)
	metadataFieldName: 'metadata',
});

/**
 * Custom logger class extending NestJS ConsoleLogger.
 * Provides enhanced logging capabilities with support for
 * structured logging, log levels, and context tracking.
 * Implements LoggerService interface for seamless integration
 * with NestJS logging system while adding custom formatting
 * and log management features.
 */
export class AppLogger extends ConsoleLogger implements LoggerService {
	constructor(context: string) {
		super(context);
	}

	getRequestId() {
		const reqId = RequestNamespace.get('REQUEST_ID');
		return reqId;
	}

	getFunctionNameFromStack(stack: string): string {
		const stackLines = stack.split('\n');
		// Skip first line (Error message) and second line (current function)
		for (let i = 3; i < stackLines.length; i++) {
			const line = stackLines[i].trim();
			// Match function name pattern: "at functionName ("
			const match = line.match(/at\s+([^(\s]+)\s*\(/);
			if (match && match[1]) {
				return match[1];
			}
		}
		return 'unknown';
	}

	customLog(message: unknown, level: LogLevel, context?: unknown, ...rest: unknown[]): void {
		let log: any = newLogger.child();

		if (process.env.DATADOG_API_KEY) {
			log = log.withContext({
				appname: 'stayapp',
				env: process.env.ENVIRONMENT,
				hostname: hostname,
				context: this.context,
			});
			if (typeof message === 'object') {
				log = log.withMetadata(message);
				return log[level](context as string);
			}
			return log[level](message as string);
		}

		if (typeof message === 'object' && !(message instanceof Error)) {
			message = JSON.stringify(message, null, 2);
		}

		if (typeof context === 'string') {
			log = log.withPrefix(context as string);
		} else if (context) {
			log = log.withContext(context);
		} else {
			log = log.withPrefix(this.context);
		}

		if (message instanceof Error) {
			log = log.withError(message);
		}

		if (rest.length > 0) {
			log = log.withMetadata(rest);
		}

		return log[level](message as string);
	}

	log(message: unknown, context?: unknown, ...rest: unknown[]): void {
		return this.customLog(message, LogLevel.info, context, ...rest);
	}

	debug(message: unknown, context?: unknown, ...rest: unknown[]): void {
		return this.customLog(message, LogLevel.debug, context, ...rest);
	}

	warn(message: unknown, context?: unknown, ...rest: unknown[]): void {
		return this.customLog(message, LogLevel.warn, context, ...rest);
	}

	error(message: unknown, context?: unknown, ...rest: unknown[]): void {
		return this.customLog(message, LogLevel.error, context, ...rest);
	}
}
