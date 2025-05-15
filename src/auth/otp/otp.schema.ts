import { Prop, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import * as mongoose from 'mongoose';
import { Base, BaseSchema } from '@/core/base/base.schema';
import { Phone } from '@/nest-auth';

export type OTPDocument = OTP & Document;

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

export type TIdentifier =
	| {
			type: 'email';
			value: string;
	  }
	| {
			type: 'phone';
			value: Phone;
	  };

/**
 * Schema class representing One-Time Password (OTP) records.
 * Extends the Base class to store OTP-related data including
 * identifiers (email/phone), verification attempts, generation
 * history, and associated metadata. Tracks timing information
 * for rate limiting and security purposes while maintaining
 * a complete audit trail of OTP usage.
 */
@BaseSchema()
export class OTP extends Base {
	@Prop({ type: 'mixed' })
	identifier: TIdentifier;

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

	constructor(data?: Partial<OTP>) {
		super(data);
		Object.assign(this, data || {});
	}
}

export const OTPSchema = SchemaFactory.createForClass(OTP);
