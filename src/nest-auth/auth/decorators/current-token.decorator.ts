import { ParseJwtPipe } from '../pipes/parse-jwt.pipe';
import { GetJwtPayload } from './current-user.decorator';

export const CurrentToken = (options?: any) => {
	const result = GetJwtPayload(options, ParseJwtPipe);
	return result;
};
