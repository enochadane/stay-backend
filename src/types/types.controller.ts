import { Controller, Get, Param, NotFoundException } from '@nestjs/common';
import bathrooms from './data/bathrooms';
import beds from './data/beds';
import bookingProcessOptions from './data/booking-process-options';
import eventParties from './data/event-parties';
import petOptions from './data/pet-options';
import propertyTypes from './data/property-types';
import rates from './data/rates';
import roomTypes from './data/room-types';

const typesMap: Record<string, any> = {
	bathrooms,
	beds,
	'booking-process-options': bookingProcessOptions,
	'event-parties': eventParties,
	'pet-options': petOptions,
	'property-types': propertyTypes,
	rates,
	'room-types': roomTypes,
};

@Controller('types')
export class TypesController {
	@Get()
	getAllTypes(): string[] {
		return Object.keys(typesMap);
	}

	@Get(':type')
	getType(@Param('type') type: string): any {
		const data = typesMap[type];
		if (!data) {
			throw new NotFoundException(`Type '${type}' not found.`);
		}
		return data;
	}
}
