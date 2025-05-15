import { ArgumentMetadata, Injectable, PipeTransform } from '@nestjs/common';
import { NestAuthService } from '../services/auth.service';

@Injectable()
export class ParseJwtToUserPipe implements PipeTransform {
	constructor(private nestAuthService: NestAuthService) {}

	async transform(value: any, metadata: ArgumentMetadata) {
		if (!value || !value.sub) return null;
		const user = await this.nestAuthService.getUserFromJwt(value);
		if (!user) return null;
		const field = metadata.data;

		return field ? user[field] : user;
	}
}
