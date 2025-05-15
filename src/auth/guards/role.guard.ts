import { CanActivate, ExecutionContext, Type } from '@nestjs/common';
import { UserRole } from '@/user/user.schema';
import { AuthGuard } from '@nestjs/passport';

export function RoleGuard(...roles: UserRole[]): Type<CanActivate> {
	class RoleGuardMixin extends AuthGuard('jwt') {
		async canActivate(context: ExecutionContext): Promise<boolean> {
			// First perform JWT authentication
			const result = await super.canActivate(context);
			if (!result) {
				return false;
			}

			const request = context.switchToHttp().getRequest();
			const user = request.user;

			// Check if user has required role
			return user && user.role && roles.includes(user.role);
		}
	}

	return RoleGuardMixin;
}
