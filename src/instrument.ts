// Import with `const Sentry = require("@sentry/nestjs");` if you are using CJS
import * as Sentry from '@sentry/nestjs';

Sentry.init({
	dsn: 'https://c34054eef56093b2470a6ac2211ee1cd@o4509430554492928.ingest.us.sentry.io/4509430555869184',

	// Setting this option to true will send default PII data to Sentry.
	// For example, automatic IP address collection on events
	sendDefaultPii: true,
	environment: process.env.ENVIRONMENT,
});
