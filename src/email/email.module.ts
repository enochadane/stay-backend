import { Module } from '@nestjs/common';
import { EmailService } from './email.service';
import { SupportController } from './support.controller';

/**
 * Module responsible for managing email-related functionality.
 * Provides services for sending emails, handling templates, and managing
 * email notifications throughout the application.
 */
@Module({
	imports: [],
	providers: [EmailService],
	controllers: [SupportController],
	exports: [EmailService],
})
export class EmailModule {}
