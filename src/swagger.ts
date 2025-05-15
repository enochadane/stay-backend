import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { wait } from './core/utils';
import { AppLogger } from './app.logger';

export const setupSwagger = (app, globalPrefix: string) => {
	const logger = new AppLogger('setupSwagger');
	if (process.env.SWAGGER !== 'true') return;
	const config = new DocumentBuilder()
		.setTitle('Stayapp')
		.setDescription('Stayapp API')
		.setVersion('1.0')
		.addBearerAuth()
		.build();
	const document = SwaggerModule.createDocument(app, config);
	SwaggerModule.setup(globalPrefix + '/docs', app, document, {
		swaggerOptions: {
			persistAuthorization: true,
		},
	});
	app.use(`/${globalPrefix}/swagger.json`, (_req: Request, res: Response) => {
		res.setHeader('Content-Type', 'application/json');
		res.send(document);
	});

	const port = process.env.PORT || 3000;
	wait(0).then(() => {
		logger.log(`🚀 Swagger json is on: http://localhost:${port}/${globalPrefix}/swagger.json`);
		logger.log(`🚀 Swagger is running on: http://localhost:${port}/${globalPrefix}/docs`);
	});
};
