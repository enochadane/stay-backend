import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import * as mongoose from 'mongoose';
import { Exclude, Transform } from 'class-transformer';
import { Phone } from '../../user/user.schema';

export type PhoneOTPDocument = PhoneOTP & Document;

export type GenerateRequest = {
	at: Date;
	token: string;
	userId?: mongoose.Types.ObjectId;
};

export type VerificationAttempt = {
	at: Date;
	success: boolean;
	userId?: mongoose.Types.ObjectId;
	receivedTimeout?: boolean;
};

@Schema({
	timestamps: true,
})
export class PhoneOTP {
	@Exclude()
	_id: mongoose.Types.ObjectId;

	@Transform(({ value }) => value.toString())
	@Prop({ type: mongoose.Schema.Types.ObjectId })
	id: mongoose.Types.ObjectId;

	createdAt: Date;

	updatedAt: Date;

	@Prop({ type: Phone })
	phone: Phone;

	@Prop({ required: false })
	lastResendRequest: Date;

	@Prop({ required: false })
	lastSuccessfulVerificationAttempt?: Date;

	@Prop({ required: false })
	lastFailedVerificationAttempt?: Date;

	@Prop({ default: [] })
	generateRequests: GenerateRequest[];

	@Prop({ default: [] })
	verificationAttempts: VerificationAttempt[];

	@Prop({ type: {}, required: false })
	payload: Record<string, any>;

	constructor(data?: Partial<PhoneOTP>) {
		if (data._id && !data.id) {
			data.id = data._id;
		}
		Object.assign(this, data || {});
	}
}

export const PhoneOTPSchema = SchemaFactory.createForClass(PhoneOTP);
