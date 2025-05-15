import { Module } from '@nestjs/common';
import { PictureService } from './picture.service';
import { PictureController } from './picture.controller';

@Module({
	controllers: [PictureController],
	providers: [PictureService],
	exports: [PictureService],
})
export class PictureModule {
	/**
	 * Module for managing picture functionalities within the application.
	 * This module encapsulates all components, services, and controllers related to
	 * picture management, providing a cohesive structure for handling picture data.
	 * It promotes modularity and separation of concerns, ensuring that picture-related
	 * operations are efficiently managed and easily maintainable.
	 */
}
