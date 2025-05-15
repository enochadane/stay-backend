import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseService } from '@/core';
import { Guest, GuestDocument } from './guest.schema';

/**
 * Service that handles guest management functionality.
 * Extends BaseService to provide CRUD operations for guests,
 * managing guest information, profiles, and related data.
 * Integrates with MongoDB for data persistence.
 */
@Injectable()
export class GuestService extends BaseService<Guest> {
	readonly logger = new AppLogger(GuestService.name);

	constructor(
		@InjectModel(Guest.name)
		model: Model<GuestDocument>,
	) {
		super(model, Guest);
	}
}
