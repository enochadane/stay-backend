// cspell:words junehomes
import { Injectable, OnModuleInit } from '@nestjs/common';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import { JuneHomesService } from './june-homes.service';
import { AppLogger } from '@/app.logger';

@Injectable()
export class JuneHomesCronService implements OnModuleInit {
	private readonly logger = new AppLogger(JuneHomesCronService.name);
	private readonly CRON_JOB_NAME = 'june-homes-feed-sync';
	private readonly CRON_SCHEDULE = '0 0 * * *'; // Run at midnight every day

	constructor(
		private readonly schedulerRegistry: SchedulerRegistry,
		private readonly juneHomesService: JuneHomesService,
	) {}

	onModuleInit() {
		this.scheduleFeedSync();
	}

	private scheduleFeedSync() {
		try {
			const job = new CronJob(this.CRON_SCHEDULE, () => this.syncFeedData());

			this.schedulerRegistry.addCronJob(this.CRON_JOB_NAME, job);
			job.start();

			this.logger.log(`Scheduled ${this.CRON_JOB_NAME} to run at ${this.CRON_SCHEDULE}`);

			// Run immediately on startup
			this.syncFeedData().catch((error) => this.logger.error('Initial feed sync failed', error));
		} catch (error) {
			this.logger.error('Failed to schedule feed sync job', error);
			throw error;
		}
	}

	private async syncFeedData() {
		try {
			this.logger.log('Starting June Homes feed sync');

			await this.juneHomesService.syncJunHomesToDBListing();

			this.logger.log('June Homes feed sync completed successfully');
		} catch (error) {
			this.logger.error('Failed to sync June Homes feed', error);
			throw error;
		}
	}
}
