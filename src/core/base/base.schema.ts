import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Type } from '@nestjs/common';
import * as mongoose from 'mongoose';
import { omit } from 'lodash';
import { Exclude, Transform } from 'class-transformer';

const defaultOptions: mongoose.SchemaOptions = {
	id: true,
	timestamps: true,
	toJSON: {
		virtuals: true,
		transform: function (_doc, ret) {
			ret.id = ret._id;
			delete ret._id;
			delete ret.__v;
			return ret;
		},
	},
	toObject: {
		virtuals: true,
		transform: function (_doc, ret) {
			ret.id = ret._id;
			delete ret.__v;
		},
	},
};

/**
 * Decorator factory that applies standardized schema options to entity classes.
 * Configures common schema behaviors like timestamps, ID handling, and transformations
 * while allowing customization through additional options.
 */
export const BaseSchema = (options?: mongoose.SchemaOptions): ClassDecorator => {
	return Schema(Object.assign(defaultOptions, options));
};

/**
 * Base class that provides common properties and methods for all entities.
 * Includes standard fields like ID and timestamps, along with proper MongoDB
 * object transformations for consistent serialization across the application.
 * All schema models in the application should extend this class.
 */
export class Base {
	@Exclude()
	_id: mongoose.Types.ObjectId;

	@Transform(({ value }) => value?.toString())
	@Prop({ type: mongoose.Schema.Types.ObjectId })
	id: mongoose.Types.ObjectId;

	createdAt: Date;

	updatedAt: Date;

	constructor(data?: Partial<Base>) {
		if (data && data._id && !data.id) {
			data.id = data._id;
		}

		Object.assign(this, data || {});
	}

	toJSON(): any {
		this.id = this._id;
		return omit(this, ['_id', '__v']);
	}
}

/**
 * Factory class for creating Mongoose schemas from entity classes.
 * Provides a standardized way to create schemas that properly inherit
 * from the Base class while maintaining type safety and consistency.
 */
export class BaseSchemaFactory {
	static createForClass = <
		TEntityClass extends Base = Base,
		TDocument extends mongoose.Document = TEntityClass extends mongoose.Document
			? TEntityClass
			: mongoose.Document<TEntityClass>,
	>(
		entityClass: Type<TEntityClass>,
	): mongoose.Schema<TDocument> => {
		const schema: mongoose.Schema<TDocument> = SchemaFactory.createForClass(
			entityClass,
		) as unknown as mongoose.Schema<TDocument>;
		return schema;
	};
}
