import { Module } from '@nestjs/common';
import { KlaviyoService } from './klaviyo.service';
import { KlaviyoController } from './klaviyo.controller';

/**
 * Module that integrates Klaviyo email marketing functionality.
 * Provides services and controllers for managing Klaviyo-related
 * operations, enabling email marketing features and customer
 * engagement tracking within the application.
 */
@Module({
	imports: [],
	providers: [KlaviyoService],
	exports: [KlaviyoService],
	controllers: [KlaviyoController],
})
export class KlaviyoModule {}
