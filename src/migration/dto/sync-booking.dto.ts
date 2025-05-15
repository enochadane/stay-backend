import { IsString } from '@hippo-oss/nest-dto/openapi';
import { JoiSchemaOptions } from 'joi-class-decorators';

/**
 * Data Transfer Object (DTO) for synchronizing booking data.
 * This class defines the structure and validation rules for booking synchronization
 * requests, ensuring that all necessary information is provided for managing bookings.
 * It serves as a contract between the client and server, facilitating secure and
 * efficient booking synchronization operations within the application.
 */
@JoiSchemaOptions({
	allowUnknown: true,
})
export class SyncBookingDto {
	@IsString({ optional: true })
	listingId?: string;

	@IsString({ optional: true })
	bookingId?: string;

	@IsString({ optional: true })
	hostId?: string;
}
