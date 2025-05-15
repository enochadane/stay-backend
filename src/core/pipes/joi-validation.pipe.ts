import { BusinessError } from '@/common/business-error';
import { PipeTransform, Injectable, ArgumentMetadata } from '@nestjs/common';
import { getClassSchema } from 'joi-class-decorators';

/**
 * Pipe that handles request validation using Joi schemas.
 * Implements NestJS PipeTransform to validate incoming data
 * against Joi schemas defined in DTO classes. Throws validation
 * errors with detailed messages when validation fails.
 */
@Injectable()
export class JoiValidationPipe implements PipeTransform {
	transform(value: any, metadata: ArgumentMetadata) {
		if (!metadata.metatype.name || !metadata.metatype.name.match(/Dto$/i)) {
			return value;
		}

		const schema = getClassSchema(metadata.metatype);

		const { error } = schema.validate(value, {
			abortEarly: false,
		});

		if (error) {
			const messages = error.details.map((e) => e.message.replace(/"/g, ''));
			throw new BusinessError('VALIDATION_ERROR', messages.join(', '), {
				message: messages,
			});
		}
		return value;
	}
}
