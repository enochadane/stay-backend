import { applyDecorators } from '@nestjs/common';
import { Base } from '../base/base.schema';
import { Transform } from 'class-transformer';
import { Prop } from '@nestjs/mongoose';
import mongoose, { isValidObjectId } from 'mongoose';

export function Ref<TBase extends Base = Base>(
	tClass: { new (data: Partial<TBase>): TBase } | [{ new (data: Partial<TBase>): TBase }],
	name?: string,
) {
	if (Array.isArray(tClass)) {
		return applyDecorators(
			Transform(({ value }) => value?.map((v: any) => transformRef(v, tClass[0]))),
			Prop({
				type: [{ type: mongoose.Schema.Types.ObjectId, ref: name || tClass[0].name }],
				default: [],
			}),
		);
	}

	return applyDecorators(
		Transform(({ value }) => transformRef(value, tClass)),
		Prop({ type: mongoose.Schema.Types.ObjectId, ref: name || tClass.name }),
	);
}

export function transformRef(value: any, tClass: { new (data: any) }) {
	if (!value) return value;
	try {
		return isValidObjectId(value) ? value?.toString() : new tClass(value);
	} catch {
		return value;
	}
}
