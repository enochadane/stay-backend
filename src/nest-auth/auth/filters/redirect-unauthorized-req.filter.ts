import { ExceptionFilter, Catch, ArgumentsHost, HttpException, Inject } from '@nestjs/common';
import { Response, Request } from 'express';
import { DEFAULT_UNAUTHORIZED_REDIRECT } from '../auth.constants';

@Catch(HttpException)
export class RedirectUnauthorizedRequestFilter implements ExceptionFilter {
	constructor(
		@Inject(DEFAULT_UNAUTHORIZED_REDIRECT)
		private readonly defaultRedirect: string,
	) {}
	catch(exception: HttpException, host: ArgumentsHost) {
		const ctx = host.switchToHttp();
		const response = ctx.getResponse<Response>();
		const request = ctx.getRequest<Request>();
		const redirect = request.query.unauthorizedRedirect || this.defaultRedirect;
		const status = exception.getStatus();
		response.status(status).redirect(redirect.toString());
	}
}
