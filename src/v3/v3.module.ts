import { Module } from '@nestjs/common';
import { V3AccountService } from './v3-account.service';
import { V3InventoryService } from './v3-inventory.service';
import { V3ReservationService } from './v3-reservation.service';

@Module({
	imports: [],
	providers: [V3AccountService, V3InventoryService, V3ReservationService],
	exports: [V3AccountService, V3InventoryService, V3ReservationService],
})
export class V3Module {
	/**
	 * Module for managing V3 functionalities within the application.
	 * This module encapsulates all components, services, and controllers related to
	 * V3 operations, providing a cohesive structure for handling V3 data and logic.
	 * It promotes modularity and separation of concerns, ensuring that V3-related
	 * operations are efficiently managed and easily maintainable.
	 */
}
