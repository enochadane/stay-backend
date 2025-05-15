import { Body, Controller, forwardRef, Get, Inject, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AppLogger } from '@/app.logger';
import { JwtAuthGuard, CurrentToken } from '@/nest-auth';
import { JwtPayload } from '@/auth/auth.types';
import { LicenseService } from './license.service';
import { CreateLicensesSubscriptionDto } from './dto/create-licenses-subscription.dto';
import { BusinessError } from '@/common/business-error';
import { User, UserRole } from '@/user/user.schema';
import { LicenseStatus } from './license.schema';
import { Listing } from '@/inventory/listing/listing.schema';
import { SubscriptionService } from '@/payment/service/subscription.service';

/**
 * Controller for managing license-related operations within the application.
 * This class handles incoming requests related to license creation, retrieval,
 * updates, and deletions, delegating the business logic to the appropriate services.
 * It serves as the entry point for license management functionalities, ensuring
 * that all operations are performed in a secure and efficient manner.
 */
@Controller('licenses')
@ApiTags('License')
@ApiBearerAuth()
export class LicenseController {
	private readonly logger = new AppLogger(LicenseController.name);
	constructor(
		private readonly service: LicenseService,
		@Inject(forwardRef(() => SubscriptionService))
		private readonly subscriptionService: SubscriptionService,
	) {}

	/**
	 * @param dto CreateLicensesSubscriptionDto
	 * @param token JwtPayload
	 * @returns Promise<any>
	 */
	@Post()
	@ApiOperation({ summary: 'Create licenses subscription.' })
	@UseGuards(JwtAuthGuard)
	async createLicensesSubscription(@Body() dto: CreateLicensesSubscriptionDto, @CurrentToken() token: JwtPayload) {
		return this.service.createLicensesSubscription(dto, token.sub);
	}

	/**
	 * @param subscriptionId string
	 * @param token JwtPayload
	 * @returns Promise<any>
	 */
	@Get(':subscriptionId')
	@ApiOperation({ summary: 'Get details by subscription id.' })
	@UseGuards(JwtAuthGuard)
	async getDetailsBySubscriptionId(
		@Param('subscriptionId') subscriptionId: string,
		@CurrentToken() token: JwtPayload,
	) {
		const licenses = await this.service.find(
			{
				$or: [{ currentSubscriptionId: subscriptionId }, { subscriptionId }],
			},
			{
				populate: [
					{
						path: 'user',
						select: 'firstName lastName fullName email',
					},
					{
						path: 'listing',
						select: '_id provider content.title content.location.address.city content.location.address.country content.location.address.province',
					},
				],
			},
		);
		for (const license of licenses) {
			if (license.user.toString() !== token.sub && ![UserRole.ADMIN, UserRole.SALE].includes(token.role)) {
				throw new BusinessError('FORBIDDEN', 'You are not allowed to get details for this subscription');
			}
		}

		const user = new User(licenses[0]?.user as User);
		return {
			total: licenses.length,
			listings: licenses
				.map(({ listing }) => new Listing(listing as Listing))
				.filter((listing) => !!(listing._id || listing.id)),
			user,
			subscriptionCancelled: licenses[0]?.subscriptionCancelled,
			currentSubscriptionType: licenses[0]?.currentSubscriptionType,
			currentSubscriptionProductId: licenses[0]?.currentSubscriptionProductId,
			currentSubscriptionId: licenses[0]?.currentSubscriptionId,
			paymentFailed: licenses[0]?.paymentFailed,
			status: licenses[0]?.status,
			createdAt: licenses[0]?.createdAt,
		};
	}

	/**
	 * @param token JwtPayload
	 * @returns Promise<any>
	 */
	@Get()
	@ApiOperation({ summary: 'Get licenses.' })
	@UseGuards(JwtAuthGuard)
	async find(@CurrentToken() token: JwtPayload) {
		return this.service.find(
			{
				user: token.sub,
				$or: [{ listing: null }, { listing: { $exists: false } }],
				status: LicenseStatus.ACTIVE,
			},
			{ sort: { createdAt: -1 } },
		);
	}

	/**
	 * @param id string
	 * @param token JwtPayload
	 * @returns Promise<any>
	 */
	@Post(':id/listing')
	@ApiOperation({ summary: 'Create listing' })
	@UseGuards(JwtAuthGuard)
	async createListing(@Param('id') id: string, @CurrentToken() token: JwtPayload) {
		const license = await this.service.findById(id);
		if (!license) {
			throw new BusinessError('NOT_FOUND');
		}
		if (license.user.toString() !== token.sub && ![UserRole.ADMIN, UserRole.SALE].includes(token.role)) {
			throw new BusinessError('FORBIDDEN', 'You are not allowed to create listing for this license');
		}
		if (license.status !== LicenseStatus.ACTIVE) {
			throw new BusinessError('FORBIDDEN', 'License is not active');
		}
		return this.service.createListing(license._id);
	}

	/**
	 * @param subscriptionId string
	 * @param subscriptionCancelled boolean
	 * @returns Promise<any>
	 */
	@Post(':subscriptionId/update-cancel')
	@ApiOperation({ summary: 'Cancel subscription' })
	@ApiQuery({ name: 'subscriptionCancelled', type: Boolean })
	@UseGuards(JwtAuthGuard)
	async cancelSubscription(
		@Param('subscriptionId') subscriptionId: string,
		@Query('subscriptionCancelled') subscriptionCancelled: boolean,
	) {
		return this.subscriptionService.updateCancelSubscription(subscriptionId, subscriptionCancelled);
	}
}
