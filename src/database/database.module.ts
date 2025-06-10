import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

/**
 * Database configuration module that sets up connections to MongoDB and multiple PostgreSQL databases.
 * Configures Mongoose for primary document storage and TypeORM for connections to legacy
 * database services. Handles multiple connection contexts for inventory, account, and
 * reservation data stored in separate databases. Configuration is loaded dynamically
 * from environment variables for flexibility across deployment environments.
 */
@Module({
	imports: [
		MongooseModule.forRootAsync({
			imports: [ConfigModule],
			inject: [ConfigService],
			useFactory: (config: ConfigService) => {
				return {
					uri: config.get<string>('MONGODB_URI'),
					dbName: config.get<string>('MONGODB_DB_NAME'),
					autoCreate: true,
				};
			},
		}),
		TypeOrmModule.forRootAsync({
			name: 'Inventory',
			imports: [ConfigModule],
			inject: [ConfigService],
			useFactory: (config: ConfigService) => {
				const dbHost = config.get<string>('READ_DB_HOST');
				return {
					name: 'Inventory',
					type: 'postgres',
					host: dbHost,
					port: config.get<number>('READ_DB_PORT'),
					username: config.get<string>('READ_DB_USER'),
					password: config.get<string>('READ_DB_PASS'),
					database: 'inventory_service_api',
					entities: [],
					synchronize: false,
					// SSL disabled for local development
					ssl:
						dbHost === 'localhost'
							? false
							: {
									rejectUnauthorized: false,
								},
				};
			},
		}),
		TypeOrmModule.forRootAsync({
			name: 'Account',
			imports: [ConfigModule],
			inject: [ConfigService],
			useFactory: (config: ConfigService) => {
				const dbHost = config.get<string>('READ_DB_HOST');
				return {
					name: 'Account',
					type: 'postgres',
					host: dbHost,
					port: config.get<number>('READ_DB_PORT'),
					username: config.get<string>('READ_DB_USER'),
					password: config.get<string>('READ_DB_PASS'),
					database: 'accounts_service_api',
					entities: [],
					synchronize: false,
					// SSL disabled for local development
					ssl:
						dbHost === 'localhost'
							? false
							: {
									rejectUnauthorized: false,
								},
				};
			},
		}),
		TypeOrmModule.forRootAsync({
			name: 'Reservation',
			imports: [ConfigModule],
			inject: [ConfigService],
			useFactory: (config: ConfigService) => {
				const dbHost = config.get<string>('READ_DB_HOST');
				return {
					name: 'Reservation',
					type: 'postgres',
					host: dbHost,
					port: config.get<number>('READ_DB_PORT'),
					username: config.get<string>('READ_DB_USER'),
					password: config.get<string>('READ_DB_PASS'),
					database: 'reservations_service_api',
					entities: [],
					synchronize: false,
					// SSL disabled for local development
					ssl:
						dbHost === 'localhost'
							? false
							: {
									rejectUnauthorized: false,
								},
				};
			},
		}),
	],
})
export class DatabaseModule {}
