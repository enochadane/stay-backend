Of course. Here is a comprehensive `README.md` file explaining how to install, configure, and use the `FetcherModule` you've built.

---

# Fetcher Module for NestJS

A reusable NestJS module that provides a custom, configurable fetcher service built on top of `@nestjs/axios`. It automatically logs HTTP requests and responses to the console and can be configured to store detailed logs in an S3-compatible object storage service like DigitalOcean Spaces or AWS S3.

## Features

- **HTTP Client Service**: Provides a `FetcherService` as an easy-to-use wrapper around `@nestjs/axios`.
- **Automatic Logging**: Uses Axios interceptors to log details of every outgoing request, incoming response, and any errors.
- **Configurable Console Logging**: Easily enable/disable console logs and toggle logging of headers and bodies for both requests and responses.
- **S3 Log Storage**: Optionally send structured JSON logs to an S3-compatible bucket, perfect for long-term storage, auditing, and analysis.
- **Log Correlation**: Automatically injects a unique `x-request-id` into request headers and logs, making it simple to trace a single transaction through the system.
- **Dynamic Configuration**: The module is highly configurable via the standard `.register()` method.

## Installation

1.  **Copy Module Files**:
    Copy the entire `fetcher` directory into your NestJS project's `src` folder. The final structure should look like this:

    ```
    src/
    ├── fetcher/
    │   ├── constants.ts
    │   ├── fetcher.module.ts
    │   ├── fetcher.service.ts
    │   ├── logging.interceptors.ts
    │   ├── s3-logger.service.ts
    │   └── interfaces/
    │       └── fetcher.interfaces.ts
    └── ... your other modules (app.module.ts, etc.)
    ```

2.  **Install Dependencies**:
    The module relies on `@nestjs/axios` for HTTP requests, `@aws-sdk/client-s3` for S3 communication, and `uuid` for generating unique request IDs. Install them in your project:

    ```bash
    npm install @nestjs/axios axios @aws-sdk/client-s3 uuid
    npm install -D @types/uuid
    ```

    or using yarn:

    ```bash
    yarn add @nestjs/axios axios @aws-sdk/client-s3 uuid
    yarn add -D @types/uuid
    ```

## Quick Start

1.  **Import and Register the Module**:
    In your root `app.module.ts` (or any feature module), import and register the `FetcherModule`.

    ```typescript
    // src/app.module.ts
    import { Module } from '@nestjs/common';
    import { FetcherModule } from './fetcher/fetcher.module';
    import { AppService } from './app.service';
    import { AppController } from './app.controller';

    @Module({
    	imports: [
    		// Register the module with default settings (console logging enabled)
    		FetcherModule.register({
    			axiosConfig: {
    				baseURL: 'https://api.example.com',
    				timeout: 5000,
    			},
    		}),
    	],
    	providers: [AppService],
    	controllers: [AppController],
    })
    export class AppModule {}
    ```

2.  **Use the Service**:
    Inject `FetcherService` into any of your services or controllers and use it to make HTTP requests.

    ```typescript
    // src/app.service.ts
    import { Injectable } from '@nestjs/common';
    import { FetcherService } from './fetcher/fetcher.service';
    import { firstValueFrom } from 'rxjs';

    @Injectable()
    export class AppService {
    	constructor(private readonly fetcher: FetcherService) {}

    	async fetchUserData(userId: number): Promise<any> {
    		try {
    			// The request and response will be automatically logged to the console
    			const response = await firstValueFrom(this.fetcher.get(`/users/${userId}`));
    			return response.data;
    		} catch (error) {
    			// Errors will also be logged automatically
    			console.error('Failed to fetch user data', error.message);
    			throw error;
    		}
    	}
    }
    ```

## Configuration

The module is configured via the `FetcherModule.register(options)` method. The `options` object has the following properties:

### Logger Configuration (`options.logger`)

#### Console Logging

These options control logging to the NestJS console.

| Property             | Type      | Default | Description                                        |
| -------------------- | --------- | ------- | -------------------------------------------------- |
| `enabled`            | `boolean` | `true`  | Enable or disable all console logging.             |
| `logRequestHeaders`  | `boolean` | `false` | If `true`, logs the headers of outgoing requests.  |
| `logRequestBody`     | `boolean` | `false` | If `true`, logs the body of outgoing requests.     |
| `logResponseHeaders` | `boolean` | `false` | If `true`, logs the headers of incoming responses. |
| `logResponseBody`    | `boolean` | `false` | If `true`, logs the body of incoming responses.    |

