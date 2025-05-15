import { Injectable, Logger, PipeTransform } from '@nestjs/common';
import { NestAuthService } from '../services/auth.service';
import { JwtPayload } from '../payload.type';

@Injectable()
export class ParseJwtPipe implements PipeTransform {
	private readonly logger = new Logger(ParseJwtPipe.name);
	constructor(private readonly authService: NestAuthService) {}

	transform(value: any): JwtPayload | null {
		if (!value) return null;
		if (typeof value === 'string') {
			try {
				value = this.authService.decodeToken(value);
				return value;
			} catch {
				this.logger.warn('Invalid jwt');
			}
		}
		return value;
	}
}
