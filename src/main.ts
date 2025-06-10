import { config } from 'dotenv';
config({ path: '.env' });
config({ path: `.env.${process.env.APP_ENV}` });

// IMPORTANT: Make sure to import `instrument.ts` at the top of your file.
// If you're using CommonJS (CJS) syntax, use `require("./instrument.ts");`
import './instrument';

import { NestFactory, Reflector } from '@nestjs/core';
import { AppModule } from './app.module';
import { ClassSerializerInterceptor, ValidationPipe } from '@nestjs/common';
import { ParseJsonPipe } from '@/core/pipes/parse-json.pipe';
import { setupSwagger } from './swagger';
import { JoiValidationPipe } from './core/pipes/joi-validation.pipe';
import { ErrorsInterceptor } from './core/interceptors/errors.interceptor';
import { BusinessError } from './common/business-error';
import rawBodyMiddleware from './middlewares/raw-body.middleware';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppLogger } from './app.logger';

async function bootstrap() {
	const logger = new AppLogger('bootstrap');
	const app = await NestFactory.create<NestExpressApplication>(AppModule, {
		logger,
		bufferLogs: false,
		autoFlushLogs: true,
	});
	app.set('query parser', 'extended');
	const globalPrefix = 'api/v4';
	app.use(rawBodyMiddleware());
	app.setGlobalPrefix(globalPrefix);
	const port = process.env.PORT || 3000;
	app.useGlobalPipes(
		new ParseJsonPipe(),
		new ValidationPipe({
			transform: true,
			transformOptions: { enableImplicitConversion: true },
			whitelist: true,
			skipNullProperties: false,
			forbidNonWhitelisted: true,
			exceptionFactory: (errors) => {
				const getConstraints = (validations, constraints = {}, property = '') => {
					for (const error of validations) {
						if (Object.keys(error.constraints || {})?.length > 0) {
							for (const key in error.constraints) {
								constraints[key] = constraints[key] || [];
								constraints[key].push(
									property ? `${property}: ${error.constraints[key]}` : error.constraints[key],
								);
							}
						}
						if (error.children?.length > 0) {
							getConstraints(
								error.children,
								constraints,
								property ? `${property}.${error.property}` : error.property,
							);
						}
					}
					return constraints;
				};
				const constraints = getConstraints(errors);

				return new BusinessError(
					'VALIDATION_ERROR',
					Object.keys(constraints)
						.map((key) => `${constraints[key].join(', ')}`)
						.join(', '),
					{
						message: constraints,
					},
				);
			},
		}),
		new ParseJsonPipe(),
		new JoiValidationPipe(),
	);

	app.useGlobalInterceptors(new ErrorsInterceptor());
	app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));
	app.enableCors();
	app.set('trust proxy', true);

	setupSwagger(app, globalPrefix);
	app.use(
		session({
			secret: process.env.JWT_SECRET,
			resave: false,
			saveUninitialized: false,
			store: new MongoStore({ mongoUrl: process.env.MONGODB_URI, dbName: process.env.MONGODB_DB_NAME }),
		}),
	);
	await app.listen(port);
	logger.log(`🚀 API is running on: http://localhost:${port}/${globalPrefix}`);
}
bootstrap();
