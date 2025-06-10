export interface JuneHomesRoom {
	id: string;
	name: string;
	type: string;
	size?: number;
	size_unit?: string;
	max_occupancy: number;
	bathroom_type: string;
	prices: Record<string, number>;
	amenities: Array<{ name: string }>;
	available_at: string;
	photos: Array<{ link: string }>;
	application_url: string;
	bed_type?: string;
}
