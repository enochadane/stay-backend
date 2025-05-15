export interface NextpaxListing {
	id: string;
	propertyId: number;
	classification: string;
	propertyManager: string;
	parentId?: string;
	status: 'active';
	externalPropertyId: string;
	propertyManagementSystem: string;
	general: {
		name: string;
		typeCode: string;
		countryCode: string;
		city: string;
		address: string;
		postalCode: string;
		state: string;
		region: string;
		latitude: number;
		longitude: number;
		minOccupancy: number;
		maxOccupancy: number;
		maxAdults: number;
		additionalChildren: number;
		maxPets: number;
		licenseCode: string;
		parkCode: string;
		checkinFrom: string;
		checkinUntil: string;
		checkoutFrom: string;
		checkoutUntil: string;
	};
	fees: Array<{
		feeCode: string;
		chargeType: string;
		chargeMode: string;
		isTaxable: boolean;
		currency: string;
		amount: number;
		applicableTaxPercentage: number;
		fromDate?: string;
		untilDate?: string;
	}>;
	taxes: Array<{
		taxCode: string;
		included: boolean;
		percentage: number;
		amountFlat: number;
		amountFlatCurrency: string;
		fromDate?: string;
		untilDate?: string;
	}>;
	images: Array<{
		url: string;
		displayPriority: number;
		typeCode: string;
		lastUpdated: string;
	}>;
	amenities: Array<{
		typeCode: string;
		attribute: Array<string>;
	}>;
	descriptions: Array<{
		typeCode: string;
		language: string;
		text: string;
	}>;
	subrooms: Array<{
		typeCode: string;
		sequenceNumber: number;
		items: Array<{
			itemCode: string;
			itemCount: number;
		}>;
	}>;
	rates?: NextpaxRate[];
	calendar?: NextpaxAvailability[];
	policies?: NextpaxPropertyPolicies;
}

export interface NextpaxRate {
	fromDate: string;
	untilDate: string;
	duration: number;
	persons: Array<number>;
	pricingType: string;
	minStay: number;
	maxStay: number;
	weekdays: Array<number>;
	currency: string;
	baseAmount: number;
	extraPersonFeeAmount: number;
	extraPersonFeeCurrency: string;
	extraPersonBaseOccupancy: number;
}

export interface NextpaxAvailability {
	date: string;
	quantity: number;
	restrictions: {
		arrivalAllowed: boolean;
		departureAllowed: boolean;
		minStay: number;
		maxStay: number;
	};
}

export interface NextpaxPropertyPolicies {
	parkingPolicies: {
		indoorParking: string;
		parkingType: string;
		parkingReservation: string;
		valetParking: string;
		parkingCost: string;
	};
	childrenPolicies: {
		highChairsPrice: number;
		highChairsAvailable: number;
		babyCotsAvailable: number;
		childrenCost: number;
		childrenAge: number;
		childrenCostType: string;
		childrenCostAge: number;
		childrenLimit: number;
		additionalInfoChildren: string;
		infantsAge: number;
		babyCotsPrice: number;
		childrenAllowed: boolean;
		childrenLimitPerAdult: boolean;
	};
	guestInformation: {
		addressRequirement: boolean;
		depositReturnTime: string;
		keyHandoverDays: Array<string>;
		depositCollectionMethod: Array<string>;
		contactNumberRequirement: boolean;
		depositCollectionTime: number;
		keyHandoverTime: string;
		damageDepositAmount: number;
		depositReturnMethod: Array<string>;
		damageDepositRequirement: string;
		keyCollectionMethod: string;
		keyAlternateLocation: string;
		guestBookingTypes: string;
	};
	policies: Array<{
		policyDescription: string;
		isDefault: boolean;
		policyId: number;
		policyName: string;
		refundable: boolean;
		prepaymentRules: Array<{
			amountType: string;
			amount: number;
			hours: number;
			type: string;
		}>;
		policyRules: {
			customFixedAmount: number;
			customFixedAmountCurrency: string;
			beforeArrivalAmount: number;
			beforeArrivalHours2: number;
			beforeArrivalAmountType: string;
			beforeArrivalAmountType2: string;
			beforeArrivalHours3: number;
			beforeArrivalAmountType3: string;
			afterBookingAmountType: string;
			afterBookingHours: number;
			noShowAmount: number;
			afterBookingAmount: number;
			minimumCancellationFee: number;
			beforeArrivalAmount3: number;
			beforeArrivalAmount2: number;
			beforeArrivalHours: number;
			minimumCancellationFeeCurrency: string;
			noShowAmountType: string;
		};
	}>;
	houseRules: {
		eventsAllowed: true;
		eventsAdditionalInfo: string;
		minAgeRequirement: number;
		maxAgeRequirement: number;
		additionalInfoHouseRules: string;
		curfewStartTime: string;
		curfewEndTime: string;
		quietHoursStartTime: string;
		quietHoursEndTime: string;
		smokingAllowed: {
			value: number;
			smokingAllowed: boolean;
			nonSmokingRoomsAvailable: boolean;
		};
	};
	internetPolicies: {
		internetAvailable: string;
		wifiAvailable: string;
		internetCost: string;
	};
	petsPolicies: {
		additionalInfoPets: string;
		petsAllowed: boolean;
		maxPets: number;
	};
}
