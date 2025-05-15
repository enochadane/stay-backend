import { config } from 'dotenv';
config();
import { Logger } from 'nestjs-pino';
import { NestFactory } from '@nestjs/core';
import { ScriptsModule } from './scripts/scripts.module';

async function bootstrap() {
	const app = await NestFactory.create(ScriptsModule, {
		logger: ['debug'],
	});
	app.useLogger(app.get(Logger));
}
bootstrap();
