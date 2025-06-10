import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUser, JwtAuthGuard, User } from '@/nest-auth';
import { ApiTags } from '@nestjs/swagger';
import {
	CreateBookingDto,
	GetBookingsDto,
	UpdateHostBookingStatusDto,
	UpdateHostBookingStatusOnlyDto,
} from './dto/booking.dto';
import { BookingService } from '@/booking/booking.service';
import { BusinessError } from '@/common/business-error';
import { _pick, getSLugFilter } from '@/core/utils';
import { V3AccountService } from '@/v3/v3-account.service';
import { ApiFilterQuery } from '@/core/pipes/parse-json.pipe';
import { FilterQuery } from 'mongoose';
import { Booking } from './booking.schema';

/**
 * Controller responsible for handling HTTP requests related to bookings.
 * Provides endpoints for creating, retrieving, and managing bookings.
 * Implements role-based access control for sensitive operations.
 */
@Controller('bookings')
@ApiTags('Booking')
export class BookingController {
	constructor(
		private readonly service: BookingService,
		private readonly v3AccountService: V3AccountService,
	) {}

	/**
	 * Creates a new booking.
	 * @param dto - The data transfer object containing booking details.
	 * @returns A promise that resolves to the created booking.
	 */
	@Post()
	async create(@Body() dto: CreateBookingDto) {
		return this.service.createBooking(dto);
	}

	/**
	 * Finds a booking by its ID and V3 account ID.
	 * @param id - The booking ID.
	 * @param v3AccountId - The V3 account ID.
	 * @returns A promise that resolves to the booking if found.
	 * @throws BusinessError if the booking is not found.
	 */
	@Get(':id/by-v3-account-id/:v3AccountId')
	async findOneByV3AccountId(@Param('id') id: string, @Param('v3AccountId') v3AccountId: string) {
		const booking = await this.service.findOne({ ...getSLugFilter(id, 'displayId'), v3AccountId });
		if (!booking) {
			throw new BusinessError('NOT_FOUND');
		}

		const host = await this.v3AccountService.findAccountByAccountId(booking.hostId);
		(booking as any).host = host;
		return booking;
	}

	/**
	 * Finds all bookings by V3 account ID.
	 * @param v3AccountId - The V3 account ID.
	 * @returns A promise that resolves to an array of bookings.
	 */
	@Get('by-v3-account-id/:v3AccountId')
	async findAllByV3AccountId(@Param('v3AccountId') v3AccountId: string) {
		const bookings = await this.service.find({ v3AccountId });
		return bookings;
	}

	/**
	 * Finds all bookings by user ID.
	 * @param userId - The user ID.
	 * @returns A promise that resolves to an array of bookings.
	 */
	@Get('by-user-id/:userId')
	async findAllByUserId(@Param('userId') userId: string) {
		const bookings = await this.service.find({ user: userId });
		return bookings;
	}

	@UseGuards(JwtAuthGuard)
	@Get('by-my-user')
	async findAllByMyUser(@CurrentUser() user: User) {
		return await this.service.find({ user: user.id });
	}

	@UseGuards(JwtAuthGuard)
	@Get('by-my-host/:id')
	async findOneByMyHost(@Param('id') id: string, @CurrentUser() user: User) {
		const booking = await this.service.findOne(
			{ ...getSLugFilter(id, 'displayId'), host: user.id },
			{ populate: ['guest'] },
		);
		if (!booking) {
			throw new BusinessError('NOT_FOUND');
		}
		if (booking.v3AccountId) {
			(booking as any).v3Account = await this.v3AccountService.findAccountByAccountId(booking.v3AccountId);
		}
		return booking;
	}

	@UseGuards(JwtAuthGuard)
	@Get('by-my-host')
	async findAllByMyHost(@CurrentUser() user: User) {
		const bookings = await this.service.find({ host: user.id }, { populate: ['guest', 'user'] });

		await Promise.allSettled(bookings.map((booking) => this.service.getCountByUser(booking)));

		return bookings;
	}

	/**
	 * Finds a booking by its ID and host ID.
	 * @param id - The booking ID.
	 * @param host - The host ID.
	 * @returns A promise that resolves to the booking if found.
	 * @throws BusinessError if the booking is not found.
	 */
	@Get(':id/by-host/:host')
	async findOneByHostId(@Param('id') id: string, @Param('host') host: string) {
		const booking = await this.service.findOne(
			{ ...getSLugFilter(id, 'displayId'), host },
			{ populate: ['guest'] },
		);
		if (!booking) {
			throw new BusinessError('NOT_FOUND');
		}
		if (booking.v3AccountId) {
			(booking as any).v3Account = await this.v3AccountService.findAccountByAccountId(booking.v3AccountId);
		}
		return booking;
	}

	/**
	 * Finds all bookings by host ID.
	 * @param host - The host ID.
	 * @returns A promise that resolves to an array of bookings.
	 */
	@Get('by-host/:host')
	async findAllByHostId(@Param('host') host: string) {
		const bookings = await this.service.find({ host }, { populate: ['guest', 'user'] });

		await Promise.allSettled(bookings.map((booking) => this.service.getCountByUser(booking)));

		return bookings;
	}

