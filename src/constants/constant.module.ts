import { Module } from '@nestjs/common';
import { ConstantController } from './constant.controller';

/**
 * Module that manages application constants.
 * Provides controllers for accessing and managing
 * system-wide constants and configuration values.
 * Centralizes constant management across the application.
 */
@Module({
	imports: [],
	providers: [],
	exports: [],
	controllers: [ConstantController],
})
export class ConstantModule {}
