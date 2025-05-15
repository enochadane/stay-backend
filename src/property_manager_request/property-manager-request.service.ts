import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseService } from '@/core';
import { PropertyManagerRequest, PropertyManagerRequestDocument } from './property-manager-request.schema';
import { CreatePropertyManagerRequestDto } from './dto/property-manager-request.dto';
import { EmailService } from '@/email/email.service';

/**
 * Service class for managing property manager requests.
 * Extends the BaseService to provide specialized functionality
 * for handling property manager onboarding requests and
 * applications. Supports request processing, validation,
 * status tracking, and communication management while
 * ensuring proper workflow and data integrity.
 */
@Injectable()
export class PropertyManagerRequestService extends BaseService<PropertyManagerRequest> {
	readonly logger = new AppLogger(PropertyManagerRequestService.name);

	constructor(
		@InjectModel(PropertyManagerRequest.name)
		model: Model<PropertyManagerRequestDocument>,
		private readonly emailService: EmailService,
	) {
		super(model, PropertyManagerRequest);
	}

	async createPropertyManagerRequest(dto: CreatePropertyManagerRequestDto) {
		const propertyManagerRequest = await this.create(dto);
		await this.emailService.sendEmail({
			to: process.env.SALES_EMAIL,
			template: 'property_manager_request_created_support',
			data: dto,
		});
		return propertyManagerRequest;
	}
}