	/**
	 * Finds a booking by its ID and guest ID.
	 * @param id - The booking ID.
	 * @param guestId - The guest ID.
	 * @returns A promise that resolves to the booking if found.
	 * @throws BusinessError if the booking is not found.
	 */
	@Get(':id/by-guest-id/:guestId')
	async findOneByGuestId(@Param('id') id: string, @Param('guestId') guestId: string) {
		const booking = await this.service.findOne(
			{ ...getSLugFilter(id, 'displayId'), guest: guestId },
			{ populate: ['guest'] },
		);
		if (!booking) {
			throw new BusinessError('NOT_FOUND');
		}
		return booking;
	}

	/**
	 * Finds a booking by its ID and user ID.
	 * @param id - The booking ID.
	 * @param userId - The user ID.
	 * @returns A promise that resolves to the booking if found.
	 * @throws BusinessError if the booking is not found.
	 */
	@Get(':id/by-user-id/:userId')
	async findOneByUserId(@Param('id') id: string, @Param('userId') userId: string) {
		const booking = await this.service.findOne(
			{ ...getSLugFilter(id, 'displayId'), user: userId },
			{ populate: ['user'] },
		);
		if (!booking) {
			throw new BusinessError('NOT_FOUND');
		}
		return booking;
	}

	@Get(':id/by-my-user')
	@UseGuards(JwtAuthGuard)
	async findByMyUser(@Param('id') id: string, @CurrentUser() user: User) {
		const booking = await this.service.findOne(
			{ ...getSLugFilter(id, 'displayId'), user: user.id },
			{ populate: ['user'] },
		);
		if (!booking) {
			throw new BusinessError('NOT_FOUND');
		}
		return booking;
	}

	/**
	 * Finds all bookings based on filter criteria.
	 * @param dto - The data transfer object containing filter criteria.
	 * @returns A promise that resolves to an array of bookings.
	 */
	@Get()
	@ApiFilterQuery('filter', GetBookingsDto)
	async findAll(@Query('filter') dto: GetBookingsDto) {
		const where: FilterQuery<Booking> = _pick(dto.where, ['hostId', 'v3AccountId', 'status', 'guest', 'user']);
		if (dto.where?.id) {
			where._id = dto.where?.id;
		}
		const bookings = await this.service.find(where, {
			sort: { updatedAt: -1 },
			skip: dto.skip || 0,
			limit: dto.limit || 10,
			populate: ['guest'],
		});
		for (const booking of bookings) {
			if (booking.v3AccountId) {
				(booking as any).v3Account = await this.v3AccountService.findAccountByAccountId(booking.v3AccountId);
				(booking as any).host = await this.v3AccountService.findAccountByAccountId(booking.hostId);
			}
		}
		return bookings;
	}

	/**
	 * Updates the host status of a booking.
	 * @param id - The booking ID.
	 * @param dto - The data transfer object containing the new host status.
	 * @returns A promise that resolves to an object indicating success.
	 */
	@Patch(':id/host-status')
	async updateHostStatus(@Param('id') id: string, @Body() dto: UpdateHostBookingStatusDto) {
		await this.service.updateHostStatus(id, dto);
		return { ok: true };
	}

	@UseGuards(JwtAuthGuard)
	@Patch(':id/host')
	async updateByHostStatus(
		@Param('id') id: string,
		@CurrentUser() user: User,
		@Body() dto: UpdateHostBookingStatusOnlyDto,
	) {
		await this.service.updateHostStatus(id, { status: dto.status, host: user.id.toString() });
		return { ok: true };
	}

	/**
	 * Cancels a booking by its ID and V3 account ID.
	 * @param id - The booking ID.
	 * @param v3AccountId - The V3 account ID.
	 * @returns A promise that resolves to the cancellation result.
	 */
	@Delete(':id/cancel/by-v3-account-id/:v3AccountId')
	async cancel(@Param('id') id: string, @Param('v3AccountId') v3AccountId: string) {
		return this.service.cancel(id, { v3AccountId });
	}

	/**
	 * Cancels a booking by its ID and guest ID.
	 * @param id - The booking ID.
	 * @param guestId - The guest ID.
	 * @returns A promise that resolves to the cancellation result.
	 */
	@Delete(':id/cancel/by-guest-id/:guestId')
	async cancelByGuestId(@Param('id') id: string, @Param('guestId') guestId: string) {
		return this.service.cancel(id, { guest: guestId });
	}

	/**
	 * Cancels a booking by its ID and user ID.
	 * @param id - The booking ID.
	 * @param userId - The user ID.
	 * @returns A promise that resolves to the cancellation result.
	 */
	@Delete(':id/cancel/by-user-id/:userId')
	async cancelByUserId(@Param('id') id: string, @Param('userId') userId: string) {
		return this.service.cancel(id, { user: userId });
	}
}
