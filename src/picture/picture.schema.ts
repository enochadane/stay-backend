import { BaseSchema, BaseSchemaFactory } from '@/core/base/base.schema';
import { Base } from '@/core/base/base.schema';
import { Prop } from '@nestjs/mongoose';
import { Transform } from 'class-transformer';
import { HydratedDocument } from 'mongoose';

export type PictureDocument = HydratedDocument<Picture>;

/**
 * Class representing version information for pictures.
 * Extends the Base class to provide version tracking for
 * different variations of images, including naming and
 * metadata management for each version.
 */
@BaseSchema()
class VersionInfo extends Base {
	@Prop()
	name: string;

	constructor(data?: Partial<VersionInfo>) {
		super(data);
		Object.assign(this, data || {});
	}
}

/**
 * Class representing a picture entity in the system.
 * Extends the Base class to provide comprehensive image management,
 * including file metadata, dimensions, versions, and URLs.
 * Handles both original and processed (e.g., thumbnail) versions
 * of images with proper transformation support.
 */
@BaseSchema()
export class Picture extends Base {
	@Prop()
	fileId: string;

	@Prop()
	name: string;

	@Prop()
	size: number;

	@Prop({ type: { id: String, name: String } })
	@Transform(({ value }) => value && new VersionInfo(value))
	versionInfo: { id: string; name: string };

	@Prop()
	filePath: string;

	@Prop()
	url: string;

	@Prop()
	fileType: string;

	@Prop()
	height: number;

	@Prop()
	width: number;

	@Prop()
	orientation?: number;

	@Prop()
	thumbnailUrl: string;

	@Prop()
	oldRecId?: string;

	@Prop()
	originalUrl?: string;

	constructor(data?: Partial<Picture>) {
		super(data);
		data.versionInfo = undefined;
		Object.assign(this, data || {});
	}
}

export const PictureSchema = BaseSchemaFactory.createForClass(Picture);
