interface Photo {
	link: string;
}

interface Amenity {
	name: string;
}

interface DescriptionDetails {
	property: string;
	neighborhood: string;
}

interface LocationDetails {
	address: string;
	zip: string;
	neighborhood: string;
	city: string;
	state: string;
	country: string;
	lat: number;
	lng: number;
}

interface RoomInternal {
	id: number;
	name: string;
	description: string;
}

interface RoomPrices {
	base_price: number;
	price_dec: number;
	price_nov: number;
	price_oct: number;
	price_sep: number;
	price_aug: number;
	price_jul: number;
	price_jun: number;
	price_may: number;
	price_apr: number;
	price_mar: number;
	price_feb: number;
	price_jan: number;
}

interface RoomType {
	id: string;
	name: string;
	room_type: string;
	room_size: number;
	room_size_unit: string;
	max_occupancy: number;
	bathroom_type: string;
	rooms: RoomInternal;
	prices: RoomPrices;
	amenities: Amenity[];
	available_at: string; // Consider using Date type if you parse it
	photos: Photo[];
	application_url: string;
}

interface BookingsDetails {
	stay_min: number;
	cancellation_policy: string;
	booking_rules: string;
}

interface ExtraFee {
	name: string;
	description: string;
	mandatory: number; // Or boolean, if 0 and 1 are the only values
	type: string;
	sum: number;
	frequency: string; // The example has "monthly'", you might want to clean this data
}

interface PricesDetails {
	currency: string;
	security_deposit: number;
	security_deposit_type: string;
	extra_fees: ExtraFee[];
}

interface MediaPhotos {
	property: Photo[];
}

interface MediaDetails {
	'3d_tour': string; // Quoted because it starts with a number
	photos: MediaPhotos;
}

interface InstructionsDetails {
	check_in_earliest: string;
	check_in_latest: string;
	check_in_contact_person: string;
	check_in_instructions: string;
	directions: string;
	house_manual: string;
	check_in_telephone_country: string;
	check_in_telephone_number: string;
}

export interface Listing {
	id: number;
	name: string;
	url: string;
	property_type: string;
	property_size: number;
	property_size_unit: string;
	parking: string; // Or string | null, if applicable
	bedrooms: number;
	bathrooms: number;
	residents: number;
	descriptions: DescriptionDetails;
	location: LocationDetails;
	amenities: Amenity[];
	room_types: RoomType[];
	bookings: BookingsDetails;
	prices: PricesDetails;
	media: MediaDetails;
	instructions: InstructionsDetails;
}