#### S3 Logging (`options.logger.s3`)

These options control sending structured JSON logs to an S3-compatible object storage service.

| Property          | Type      | Default           | Description                                                                                                                             |
| ----------------- | --------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `enabled`         | `boolean` | `false`           | Enable or disable all S3 logging.                                                                                                       |
| `bucket`          | `string`  | **(Required)**    | The name of your S3 bucket or DigitalOcean Space.                                                                                       |
| `endpoint`        | `string`  | **(Required)**    | The regional endpoint of your S3 service (e.g., `https://nyc3.digitaloceanspaces.com`). **Do not include the bucket name in this URL.** |
| `accessKeyId`     | `string`  | **(Required)**    | Your S3 access key ID.                                                                                                                  |
| `secretAccessKey` | `string`  | **(Required)**    | Your S3 secret access key.                                                                                                              |
| `region`          | `string`  | **(Required)**    | The region string for your S3 service (e.g., `us-east-1` for AWS, `nyc3` for DigitalOcean).                                             |
| `pathPrefix`      | `string`  | `'fetcher-logs/'` | A prefix for the S3 object key, allowing you to organize logs within your bucket.                                                       |
| `log...Headers`   | `boolean` | (inherits)        | S3-specific flags for logging headers. If not set, they inherit the value from the general console log settings.                        |
| `log...Body`      | `boolean` | (inherits)        | S3-specific flags for logging bodies. If not set, they inherit the value from the general console log settings.                         |

### Axios Configuration (`options.axiosConfig`)

You can pass any standard `AxiosRequestConfig` object to configure the underlying Axios instance used by the `HttpService`.

| Property  | Description                                                                                       |
| --------- | ------------------------------------------------------------------------------------------------- |
| `baseURL` | A base URL that will be prepended to all request paths.                                           |
| `timeout` | Request timeout in milliseconds.                                                                  |
| `headers` | An object of custom headers to be sent with every request (e.g., a static `Authorization` token). |
| `...`     | Any other valid Axios configuration option.                                                       |

## Example: Full Configuration

Here is an example of registering the module with detailed console logging and S3 logging fully enabled.

```typescript
// src/app.module.ts
import { Module } from '@nestjs/common';
import { FetcherModule } from './fetcher/fetcher.module';
// ...

@Module({
	imports: [
		FetcherModule.register({
			// 1. Configure default Axios behavior
			axiosConfig: {
				baseURL: 'https://jsonplaceholder.typicode.com',
				timeout: 10000,
			},
			// 2. Configure the logger
			logger: {
				// Console logging settings
				enabled: true,
				logRequestHeaders: true,
				logRequestBody: true,
				logResponseHeaders: false,
				logResponseBody: true,

				// S3 logging settings
				s3: {
					enabled: true,
					bucket: 'my-app-logs-bucket',
					endpoint: 'https://fra1.digitaloceanspaces.com',
					accessKeyId: process.env.SPACES_KEY, // Use environment variables for secrets!
					secretAccessKey: process.env.SPACES_SECRET,
					region: 'fra1',
					pathPrefix: 'api-gateway/fetcher/',
				},
			},
		}),
	],
	// ...
})
export class AppModule {}
```

## Log Correlation

To make debugging and tracing easier, the module automatically correlates logs for a single HTTP transaction.

- **`x-request-id` Header**: For every outgoing request, the fetcher adds a `x-request-id` header with a unique UUID (e.g., `a1b2c3d4-e5f6-7890-1234-567890abcdef`). If the incoming request to your NestJS app already has this header, it will be propagated.
- **Console Logs**: This ID is printed at the beginning of every log line related to that request.
    ```
    [Request ID: a1b2c3d4-...] GET /todos/1
    [Response ID: a1b2c3d4-...] GET /todos/1 - 200 OK
    ```
- **S3 Logs**: The `requestId` is included in the JSON log payload and is also used to structure the S3 object path, grouping all logs for a single transaction in the same virtual folder.
    ```
    s3://<bucket>/<pathPrefix>/request/a1b2c3d4-.../2025-05-30T...-request.json
    s3://<bucket>/<pathPrefix>/response/a1b2c3d4-.../2025-05-30T...-response.json
    ```
