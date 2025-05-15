import { RequestWithRawBody } from '@/core/types';
import { json } from 'body-parser';
import { Response } from 'express';

function rawBodyMiddleware() {
	return json({
		verify: (request: RequestWithRawBody, response: Response, buffer: Buffer) => {
			if (request.url === '/api/v4/payment-webhooks' && Buffer.isBuffer(buffer)) {
				request.rawBody = Buffer.from(buffer);
			}
			return true;
		},
	});
}

export default rawBodyMiddleware;
