import Joi from 'joi';

const SCHEDULE_NEVER = '0 0 0 1 1 1' as const;

export const ConfigurationSchema = Joi.object({
	/* General */
	ENVIRONMENT: Joi.string().required(),
	PORT: Joi.number().required(),
	CLIENT_URL: Joi.string().required(),
	ASSETS_URL: Joi.string().required(),

	/* Authentication */
	JWT_SECRET: Joi.string().required().description('The secret key used to sign JWT tokens'),
	ACCESS_TOKEN_EXPIRY: Joi.string().default('1d').description('The expiry time for access tokens'),
	REFRESH_TOKEN_EXPIRY: Joi.string().default('30d').description('The expiry time for refresh tokens'),

	/* Google OAuth */
	GOOGLE_CLIENT_ID: Joi.string().required().description('The Google OAuth client ID'),
	GOOGLE_CLIENT_SECRET: Joi.string().required().description('The Google OAuth client secret'),
	GOOGLE_CALLBACK_URL: Joi.string().required().description('The Google OAuth callback URL'),

	/* Database */
	/* Mongo */
	MONGODB_URI: Joi.string().required(),
	MONGODB_DB_NAME: Joi.string().required(),
	/* Postgressql */
	READ_DB_USER: Joi.string().required(),
	READ_DB_PASS: Joi.string().required(),
	READ_DB_HOST: Joi.string().required(),
	READ_DB_PORT: Joi.number().required(),

	/* Redawning */
	REDAWNING_API_URL: Joi.string().required(),
	REDAWNING_API_KEY: Joi.string().required(),
	REDAWNING_HOST_ID: Joi.string().required(),
	REDAWNING_IMPORT_ALL_LISTINGS: Joi.boolean().default(false),
	REDAWNING_CHANGES_INITIALIZED_DATE: Joi.string().default(
		new Date(new Date().getTime() - 1000 * 60 * 60 * 24 * 7).toISOString().slice(0, 10),
	),
	REDAWNING_IMPORT_CHANGE_SCHEDULE: Joi.string().default(SCHEDULE_NEVER),
	REDAWNING_IMPORT_ALL_SCHEDULE: Joi.string().default(SCHEDULE_NEVER),
	REDAWNING_STATUS_SYNC_SCHEDULE: Joi.string().default(SCHEDULE_NEVER),
	REDAWNING_QUOTE_TTL: Joi.number().default(60 * 10),

	/* Booking.com */
	BOOKING_COM_API_URL: Joi.string().required(),
	BOOKING_COM_AFFILIATE_ID: Joi.string().required(),
	BOOKING_COM_KEY: Joi.string().required(),

	/* Stayapp */
	STAYAPP_QUOTE_TTL: Joi.number().default(60 * 60 * 2),
	STAYAPP_IMPORT_CHANGE_SCHEDULE: Joi.string().default(SCHEDULE_NEVER),
	EXPIRE_OLD_BY_REQUEST_BOOKINGS_SCHEDULE: Joi.string().default(SCHEDULE_NEVER),

	/* Payment */
	STRIPE_SECRET_KEY: Joi.string().required(),
	STRIPE_WEBHOOK_SECRET_KEY: Joi.string().required(),

	/* Email */
	SENDGRID_API_KEY: Joi.string().required(),
	FROM_EMAIL: Joi.string().default('no-reply@stayapp.co'),
	FROM_EMAIL_NAME: Joi.string().default('Stay'),
	SUPPORT_EMAIL: Joi.string().default('contact@stayapp.com'),
	SUPPORT_EMAIL_NAME: Joi.string().default('Stay'),
	FINANCE_EMAIL: Joi.string().default('finance@stayapp.com'),
	FINANCE_EMAIL_NAME: Joi.string().default('Stay'),
	SALES_EMAIL: Joi.string().default('sales@stayapp.com'),
	SALES_EMAIL_NAME: Joi.string().default('Stay'),
	SEND_BOOKING_EMAIL_TO_FINANCE: Joi.boolean().default(false),
	BCC_INQUIRY_EMAIL: Joi.string().default('inquiries@stayapp.co'),

	/* Sync Calendar */
	SYNC_CALENDAR_SCHEDULE: Joi.string().default(SCHEDULE_NEVER),

	TWILIO_ACCOUNT_SID: Joi.string().required(),
	TWILIO_AUTH_TOKEN: Joi.string().required(),
	TWILIO_FROM_PHONE_NO: Joi.string().required(),
	MIGRATE_GUEST_BOOKINGS: Joi.string().default(SCHEDULE_NEVER),
	KLAVIYO_PRIVATE_API_KEY: Joi.string().required(),
	KLAVIYO_DEFAULT_LIST: Joi.string().required(),
	KLAVIYO_FEED_SYNC_SCHEDULE: Joi.string().default(SCHEDULE_NEVER),

	/* Storage */
	STORAGE_ENDPOINT: Joi.string().required(),
	STORAGE_ACCESS_KEY_ID: Joi.string().required(),
	STORAGE_SECRET_ACCESS_KEY: Joi.string().required(),
	BUCKET: Joi.string().required(),

	META_FEED_SYNC_SCHEDULE: Joi.string().default(SCHEDULE_NEVER),

	/* Listings from price */
	MIGRATION_LISTINGS_FROM_PRICE_SCHEDULE: Joi.string().default(SCHEDULE_NEVER),

	/* ImageKit */
	IMAGEKIT_PUBLIC_KEY: Joi.string().required().description('ImageKit public key'),
	IMAGEKIT_PRIVATE_KEY: Joi.string().required().description('ImageKit private key'),
	IMAGE_KIT_FOLDER: Joi.string().required().description('ImageKit folder'),
	IMAGEKIT_URL_ENDPOINT: Joi.string()
		.uri({ scheme: ['https'] })
		.required()
		.description('ImageKit URL endpoint'),

	/* Aggregator */
	AGGREGATOR_IMPORT_ALL_SCHEDULE: Joi.string()
		.default(SCHEDULE_NEVER)
		.description('Schedule for importing all listings from aggregators'),

	/* Owner Rez */
	OWNER_REZ_API_URL: Joi.string().required(),

	/* Nextpax */
	NEXTPAX_API_URL: Joi.string()
		.uri({ scheme: ['https'] })
		.required()
		.description('Nextpax API URL'),
	NEXTPAX_AUTH_URL: Joi.string()
		.uri({ scheme: ['https'] })
		.required()
		.description('Nextpax Auth URL'),
	NEXTPAX_CLIENT_ID: Joi.string().required().description('Nextpax Client ID'),
	NEXTPAX_CLIENT_SECRET: Joi.string().required().description('Nextpax Client Secret'),

	/* Rentals United */
	RENTALS_UNITED_API_URL: Joi.string()
		.uri({ scheme: ['https'] })
		.required(),

	DATADOG_API_KEY: Joi.string().description('Datadog API Key'),
	DATADOG_SERVER_SITE: Joi.string().default('datadoghq.com').description('Datadog Server Site'),

	SWAGGER: Joi.boolean().default(true).description('Enable Swagger documentation'),
});
