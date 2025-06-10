import { Injectable, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { CreateLeadDto } from '../dto/lead.dto'; // Already imported above
import { JUNE_HOMES_API_CONFIG } from '../constants/june-homes.config'; // Already imported above

@Injectable()
export class JuneHomesApiService {
	private readonly logger = new Logger(JuneHomesApiService.name);

	constructor(private readonly httpService: HttpService) {}

	async createLead(leadData: CreateLeadDto): Promise<any> {
		const url = `${JUNE_HOMES_API_CONFIG.baseUrl}${JUNE_HOMES_API_CONFIG.createLeadEndpoint}`;
		const headers = {
			'X-API-KEY': JUNE_HOMES_API_CONFIG.apiKey,
			'Content-Type': 'application/json',
		};

		this.logger.log(`Attempting to create lead at ${url} with data: ${JSON.stringify(leadData)}`);

		// Perform custom validation for email/phone requirement if not handled by class-validator strictly enough
		const customValidationError = leadData.validate();
		if (customValidationError) {
			this.logger.error(`Custom validation failed: ${customValidationError}`);
			throw new HttpException(
				{
					status: 'validation_error',
					message: customValidationError,
					errors: [{ detail: customValidationError }],
					code: 'invalid',
					status_code: HttpStatus.BAD_REQUEST,
				},
				HttpStatus.BAD_REQUEST,
			);
		}

		try {
			const response = await firstValueFrom(
				this.httpService.post(url, leadData, { headers }).pipe(
					map((res) => {
						this.logger.log(
							`Successfully created lead. Response status: ${res.status}, data: ${JSON.stringify(res.data)}`,
						);
						return res.data;
					}),
					catchError((error) => {
						this.logger.error(
							`Error creating lead. Status: ${error.response?.status}. Data: ${JSON.stringify(error.response?.data)}`,
							error.stack,
						);
						if (error.response) {
							// API responded with an error status code
							throw new HttpException(
								error.response.data || {
									message: 'An unexpected error occurred with the June Homes API.',
								},
								error.response.status || HttpStatus.INTERNAL_SERVER_ERROR,
							);
						} else if (error.request) {
							// The request was made but no response was received
							this.logger.error('No response received from June Homes API.');
							throw new HttpException(
								{ message: 'No response from June Homes API. Check network or API status.' },
								HttpStatus.SERVICE_UNAVAILABLE,
							);
						} else {
							// Something happened in setting up the request that triggered an Error
							this.logger.error(`Error setting up request to June Homes API: ${error.message}`);
							throw new HttpException(
								{ message: `Error setting up request: ${error.message}` },
								HttpStatus.INTERNAL_SERVER_ERROR,
							);
						}
					}),
				),
			);
			return response;
		} catch (error) {
			// This catch block is for errors re-thrown by the catchError or other synchronous errors
			if (error instanceof HttpException) {
				throw error; // Re-throw HttpException as is
			}
			// For any other unexpected errors
			this.logger.error(`Unexpected error in createLead: ${error.message}`, error.stack);
			throw new HttpException(
				{ message: 'An unexpected internal error occurred.' },
				HttpStatus.INTERNAL_SERVER_ERROR,
			);
		}
	}
}
