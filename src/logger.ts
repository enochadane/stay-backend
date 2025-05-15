import { Request, Response } from 'express';
import { LoggerModule } from 'nestjs-pino';
import { stdSerializers } from 'pino';
import { RequestNamespace } from './middlewares/req-log.middleware';

export const NestLoggerModule = LoggerModule.forRoot({
	pinoHttp: {
		genReqId: function (req: Request, res: Response) {
			if (req.id) return req.id || req.get('X-Request-Id');
			let id = req.get('X-Request-Id');
			if (id) return id;

			id = RequestNamespace.get('REQUEST_ID');
			res.header('X-Request-Id', id);
			return id;
		},
		serializers: {
			// req: stdSerializers.wrapRequestSerializer((req) => null),
			res: stdSerializers.wrapResponseSerializer((res) => ({
				headers: res.headers,
				raw: res.raw,
				statusCode: res.statusCode,
			})),
		},
		// wrapSerializers: true,
		level: 'debug',
		autoLogging: {},
		quietReqLogger: true,
		transport: {
			targets: [{ level: 'debug', target: 'pino-pretty', options: { singleLine: true, colorize: true } }],
		},
	},
});
