import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AppLogger } from '@/app.logger';
import { SubscriptionService } from '../service/subscription.service';
import { SUBSCRIPTION_BENEFITS } from '../payment.constants';

/**
 * Controller for managing subscription-related operations within the application.
 * This class handles incoming requests related to subscription creation, updates,
 * cancellations, and retrievals, delegating the business logic to the appropriate services.
 * It serves as the entry point for subscription management functionalities,
 * ensuring that all operations are performed efficiently and securely.
 */
@Controller('subscriptions')
@ApiTags('Subscription')
@ApiBearerAuth()
export class SubscriptionController {
	private readonly logger = new AppLogger(SubscriptionController.name);
	constructor(private readonly service: SubscriptionService) {}

	@Get('products')
	async listProducts() {
		return this.service.listProducts();
	}

	@Get('benefits')
	async benefits() {
		return SUBSCRIPTION_BENEFITS;
	}
}
