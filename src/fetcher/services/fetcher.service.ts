import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
// AxiosRequestConfig and AxiosResponse are already imported from axios in logging.interceptors.ts
// We can re-import them here if needed, or rely on their transitive availability if this file is part of the same compilation unit.
// For clarity, let's ensure they are available.
import { AxiosRequestConfig, AxiosResponse } from 'axios';
import { Observable } from 'rxjs';

@Injectable()
export class FetcherService {
	constructor(
		// This HttpService instance will be the one configured with logging interceptors (console + S3)
		private readonly httpService: HttpService,
	) {}

	get<T = any>(url: string, config?: AxiosRequestConfig): Observable<AxiosResponse<T>> {
		return this.httpService.get<T>(url, config);
	}

	post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Observable<AxiosResponse<T>> {
		return this.httpService.post<T>(url, data, config);
	}

	put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Observable<AxiosResponse<T>> {
		return this.httpService.put<T>(url, data, config);
	}

	delete<T = any>(url: string, config?: AxiosRequestConfig): Observable<AxiosResponse<T>> {
		return this.httpService.delete<T>(url, config);
	}

	patch<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Observable<AxiosResponse<T>> {
		return this.httpService.patch<T>(url, data, config);
	}

	head<T = any>(url: string, config?: AxiosRequestConfig): Observable<AxiosResponse<T>> {
		return this.httpService.head<T>(url, config);
	}

	options<T = any>(url: string, config?: AxiosRequestConfig): Observable<AxiosResponse<T>> {
		return this.httpService.request({
			method: 'OPTIONS',
			url,
			...config,
		});
	}

	get axiosRef() {
		return this.httpService.axiosRef;
	}
}
