import { JuneHomesRoom } from './junehomes-room.dto';

export interface IJuneHomesListing {
	id: number;
	name: string;
	url: string;
	property_type: string;
	property_size: number;
	property_size_unit: string;
	bedrooms: number;
	city: string;
	state: string;
	zip: string;
	country: string;
	latitude: number;
	longitude: number;
	description: string;
	amenities: { name: string }[];
	photos: { link: string }[];
	images: { link: string }[];
	rooms: JuneHomesRoom[];
	application_url: string;
	available_at: string;
	timezone: string;
	future_booking_months: number;
	timezone_offset: number;
	last_availability_update: string;
	created: string;
	updated: string;
	calendar: any;
	custom_rates: any;
	fee_schedules: any;
	booking_type: string;
}
