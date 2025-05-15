import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';
import mongoose, { isValidObjectId } from 'mongoose';

@Injectable()
export class ValidObjectIdPipe implements PipeTransform {
	/**
	 * Pipe for validating MongoDB ObjectId values in incoming requests.
	 * This class implements the logic to check whether provided ObjectId values
	 * are valid, ensuring that only correctly formatted IDs are processed. It enhances
	 * data integrity and prevents errors related to invalid ObjectId formats.
	 */
	transform(value: any) {
		if (!isValidObjectId(value)) {
			throw new BadRequestException(
				`Invalid ObjectId: [${value}]. Must be a single String of 12 bytes or a string of 24 hex characters.`,
			);
		}
		return new mongoose.Types.ObjectId(value);
	}
}
