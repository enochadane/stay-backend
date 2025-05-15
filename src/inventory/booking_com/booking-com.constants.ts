export const BookingComToStayAccommodationTypeMapping = {
	201: 'apartment', // Apartment -> apartment
	202: null, // Guest accommodation -> no direct match
	203: null, // Hostel -> no direct match
	204: 'boutique-hotel', // Hotel -> boutique-hotel (approximate match)
	205: null, // Motel -> no direct match
	206: 'resort', // Resort -> resort
	207: null, // Residence -> no direct match
	208: 'bed-and-breakfast', // Bed and breakfast -> bed-and-breakfast
	209: null, // Ryokan -> no direct match
	210: 'farmhouse', // Farm stay -> farmhouse
	212: 'holiday-park', // Holiday park -> holiday-park
	213: 'villa', // Villa -> villa
	214: 'camper', // Campsite -> camper (approximate match)
	215: 'ship-boat', // Boat -> ship-boat
	216: 'guest-house', // Guest house -> guest-house
	218: null, // Inn -> no direct match
	219: null, // Aparthotel -> no direct match
	220: 'home', // Holiday home -> home
	221: 'cabin', // Lodge -> cabin (approximate match)
	222: null, // Homestay -> no direct match
	223: 'estate', // Country house -> estate
	224: null, // Luxury tent -> no direct match
	225: null, // Capsule hotel -> no direct match
	226: null, // Love hotel -> no direct match
	227: null, // Riad -> no direct match
	228: 'chalet', // Chalet -> chalet
	229: 'condo', // Condo -> condo
	230: 'cottage', // Cottage -> cottage
	231: null, // Economy hotel -> no direct match
	232: null, // Gite -> no direct match
	233: 'retreat', // Health resort -> retreat
	234: 'ship-boat', // Cruise -> ship-boat
	235: null, // Student accommodation -> no direct match
};

export const BookingComToStayRoomTypeMapping = [
	{ id: 1, name: 'Apartment', stayRoomType: 'entire-place' },
	{ id: 4, name: 'Quadruple', stayRoomType: 'private-room' },
	{ id: 5, name: 'Suite', stayRoomType: 'private-room' },
	{ id: 7, name: 'Triple', stayRoomType: 'private-room' },
	{ id: 8, name: 'Twin', stayRoomType: 'private-room' },
	{ id: 9, name: 'Double', stayRoomType: 'private-room' },
	{ id: 10, name: 'Single', stayRoomType: 'private-room' },
	{ id: 12, name: 'Studio', stayRoomType: 'entire-place' },
	{ id: 13, name: 'Family', stayRoomType: 'private-room' },
	{ id: 20, name: 'unknown', stayRoomType: null },
	{ id: 23, name: 'Double for Single Use', stayRoomType: 'private-room' },
	{ id: 24, name: 'Twin/Double', stayRoomType: 'private-room' },
	{ id: 25, name: 'Dormitory Room', stayRoomType: 'shared-room' },
	{ id: 26, name: 'Bed in Dormitory', stayRoomType: 'shared-room' },
	{ id: 27, name: 'Bungalow', stayRoomType: 'entire-place' },
	{ id: 28, name: 'Chalet', stayRoomType: 'entire-place' },
	{ id: 29, name: 'Holiday Home', stayRoomType: 'entire-place' },
	{ id: 31, name: 'Villa', stayRoomType: 'entire-place' },
	{ id: 32, name: 'Mobile Home', stayRoomType: 'entire-place' },
	{ id: 33, name: 'Tent', stayRoomType: 'entire-place' },
	{ id: 35, name: 'Empty spot', stayRoomType: null },
	{ id: 36, name: 'Partner offer', stayRoomType: null },
	{ id: 37, name: 'Private 5-bed room', stayRoomType: 'private-room' },
	{ id: 38, name: 'Private 6-bed room', stayRoomType: 'private-room' },
	{ id: 39, name: 'Large private room', stayRoomType: 'private-room' },
];

export const StayToBookingComRoomTypeMapping = {};
export const StayToBookingComAccommodationTypeMapping = {};

for (const item of BookingComToStayRoomTypeMapping) {
	if (!item.stayRoomType) continue;
	StayToBookingComRoomTypeMapping[item.stayRoomType] = StayToBookingComRoomTypeMapping[item.stayRoomType] || [];
	StayToBookingComRoomTypeMapping[item.stayRoomType].push(item.id);
}

for (const bookingId in BookingComToStayAccommodationTypeMapping) {
	if (!BookingComToStayAccommodationTypeMapping[bookingId]) continue;
	StayToBookingComAccommodationTypeMapping[BookingComToStayAccommodationTypeMapping[bookingId]] =
		StayToBookingComAccommodationTypeMapping[BookingComToStayAccommodationTypeMapping[bookingId]] || [];
	StayToBookingComAccommodationTypeMapping[BookingComToStayAccommodationTypeMapping[bookingId]].push(
		parseInt(bookingId),
	);
}
