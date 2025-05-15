import { RentalsUnitedChangeOver } from './rentals-united.service';

export interface RUListing {
	id: {
		'': string;
		buildingId?: string;
	};
	name: string;
	ownerId: string;
	detailedLocationId: {
		'': string;
		typeId: string;
	};
	lastMod: {
		'': string;
		nla: string;
		active: string;
	};
	dateCreated: string;
	details: RUListingDetails;
	calendar: RUCalendar[];
	pricing: RUPricing[];
	owner: RUOwner;
}

export interface RUOwner {
	firstName: string;
	surName: string;
	companyName: string;
	email: string;
	phone: string;
	user: { UserName: string };
	userAccountId: string;
}

export interface RUCalendar {
	date: string;
	isBlocked: string;
	minStay: string;
	changeover: RentalsUnitedChangeOver;
	maxStay: string;
	msmxTypeId: string;
	reservations: string;
	units: string;
}

export interface RUPricing {
	dateFrom: string;
	dateTo: string;
	price: string;
	extra: string;
	los: { nights: string; price: string };
}

export interface RUListingDetails {
	currency: string;
	puid: {
		'': string;
		buildingId: string;
	};
	id: {
		'': string;
		buildingId: string;
		buildingName: string;
	};
	name: string;
	ownerId: string;
	detailedLocationId: {
		'': string;
		typeId: string;
	};
	detailedLocation: {
		continent?: string;
		country?: string;
		region?: string;
		city?: string;
		district?: string;
		worldWide?: string;
	};
	lastMod: {
		'': string;
		nla: string;
		active: string;
	};
	dateCreated: string;
	userId: string;
	cleaningPrice: string;
	space: string;
	standardGuests: string;
	canSleepMax: string;
	propertyTypeId: string;
	objectTypeId: string;
	noOfUnits: string;
	floor: string;
	street: string;
	zipCode: string;
	licenseNumber: string;
	licenceInfo: {
		licenceNumber: string;
		isExempt: string;
		ownerInfos: string;
		italyLicenceInfo: string;
		canadaLicenceInfo: string;
	};
	coordinates: {
		latitude: string;
		longitude: string;
	};
	arrivalInstructions: {
		landlord: string;
		email: string;
		phone: string;
		daysBeforeArrival: string;
		pickupService: {
			text: {
				'': string;
				languageId: string;
			};
		};
		howToArrive: {
			text: {
				'': string;
				languageId: string;
			};
		};
	};
	checkInOut: {
		checkInFrom: string;
		checkInTo: string;
		checkOutUntil: string;
		place: string;
	};
	deposit: {
		'': string;
		depositTypeId: string;
	};
	securityDeposit: {
		'': string;
		depositTypeId: string;
	};
	isActive: string;
	isArchived: string;
	distance: {
		destinationId: string;
		distanceUnitId: string;
		distanceValue: string;
	};
	compositionRoomsAmenities: {
		compositionRoomAmenities: Array<{
			compositionRoomId: string;
			amenities?: Array<{
				'': string;
				count: string;
			}>;
		}>;
	};
	amenities: Array<{
		'': string;
		count: string;
	}>;
	images: Array<{
		'': string;
		imageTypeId: string;
	}>;
	paymentMethods: Array<{
		paymentMethodId: string;
	}>;
	termsAndConditionsLinks?: Array<{
		'': string;
		languageId: string;
	}>;
	cancellationPolicies: Array<{
		'': string;
		validFrom: string;
		validTo: string;
	}>;
	descriptions: Array<{
		languageId: string;
		text: string;
		houseRules: string;
	}>;
	additionalFees: Array<{
		order: string;
		discriminatorId: string;
		kindId: string;
		name: string;
		optional: string;
		refundable: string;
		feeTaxType: string;
		collectTime: string;
		value: string;
	}>;
	chargeProfiles: Array<{
		id: string;
		applicableAdditionalFee: {
			discriminatorId: string;
			name: string;
			optional: string;
			refundable: string;
			feeTaxType: string;
			collectTime: string;
			value: string;
			applicableTo: {
				feeNames: string;
				rent: string;
			};
		};
	}>;
}
