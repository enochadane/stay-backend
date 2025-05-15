import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { ParseJwtToUserPipe } from '../pipes/parse-jwt-to-user.pipe';
import { JwtPayload } from '../payload.type';

export const GetJwtPayload = createParamDecorator((data: unknown, ctx: ExecutionContext) => {
	console.log(data);
	const req = ctx.switchToHttp().getRequest();
	return req.jwtPayload as JwtPayload;
});

export const CurrentUser = (options?: any) => {
	const result = GetJwtPayload(options, ParseJwtToUserPipe);
	return result;
};
