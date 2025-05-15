import { Module } from '@nestjs/common';
import { FileService } from './file.service';

/**
 * Module that handles file management functionality.
 * Provides services for file operations including upload,
 * download, and manipulation of files within the application.
 * Exposes file-related services to other modules.
 */
@Module({
	imports: [],
	controllers: [],
	providers: [FileService],
	exports: [FileService],
})
export class FileModule {}
