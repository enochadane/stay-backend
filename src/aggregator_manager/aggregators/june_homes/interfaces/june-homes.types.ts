export interface JuneHomesLead {
	firstName: string;
	lastName: string;
	email: string;
	phone?: string;
	message?: string;
	propertyId: string;
	moveInDate?: string; // ISO date string
	moveOutDate?: string; // ISO date string
	furnishingPreference?: 'furnished' | 'unfurnished';
}

interface JuneHomesPhoto {
	link: string;
}

interface JuneHomesAmenity {
	name: string;
}

interface JuneHomesPricing {
	base_price: number;
	price_jan?: number;
	price_feb?: number;
	price_mar?: number;
	price_apr?: number;
	price_may?: number;
	price_jun?: number;
	price_jul?: number;
	price_aug?: number;
	price_sep?: number;
	price_oct?: number;
	price_nov?: number;
	price_dec?: number;
}

interface JuneHomesRoom {
	id: number;
	name: string;
	description: string;
}

export interface JuneHomesAddress {
	street: string;
	city: string;
	state: string;
	zip: string;
	country: string;
	latitude?: number;
	longitude?: number;
}

export interface JuneHomesProperty {
	id: string;
	name: string;
	room_type: string;
	room_size?: number;
	room_size_unit?: string;
	max_occupancy: number;
	bathroom_type: string;
	rooms: JuneHomesRoom;
	prices: JuneHomesPricing;
	amenities: JuneHomesAmenity[];
	available_at: string;
	photos: JuneHomesPhoto[];
	application_url: string;
	address: JuneHomesAddress;
	bedrooms: number;
	description?: string;
}

export interface JuneHomesLeadResponse {
	id: string;
	status: 'pending' | 'approved' | 'rejected';
	createdAt: string;
}
