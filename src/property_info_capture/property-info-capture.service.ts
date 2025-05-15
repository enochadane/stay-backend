import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseService } from '@/core';
import { PropertyInfoCapture, PropertyInfoCaptureDocument } from './property-info-capture.schema';
import { PassThrough } from 'stream';
import * as csv from '@fast-csv/format';

/**
 * Service class for managing property information capture.
 * Extends BaseService to provide functionality for storing
 * and retrieving property information submissions. Handles
 * data export capabilities through CSV generation, including
 * property details, owner information, and submission
 * timestamps. Supports comprehensive property data collection
 * and management workflows.
 */
@Injectable()
export class PropertyInfoCaptureService extends BaseService<PropertyInfoCapture> {
	readonly logger = new AppLogger(PropertyInfoCaptureService.name);

	constructor(
		@InjectModel(PropertyInfoCapture.name)
		model: Model<PropertyInfoCaptureDocument>,
	) {
		super(model, PropertyInfoCapture);
	}

	async downloadCsv(): Promise<PassThrough> {
		// Create CSV formatter stream
		const csvStream = csv.format({
			headers: [
				'First Name',
				'Last Name',
				'Email',
				'Phone',
				'Property Address',
				'Zip Code',
				'Bedrooms',
				'Bathrooms',
				'Property Type',
				'Max Guests',
				'Plan',
				'Created At',
			],
		});

		const propertyInfoCaptures = await this.find({}, { sort: { createdAt: -1 } });

		for (const propertyInfoCapture of propertyInfoCaptures) {
			const row = {
				'First Name': propertyInfoCapture.firstName,
				'Last Name': propertyInfoCapture.lastName,
				Email: propertyInfoCapture.email,
				Phone: propertyInfoCapture.phone,
				'Property Address': propertyInfoCapture.propertyAddress,
				'Zip Code': propertyInfoCapture.zipCode,
				Bedrooms: propertyInfoCapture.bedrooms,
				Bathrooms: propertyInfoCapture.bathrooms,
				'Property Type': propertyInfoCapture.propertyType,
				'Max Guests': propertyInfoCapture.maxGuests,
				Plan: propertyInfoCapture.plan,
				'Created At': propertyInfoCapture.createdAt?.toISOString()?.split('T')[0],
			};
			csvStream.write(row);
		}

		csvStream.end();

		return csvStream;
	}
}
