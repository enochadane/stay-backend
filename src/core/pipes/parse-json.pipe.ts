import { Injectable, PipeTransform, applyDecorators } from '@nestjs/common';
import { ApiExtraModels, ApiQuery, getSchemaPath } from '@nestjs/swagger';
import { _isArray, _isDate, _isObject, _isUndefined, _omitBy } from '../utils';

@Injectable()
export class ParseJsonPipe implements PipeTransform<string, object> {
	/**
	 * Pipe for parsing JSON data in incoming requests.
	 * This class implements the logic to validate and transform incoming JSON data,
	 * ensuring that it is correctly formatted and ready for processing. It promotes
	 * data integrity and consistency across the application by enforcing proper data formats.
	 */
	transform(value: any): object {
		let val: object = value;
		if (Buffer.isBuffer(val)) return val;
		if (_isDate(val)) return val;
		if (typeof val === 'string') {
			const stringVal = val as string;
			if (
				(stringVal.startsWith('{') && stringVal.endsWith('}')) ||
				(stringVal.startsWith('[') && stringVal.endsWith(']'))
			) {
				try {
					val = JSON.parse(value);
					// eslint-disable-next-line @typescript-eslint/no-unused-vars
				} catch (error) {}
			}
		}

		if (_isArray(val)) {
			for (let i = 0; i < (val as Array<any>).length; i++) {
				val[i] = this.transform(val[i]);
			}
		} else if (_isObject(val)) {
			val = _omitBy(val, _isUndefined);
			for (const key in val) {
				val[key] = this.transform(val[key]);
			}
		}
		return val;
	}
}

export function ApiFilterQuery(fieldName: string, filterDto: new () => object) {
	return applyDecorators(
		ApiExtraModels(filterDto),
		ApiQuery({
			required: false,
			name: fieldName,
			style: 'deepObject',
			explode: true,
			type: 'object',
			schema: {
				$ref: getSchemaPath(filterDto),
			},
		}),
	);
}
