import { Types } from 'mongoose';
import { Request as ExpressRequest } from 'express';

export type MongoId = string | Types.ObjectId;

export type Request = ExpressRequest;

export type EmittedFields = '_id' | 'id' | 'createdAt' | 'updatedAt' | 'toJSON';
export type EmittedFieldsFromDTO = 'slug' | 'createdAt' | 'updatedAt';
export type EmittedFieldsFromUpdateDTO = 'slug' | 'createdAt' | 'updatedAt' | '_profileImages';

export interface RequestWithRawBody extends Request {
	rawBody: Buffer;
	url: string;
}
