import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { AppLogger } from '../app.logger';

/**
 * Middleware for redirecting users to their session after authentication.
 * This class implements the logic to check user sessions and redirect
 * users to the appropriate routes based on their authentication status.
 * It enhances user experience by ensuring seamless navigation within the application.
 */
@Injectable()
export class RedirectToSessionMiddleware implements NestMiddleware {
	private readonly logger = new AppLogger(RedirectToSessionMiddleware.name);

	use(req: Request, res: Response, next: NextFunction): void {
		const { session } = req as any;
		session['returnTo'] = req.query.redirect_uri || req.query.redirect_url || req.query.return_to;
		session.save(next);
	}
}
