import { Types } from 'mongoose';
import { Request as ExpressRequest } from 'express';
import { User } from '../user/user.schema';

export type MongoId = string | Types.ObjectId;

export type Request = ExpressRequest & { user?: User };
