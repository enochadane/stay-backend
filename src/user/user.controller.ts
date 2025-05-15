import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { UserService } from '@/user/user.service';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentToken, CurrentUser, JwtAuthGuard, User } from '@/nest-auth';
import { ValidObjectIdPipe } from '@/core/pipes/valid-object-id.pipe';
import { UpdateUserDto } from './dto/update-user.dto';
import { CreateUserByAdminDto, UpdateUserByAdminDto } from './dto/update-user-by-admin.dto';
import { AuthService } from '@/auth/auth.service';
import { JwtPayload } from '@/auth/auth.types';
import { RoleGuard } from '@/auth/guards/role.guard';
import { UserRole } from './user.schema';
import { FilterUsersDto } from './dto/find-user.dto';
import { ApiFilterQuery } from '@/core/pipes/parse-json.pipe';
import { handleWhereSearchTerm } from '@/core/utils';
import { PartnerService } from '@/aggregator_manager/partner/partner.service';

/**
 * Controller responsible for handling user-related HTTP requests.
 * Provides endpoints for user profile management, admin user operations,
 * and user information retrieval. Implements role-based access control
 * for administrative operations while allowing users to manage their
 * own profiles through authenticated endpoints.
 */
@Controller('users')
@ApiTags('User')
@ApiBearerAuth()
export class UsersController {
	constructor(
		private readonly service: UserService,
		private readonly authService: AuthService,
		private readonly partnerService: PartnerService,
	) {}

	@UseGuards(JwtAuthGuard)
	@Get('me')
	async me(@CurrentUser() user: User) {
		return user;
	}

	@UseGuards(JwtAuthGuard, RoleGuard(UserRole.ADMIN, UserRole.SALE))
	@Get()
	@ApiFilterQuery('filter', FilterUsersDto)
	async find(@Query('filter') filter: FilterUsersDto) {
		const where = handleWhereSearchTerm(filter.where, ['email', 'firstName', 'lastName', 'fullName']) || {};

		const [count, results] = await Promise.all([
			this.service.count(where),
			this.service.find(where, {
				limit: filter.limit || 10,
				skip: filter.skip || 0,
				sort: { [filter.sort?.field || 'createdAt']: filter.sort?.order || -1 },
			}),
		]);

		return { count, results };
	}

	@UseGuards(JwtAuthGuard, RoleGuard(UserRole.ADMIN, UserRole.SALE))
	@Post()
	async createByAdmin(@Body() dto: CreateUserByAdminDto, @CurrentToken() token: JwtPayload) {
		const createdUser = await this.authService.signup({ ...dto, createdBy: token.sub } as any);
		await this.service.syncTier(createdUser._id);

		return createdUser;
	}

	@UseGuards(JwtAuthGuard, RoleGuard(UserRole.ADMIN, UserRole.SALE))
	@Patch(':id')
	async updateByAdmin(@Param('id', new ValidObjectIdPipe()) id: string, @Body() dto: UpdateUserByAdminDto) {
		await this.service.updateOne({ _id: id }, { $set: dto });
		await this.service.syncTier(id);

		return { success: true };
	}

	@UseGuards(JwtAuthGuard)
	@Patch()
	async update(@CurrentUser() user: User, @Body() dto: UpdateUserDto) {
		return this.service.updateOne({ _id: user._id }, { $set: dto });
	}

	@UseGuards(new JwtAuthGuard(true))
	@Get(':id')
	async getById(@Param('id', new ValidObjectIdPipe()) id: string, @CurrentToken() token: JwtPayload) {
		const allowAllFields = [UserRole.ADMIN, UserRole.SALE].includes(token?.role);

		const user = await this.service.findById(id, {
			fields: allowAllFields
				? []
				: ['_id', 'firstName', 'lastName', 'fullName', 'profileImage', 'dba', 'description', 'logo', 'website'],
		});

		const partner = await this.partnerService.findOne({ host: user._id });
		user.partner = partner;

		return user;
	}
}
