import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { ParseJwtToUserPipe } from '../pipes/parse-jwt-to-user.pipe';

export const GetGqlJwtPayload = createParamDecorator((data: unknown, context: ExecutionContext) => {
	const ctx = GqlExecutionContext.create(context);
	const req = ctx.getContext().req;
	return req.jwtPayload;
});

export const GqlCurrentUser = (options?: any) => {
	const result = GetGqlJwtPayload(options, ParseJwtToUserPipe);
	return result;
};
