import { AppLogger } from '@/app.logger';
import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { InjectDataSource } from '@nestjs/typeorm';

/**
 * Service class for managing V3 reservation operations.
 * Provides functionality for interacting with legacy V3
 * reservation data, including payment information and
 * customer records. Handles retrieval of Stripe customer
 * data associated with V3 accounts while maintaining
 * compatibility with legacy reservation systems.
 */
@Injectable()
export class V3ReservationService {
	readonly logger = new AppLogger(V3ReservationService.name);
	constructor(
		@InjectDataSource('Reservation')
		public dataSource: DataSource,
	) {}

	async findStripeCustomerByAccountId(v3AccountId: string) {
		const [customer] = await this.dataSource.query(
			`SELECT * FROM stripe_customers WHERE account_id = '${v3AccountId}'`,
		);
		return customer;
	}
}
