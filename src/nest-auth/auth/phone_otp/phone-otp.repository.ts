import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, UpdateQuery, UpdateWriteOpResult } from 'mongoose';
import { PhoneOTP, PhoneOTPDocument } from './phone-otp.schema';

type EmittedFields = '_id' | 'id' | 'createdAt' | 'updatedAt';
@Injectable()
export class PhoneOTPRepository {
	constructor(
		@InjectModel(PhoneOTP.name)
		private readonly model: Model<PhoneOTPDocument>,
	) {}

	async create(phoneOtpData: Omit<PhoneOTP, EmittedFields>): Promise<PhoneOTP> {
		const phoneOtpInstance = new this.model(phoneOtpData);
		const data = (await phoneOtpInstance.save()).toObject();
		return new PhoneOTP(data);
	}

	async findOne(query: FilterQuery<PhoneOTPDocument>): Promise<PhoneOTP> {
		const instance = await this.model.findOne(query);
		if (!instance) return null;
		return new PhoneOTP(instance.toObject());
	}

	async updateOne(
		query: FilterQuery<PhoneOTPDocument>,
		data: UpdateQuery<PhoneOTPDocument>,
	): Promise<UpdateWriteOpResult> {
		const acknowledgement = await this.model.updateOne(query, data);
		return acknowledgement;
	}

	async deleteOne(query: FilterQuery<PhoneOTPDocument>) {
		await this.model.deleteOne(query);
	}
}
