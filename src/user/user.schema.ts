import { Prop } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { Exclude, Transform } from 'class-transformer';
import { User as NestUser, Phone } from '@/nest-auth';
import { Base, BaseSchema, BaseSchemaFactory } from '@/core/base/base.schema';
import { MongoId } from '@/core/types';
import { Ref } from '@/core/decorators/ref.decorator';
import { Picture } from '@/picture/picture.schema';
import { PictureDto } from '@/picture/dto/picture-dto';
import { PictureSchema } from '@/picture/picture.schema';
import { Partner } from '@/aggregator_manager/partner/partner.schema';

export type UserDocument = HydratedDocument<User>;

/**
 * Enumeration defining the various roles a user can have in the system.
 * These roles determine access levels and permissions throughout the application.
 */
export enum UserRole {
	USER = 'USER',
	HOST = 'HOST',
	SALE = 'SALE',
	ADMIN = 'ADMIN',
}

/**
 * Enumeration representing the possible states of a user account.
 * Controls whether a user can access the system and perform actions.
 */
export enum UserStatus {
	Active,
	InActive,
	Locked,
	Suspended,
}

/**
 * Enumeration defining the verification tiers of a user account.
 * Represents the progressive verification levels a user can achieve.
 */
export enum UserTier {
	PhoneEmailNotVerified,
	PhoneEmailVerified,
	KYCVerified,
	StayExpert,
}

/**
 * User schema representing the user entity in the system.
 * Stores comprehensive user profile information including personal details,
 * verification status, contact information, and associated media.
 * Extends the Base schema for common fields and implements NestUser for
 * authentication integration.
 */
@BaseSchema()
export class User extends Base implements NestUser {
	@Prop()
	firstName: string;

	@Prop()
	lastName?: string;

	@Prop()
	fullName?: string;

	@Prop({ required: true, unique: true })
	email: string;

	@Prop({ type: [String], default: [] })
	inquiryEmails: string[];

	@Prop({ required: false, type: Phone })
	phone?: Phone;

	@Prop({ enum: UserStatus, default: UserStatus.Active })
	status?: UserStatus;

	@Prop()
	@Exclude()
	password: string;

	@Prop({ enum: UserRole, default: UserRole.USER })
	role?: UserRole;

	@Prop()
	oldAccountId?: string;

	@Prop({ enum: UserTier, default: UserTier.PhoneEmailNotVerified })
	tier?: UserTier;

	@Prop({ default: false })
	emailVerified?: boolean;

	@Prop({ default: false })
	phoneVerified?: boolean;

	@Prop({ default: false })
	kycVerified?: boolean;

	@Prop({ default: false })
	marketingEmailOptIn?: boolean;

	@Prop()
	taxId?: string;

	@Prop({ default: false })
	twoFaEnabled?: boolean;

	@Prop({ default: 0 })
	failedLoginAttempts?: number;

	@Prop()
	dateOfBirth?: Date;

	@Prop()
	emailVerifiedAt?: Date;

	@Prop()
	phoneVerifiedAt?: Date;

	@Ref(User)
	emailVerifiedBy?: User | MongoId;

	@Ref(User)
	phoneVerifiedBy?: User | MongoId;

	@Prop()
	kycVerifiedAt?: Date;

	@Ref(User)
	createdBy?: User | MongoId;

	@Prop()
	lastLoginAt?: Date;

	@Prop({ type: 'mixed' })
	address?: {
		street: string;
		street2?: string;
		street3?: string;
		city: string;
		region: string;
		zip: string;
		country: string;
	};

	@Prop({ type: 'mixed' })
	emergencyContact?: {
		name: string;
		phone: Phone;
		relationship: string;
	};

	@Prop()
	photos?: Array<{
		oldPhotoId?: string;
		oldRecId?: string;
		size: string;
		url: string;
	}>;

	@Prop({ default: 'v4' })
	source?: string;

	@Prop({ type: PictureSchema, required: false })
	@Transform(({ value }) => value && new Picture(value))
	profileImage?: PictureDto;

	@Prop()
	dba?: string;

	@Prop()
	description?: string;

	@Prop({ type: PictureSchema, required: false })
	@Transform(({ value }) => value && new Picture(value))
	logo?: PictureDto;

	@Prop()
	website?: string;

	@Transform(({ value }) => value && new Partner(value))
	partner?: Partner;

	constructor(data?: Partial<User>) {
		super(data);
		Object.assign(this, data || {});
	}
}

export const UserSchema = BaseSchemaFactory.createForClass(User);

// UserSchema.index(
// 	{ 'phone.number': 1 },
// 	{ unique: true, partialFilterExpression: { 'phone.number': { $type: 'string' } } },
// );

// Add indexes for faster host lookups
UserSchema.index({ email: 1 }, { name: 'email_index' });
UserSchema.index({ email: 'text' }, { name: 'email_text_index' });

// Add case-insensitive email index for case-insensitive searches - removed collation
UserSchema.index(
	{ email: 1 },
	{
		name: 'user_email_insensitive_index',
		background: true,
	},
);

// Add compound index for commonly queried fields together
UserSchema.index(
	{ email: 1, firstName: 1, lastName: 1 },
	{
		name: 'user_lookup_fields_index',
		background: true,
	},
);

// Add sparse index for faster lookups when filtering
UserSchema.index(
	{ role: 1 },
	{
		name: 'user_role_index',
		background: true,
		sparse: true,
	},
);

// Add specific index for host email lookup by listings
UserSchema.index(
	{ email: 1 },
	{
		name: 'host_email_lookup_index',
		background: true,
	},
);
