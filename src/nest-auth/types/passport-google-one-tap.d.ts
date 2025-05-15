declare module 'passport-google-one-tap' {
	import { Strategy as PassportStrategy } from 'passport';

	export interface GoogleOneTapStrategyOptions {
		clientID: string;
		clientSecret: string;
		verifyCsrfToken?: boolean;
	}

	export class GoogleOneTapStrategy extends PassportStrategy {
		constructor(options: GoogleOneTapStrategyOptions);
	}
}
