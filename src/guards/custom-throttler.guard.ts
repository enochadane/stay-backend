import { ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerGuard, ThrottlerOptions, ThrottlerStorageService } from '@nestjs/throttler';
import { Reflector } from '@nestjs/core';

@Injectable()
export class CustomThrottlerGuard extends ThrottlerGuard {
	private readonly pathsToExclude: RegExp[];
	// Standard UUID pattern: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
	private readonly uuidPattern = '[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}';

	constructor(
		// These parameters are injected by NestJS DI based on ThrottlerModule configuration
		protected readonly options: ThrottlerOptions[],
		protected readonly storageService: ThrottlerStorageService,
		protected readonly reflector: Reflector,
	) {
		super(options, storageService, reflector);

		// Define regexes for paths to exclude from throttling
		// These regexes are compiled once in the constructor for performance.
		this.pathsToExclude = [
			// Matches /api/v3/property-listings/{uuid}/custom-amenity-details
			new RegExp(`^\/api\/v3\/property-listings\/${this.uuidPattern}\/custom-amenity-details$`),
			// Matches /api/v3/property-listings/{uuid}/details
			new RegExp(`^\/api\/v3\/property-listings\/${this.uuidPattern}\/details$`),
			// Matches /api/v3/property-listings/{uuid}
			new RegExp(`^\/api\/v3\/property-listings\/${this.uuidPattern}$`),
			// Matches /api/v3/property-listings (exactly, for the list endpoint, handles query params implicitly as request.path does not include them)
			new RegExp(`^\/api\/v3\/property-listings$`),
		];
	}

	async canActivate(context: ExecutionContext): Promise<boolean> {
		const request = context.switchToHttp().getRequest();

		// If request object is not available (e.g., non-HTTP context like WebSockets, or an error),
		// fall back to default behavior of the ThrottlerGuard.
		if (!request) {
			return super.canActivate(context);
		}

		const path = request.path;

		// Ensure path is a string before attempting regex test.
		// If path is not a string, fall back to default behavior.
		if (typeof path !== 'string') {
			return super.canActivate(context);
		}

		// Check if the current request path matches any of the exclusion patterns.
		for (const regex of this.pathsToExclude) {
			if (regex.test(path)) {
				return true; // Return true to skip throttling for this request.
			}
		}

		// If no exclusion pattern matches, proceed with the standard throttling mechanism.
		return super.canActivate(context);
	}
}
