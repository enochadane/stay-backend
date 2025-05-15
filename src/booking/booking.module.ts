import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BookingService } from '@/booking/booking.service';
import { Booking, BookingSchema } from './booking.schema';
import { V3Module } from '@/v3/v3.module';
import { PaymentModule } from '@/payment/payment.module';
import { BookingController } from '@/booking/booking.controller';
import { QuoteModule } from '@/quote/quote.module';
import { EmailModule } from '@/email/email.module';
import { BookingCommunicationService } from './communication/booking-communication.service';
import { BookingRefund, BookingRefundSchema } from './refund/booking-refund.schema';
import { BookingRefundService } from '@/booking/refund/booking-refund.service';
import { GuestModule } from '@/guest/guest.module';
import { UserModule } from '@/user/user.module';
import { SMSModule } from '@/sms/sms.module';
import { ListingModule } from '@/inventory/listing/listing.module';
import { AggregatorManagerModule } from '@/aggregator_manager/aggregator-manager.module';

/**
 * Module that encapsulates booking management functionality.
 * Configures the Booking schema with Mongoose, provides booking-related services,
 * and exposes HTTP endpoints through the BookingController.
 */
@Module({
	imports: [
		MongooseModule.forFeature([
			{ name: Booking.name, schema: BookingSchema },
			{ name: BookingRefund.name, schema: BookingRefundSchema },
		]),
		forwardRef(() => ListingModule),
		forwardRef(() => PaymentModule),
		forwardRef(() => AggregatorManagerModule),
		forwardRef(() => V3Module),
		forwardRef(() => QuoteModule),
		forwardRef(() => EmailModule),
		forwardRef(() => GuestModule),
		forwardRef(() => UserModule),
		forwardRef(() => SMSModule),
	],
	providers: [BookingService, BookingRefundService, BookingCommunicationService],
	exports: [BookingService, BookingCommunicationService],
	controllers: [BookingController],
})
export class BookingModule {}
