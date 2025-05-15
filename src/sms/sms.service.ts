import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Phone } from '@/nest-auth';
import twilio from 'twilio';

@Injectable()
export default class SMSService {
	private readonly logger = new AppLogger(SMSService.name);
	private readonly client: twilio.Twilio;
	private readonly from: string;

	constructor(private configService: ConfigService) {
		this.client = twilio(this.configService.get('TWILIO_ACCOUNT_SID'), this.configService.get('TWILIO_AUTH_TOKEN'));
		this.from = this.configService.get('TWILIO_FROM_PHONE_NO');
	}

	sendMessage = async (phone: Phone, text: string) => {
		const to = phone.countryCode ? `${phone.countryCode}${phone.number}` : phone.number;
		this.logger.log(`Sending SMS to ${to} with text: [${text}]`);

		const message = await this.client.messages.create({
			body: text,
			from: this.from,
			to,
		});

		return message;
	};
}
