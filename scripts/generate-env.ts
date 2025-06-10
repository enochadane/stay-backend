// scripts/generate-env.ts
import { ConfigurationSchema } from '../src/config/configuration';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import * as Joi from 'joi';

const SKIP_ENVS = ['DATADOG_API_KEY', 'DATADOG_SERVER_SITE'];

const LOCAL_DEFAULTS: Record<string, string | number | boolean> = {
	ENVIRONMENT: 'local',
	PORT: 3200,
	API_URL: 'localhost:3200',
	CLIENT_URL: 'localhost:3000',
	ASSETS_URL: 'localhost:3000',

	// Mongo
	MONGODB_URI: 'mongodb://stayapp_local:testing123@localhost:27017/',
	MONGODB_DB_NAME: 'stayapp',

	// Postgres
	READ_DB_HOST: 'localhost',
	READ_DB_PORT: 5440,
	READ_DB_USER: 'stayapp_local_pg',
	READ_DB_PASS: 'staypgpass',

	// JWT Data
	ACCESS_TOKEN_EXPIRY: '1d',
	REFRESH_TOKEN_EXPIRY: '30d',

	// Google OAuth
	GOOGLE_CLIENT_ID: '{invalid}.apps.googleusercontent.com',
	GOOGLE_CLIENT_SECRET: '{google-secret}',
	GOOGLE_CALLBACK_URL: 'http://localhost:3000/api/v4/auth/google/callback',

	// Redawning
	REDAWNING_API_URL: 'https://test.api.redawning.com/papi-v1',
	REDAWNING_API_KEY: '{redawning-key}',
	REDAWNING_HOST_ID: '{redawning-host-id}',

	// // Booking.com
	BOOKING_COM_API_URL: 'https://demandapi.booking.com/3.1',
	BOOKING_COM_AFFILIATE_ID: '{booking-com-affiliate-id}',
	BOOKING_COM_KEY: '{booking-com-key}',

	// // Payment
	STRIPE_SECRET_KEY: '{stripe-secret-key}',
	STRIPE_WEBHOOK_SECRET_KEY: '{stripe-webhook-secret-key}',

	SENDGRID_API_KEY: '{sendgrid-key}',

	TWILIO_ACCOUNT_SID: 'AC{twilio-account-sid}',
	TWILIO_AUTH_TOKEN: '{twilio-auth-token}',
	TWILIO_FROM_PHONE_NO: '{twilio-from-phone-no}',

	KLAVIYO_DEFAULT_LIST: '{klaviyo-default-list}',
	KLAVIYO_PRIVATE_API_KEY: '{klaviyo-private-api-key}',

	STORAGE_BUCKET: '{storage-bucket}',
	STORAGE_REGION: '{storage-region}',
	STORAGE_ENDPOINT: '{storage-endpoint}',
	STORAGE_ACCESS_KEY_ID: '{storage-access-key-id}',
	STORAGE_SECRET_ACCESS_KEY: '{storage-secret-access-key}',
	BUCKET: '{storage-bucket}',

	IMAGEKIT_PRIVATE_KEY: '{imagekit-private-key}',
	IMAGEKIT_PUBLIC_KEY: '{imagekit-public-key}',
	IMAGEKIT_URL_ENDPOINT: 'https://ik.imagekit.io/stay',
	IMAGE_KIT_FOLDER: '{imagekit-folder}',

	OWNER_REZ_API_URL: 'https://fast.ownerrez.com',

	NEXTPAX_API_URL: 'https://distribution.sandbox.nextpax.app/api/v1',
	NEXTPAX_AUTH_URL: 'https://distribution.sandbox.nextpax.app/auth/realms/sandbox-api/protocol/openid-connect/token',
	NEXTPAX_CLIENT_ID: '{nextpax-client-id}',
	NEXTPAX_CLIENT_SECRET: '{nextpax-client-secret}',

	RENTALS_UNITED_API_URL: 'https://api.rentalsunited.com',

	SWAGGER: true,

	// JuneHomes
	JUNE_HOMES_COLIVING_FEED_URL: 'https://junehomes.com/api/v1/residences/feeds/coliving/viL8GrIUm3wrOFU/',
};

function generateRandomSecret(length = 32): string {
	return crypto.randomBytes(length).toString('hex');
}

// Resolve the value for a key
function resolveValue(key: string, schema: Joi.Schema): string | number | boolean | undefined {
	if (key in LOCAL_DEFAULTS) {
		return LOCAL_DEFAULTS[key];
	}

	if (key === 'JWT_SECRET') {
		return generateRandomSecret();
	}

	const { value, error } = schema.validate(undefined);
	if (!error && value !== undefined) {
		return value;
	}

	return undefined;
}

// Determine if a key should be included (required or no default)
// function shouldIncludeKey(key: string, schema: Joi.Schema): boolean {
// 	const description = schema.describe() as Joi.Description & { flags?: { presence?: string; default?: string } };
// 	const isRequired = description.flags?.presence === 'required';
// 	const hasNoDefault = description.flags?.default === undefined;
// 	return isRequired && hasNoDefault;
// }

// Generate the .env file
function generateEnvFile({ filename = '.env.local' } = {}) {
	const outputPath = path.join(process.cwd(), filename);
	if (fs.existsSync(outputPath)) {
		console.warn(`⚠️  ${filename} already exists at ${outputPath}. File not overwritten.`);
		return;
	}

	const schemaDescription = ConfigurationSchema.describe().keys;
	const keys = Object.keys(schemaDescription);

	const lines: string[] = [];

	for (const key of keys) {
		if (SKIP_ENVS.includes(key)) {
			continue; // Skip keys that are not needed locally
		}
		const keySchema = ConfigurationSchema.extract(key);
		const value = resolveValue(key, keySchema);
		lines.push(`${key}=${value ?? ''}`);
	}

	const envContent = lines.join('\n');

	fs.writeFileSync(outputPath, envContent, { encoding: 'utf8' });
	console.log(`✅ ${filename} generated at ${outputPath}`);
}

generateEnvFile({ filename: '.env.local' });
