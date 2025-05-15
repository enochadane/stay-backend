import { Base, BaseSchema, BaseSchemaFactory } from '@/base/base.schema';
import { Ref } from '@/core/decorators/ref.decorator';
import { Prop } from '@nestjs/mongoose';
import mongoose, { HydratedDocument } from 'mongoose';
import { Listing } from '../inventory/listing/listing.schema';

export type SyncCalendarDocument = HydratedDocument<SyncCalendar>;

/**
 * Schema class representing calendar synchronization records.
 * Extends the Base class to store information about external
 * calendar feeds and their synchronization status.
 *
 * Key features:
 * - Links to associated property listing
 * - Tracks calendar feed URL and name
 * - Monitors sync status and last sync time
 * - Error tracking with retry mechanism
 * - Support for legacy record IDs
 * - Enable/disable functionality for sync control
 */
@BaseSchema()
export class SyncCalendar extends Base {
	@Ref(Listing)
	listing: Listing | mongoose.Types.ObjectId;

	@Prop()
	name: string;

	@Prop()
	url: string;

	@Prop({ default: true })
	enabled?: boolean;

	@Prop()
	lastSyncAt?: Date;

	@Prop()
	oldRecId?: string;

	@Prop({ type: mongoose.Schema.Types.Mixed })
	error?: any;

	@Prop({ default: 0 })
	retries?: number;

	constructor(data?: Partial<SyncCalendar>) {
		super(data);
		Object.assign(this, data || {});
	}
}

export const SyncCalendarSchema = BaseSchemaFactory.createForClass(SyncCalendar);

// SyncCalendarSchema.index({ listing: 1, url: 1, enabled: 1 }, { unique: true });
