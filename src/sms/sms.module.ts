import { Module } from '@nestjs/common';
import SMSService from './sms.service';

/**
 * Module that handles SMS messaging functionality.
 * Provides services for sending and managing SMS messages,
 * enabling communication with users through text messaging.
 * Exposes SMS-related services to other modules.
 */
@Module({
	imports: [],
	controllers: [],
	providers: [SMSService],
	exports: [SMSService],
})
export class SMSModule {}
