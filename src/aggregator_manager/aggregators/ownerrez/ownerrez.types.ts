export type OwnerRezListingCalendar = {
	availabilityDefault: string;
	availabilityUpdated: Date;
	changeOverDefault: string;
	dateRange: { beginDate: string; endDate: string };
	maxStayDefault: string;
	minPriorNotifyDefault: string;
	minStayDefault: string;
	unitAvailabilityConfiguration: {
		availability: string;
		minStay?: string;
		maxStay?: string;
	};
};

export interface OwnerRezLodgingConfiguration {
	cancellationPolicy: {
		policy: string;
		policyPeriod: {
			nightsBeforeCheckin: number;
			refundPercent: number;
		};
	};
	checkInTime: string;
	checkOutTime: string;
	childrenAllowedRule: {
		allowed: boolean;
		note: string;
	};
	customHouseRule01: {
		note: string;
	};
	eventsAllowedRule: {
		allowed: boolean;
	};
	maximumOccupancyRule: {
		guests: number;
	};
	minimumAgeRule: {
		age: number;
	};
	petsAllowedRule: {
		allowed: boolean;
	};
	smokingAllowedRule?: {
		allowed: boolean;
	};
	rentalAgreementFile: {
		rentalAgreementPdfUrl: string;
	};
}

export interface OwnerRezLodgingConfigurationDefaults {
	checkInTime?: string[] | string;
	checkOutTime?: string[] | string;
	cancellationPolicy?: Array<{
		policy?: string[];
		policyPeriod?: Array<{
			nightsBeforeCheckin?: string[];
			refundPercent?: string[];
		}>;
	}>;
	childrenAllowedRule?: Array<{
		allowed?: string[];
		note?: string[];
	}>;
	eventsAllowedRule?: Array<{
		allowed?: string[];
	}>;
	maximumOccupancyRule?:
		| Array<{
				guests?: string[];
		  }>
		| {
				guests?: string;
		  };
	minimumAgeRule?: Array<{
		age?: string[];
	}>;
	petsAllowedRule?:
		| Array<{
				allowed?: string[];
		  }>
		| {
				allowed?: string;
		  };
	smokingAllowedRule?:
		| Array<{
				allowed?: string[];
		  }>
		| {
				allowed?: string;
		  };
}

export interface OwnerRezAdvertiser {
	assignedId: string[];
	lodgingConfigurationDefaults: OwnerRezLodgingConfigurationDefaults[];
	lodgingConfigurationIndexEntry?: Array<{
		externalId?: string[];
		lastUpdatedDate?: string[];
		lodgingConfigurationUrl?: string[];
	}>;
}

export interface OwnerRezLodgingConfigurationIndex {
	documentVersion: string[];
	advertiser: OwnerRezAdvertiser[];
	// Enhanced structure to support account-level defaults
	defaults?: OwnerRezLodgingConfigurationDefaults;
}

export interface OwnerRezListingContentLocation {
	address: {
		addressLine1: string;
		addressLine2?: string;
		city: string;
		stateOrProvince: string;
		country: string;
		postalCode: string;
	};
	geoCode: {
		latLng: { latitude: string; longitude: string };
	};
	showExactLocation: boolean;
}

export interface OwnerRezListingContentImage {
	externalId: string;
	title: string | { text: { textValue: string } };
	uri: string;
}

export interface OwnerRezListingContentAdContent {
	description: string | { text: { textValue: string } };
	headline: string | { text: { textValue: string } };
	propertyName: string | { text: { textValue: string } };
}

export interface OwnerRezListingContentUnit {
	externalId: string;
	active: boolean;
	area: string;
	areaUnit: string;
	bathrooms: Array<{
		amenities: Array<{ count: string; bathroomFeatureName: string }>;
		name: string;
		roomSubType: string;
	}>;
	bedrooms: Array<{
		amenities: Array<{ count: string; bedroomFeatureName: string }>;
		name: string | { text: { textValue: string } };
		note?: string;
		roomSubType: string;
	}>;
	featureValues: Array<{
		description?: string;
		unitFeatureName: string;
	}>;
	safetyFeatureValues: Array<{ safetyFeatureName: string }>;
	propertyType: string;
	unitMonetaryInformation: { currency: string };
	unitName: string;
}

export interface OwnerRezListingContent {
	externalId: string;
	active: boolean;
	adContent: OwnerRezListingContentAdContent;
	featureValues: Array<{ listingFeatureName: string }>;
	location: OwnerRezListingContentLocation;
	images: Array<OwnerRezListingContentImage>;
	unit: OwnerRezListingContentUnit;
	propertyUrl: string;
}

export interface OwnerRezListingPricing {
	currency: string;
	discounts: {
		flatAmountDiscounts: {
			discount: {
				externalId: string;
				name: string;
				amount: string;
				appliesPerStay: {
					forStaysOfNights: {
						range: {
							min: string;
						};
					};
				};
			};
		};
	};
	externalUpdateDate: Date;
	fees: {
		cleaningFees: {
			fee: {
				displayInRent: boolean;
				externalId: string;
				amount: string;
				appliesPerStay: string;
			};
		};
		otherFees: {
			fee: {
				displayInRent: boolean;
				externalId: string;
				amount: string;
				appliesPerStay: string;
				name: string;
				productCode: string;
			}[];
		};
	};
	language: string;
	lodgingStayCollectedFeeSchedule: {
		currency: string;
		language: string;
		refundableDamageDepositFlat: {
			fee: {
				due: string;
				levied: string;
				name: string;
				productCode: string;
				amount: string;
				appliesPerStay: string;
				currency: string;
			};
		};
		supportedPaymentMethods: {
			method: string[];
		};
	};
	nightlyRates: {
		fri: string;
		mon: string;
		nightlyOverrides: {
			override: {
				amount: string;
				nights: {
					range: {
						max: string;
						min: string;
					}[];
				};
			}[];
		};
		sat: string;
		sun: string;
		thu: string;
		tue: string;
		wed: string;
	};
	paymentSchedule: {
		payments: {
			payment: {
				dueType: string;
				requiresRemainder: string;
			};
		};
	};
	taxRules: {
		percentOfRentAndFeesTaxRules: {
			rule: {
				activeLocalDateRange: {
					min: string;
				};
				currency: string;
				externalId: string;
				name: string;
				appliesToRentAndFeesPerStay: {
					whenProductCodeIn: {
						code: string[];
					};
				};
				percent: string;
			}[];
		};
	};
}

export interface OwnerRezListing {
	externalId: string;
	advertiserId: string;
	active: boolean;
	lastUpdatedDate: Date;
	listingUrl: string;
	content: OwnerRezListingContent;
	calendar: Array<OwnerRezListingCalendar>;
	pricing: OwnerRezListingPricing;
	reviews: Array<any>;
	lodgingConfiguration: OwnerRezLodgingConfiguration;
}
