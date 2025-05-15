import { MongoId } from '@/core/types';

export interface HostawayListing {
	id: string;
	partnerId?: MongoId;
	propertyTypeId: number;
	name: string;
	externalListingName: string;
	internalListingName: string;
	description: string | null;
	houseRules: string | null;
	keyPickup: string | null;
	specialInstruction: string | null;
	doorSecurityCode: string | null;
	country: string;
	countryCode: string;
	state: string;
	city: string;
	street: string;
	address: string;
	publicAddress: string | null;
	zipcode: string;
	price: number;
	starRating: number | null;
	averageReviewRating: number | null;
	weeklyDiscount: number | null;
	monthlyDiscount: number | null;
	propertyRentTax: number | null;
	guestPerPersonPerNightTax: number | null;
	guestStayTax: number | null;
	guestNightlyTax: number | null;
	refundableDamageDeposit: number | null;
	personCapacity: number;
	maxChildrenAllowed: number | null;
	maxInfantsAllowed: number | null;
	maxPetsAllowed: number | null;
	lat: number | null;
	lng: number | null;
	checkInTimeStart: number | null;
	checkInTimeEnd: number | null;
	checkOutTime: number | null;
	cancellationPolicy: string | null;
	cancellationPolicyId: number | null;
	vrboCancellationPolicyId: number | null;
	airBnbCancellationPolicyId: number | null;
	marriottCancellationPolicyId: number | null;
	bookingCancellationPolicyId: number | null;
	squareMeters: number | null;
	roomType: string | null;
	bathroomType: string | null;
	bedroomsNumber: number;
	bedsNumber: number;
	bedType: string | null;
	bathroomsNumber: number;
	minNights: number;
	maxNights: number;
	guestsIncluded: number;
	cleaningFee: number | null;
	priceForExtraPerson: number | null;
	instantBookable: number;
	instantBookableLeadTime: number | null;
	allowSameDayBooking: number;
	sameDayBookingLeadTime: number | null;
	contactName: string | null;
	contactSurName: string | null;
	contactPhone1: string | null;
	contactPhone2: string | null;
	contactLanguage: string | null;
	contactEmail: string | null;
	contactAddress: string | null;
	language: string | null;
	currencyCode: string;
	timeZoneName: string | null;
	wifiUsername: string | null;
	wifiPassword: string | null;
	cleannessStatus: null;
	cleaningInstruction: null;
	cleannessStatusUpdatedOn: null;
	homeawayPropertyName: string | null;
	homeawayPropertyHeadline: string | null;
	homeawayPropertyDescription: string | null;
	bookingcomPropertyName: string | null;
	bookingcomPropertyDescription: string | null;
	invoicingContactName: string | null;
	invoicingContactSurName: string | null;
	invoicingContactPhone1: string | null;
	invoicingContactPhone2: string | null;
	invoicingContactLanguage: string | null;
	invoicingContactEmail: string | null;
	invoicingContactAddress: string | null;
	invoicingContactCity: string | null;
	invoicingContactZipcode: string | null;
	invoicingContactCountry: string | null;
	propertyLicenseNumber: string | null;
	propertyLicenseType: string | null;
	propertyLicenseIssueDate: string | null;
	propertyLicenseExpirationDate: string | null;
	partnersListingMarkup: number | null;
	airbnbOfficialListingMarkup: number | null;
	bookingEngineMarkup: number | null;
	homeawayApiMarkup: number | null;
	marriottListingMarkup: number | null;
	isRentalAgreementActive: boolean;
	listingAgreementText: string | null;
	bookingcomPropertyRegisteredInVcs: boolean;
	bookingcomPropertyHasVat: boolean;
	bookingcomPropertyDeclaresRevenue: boolean;
	airbnbListingUrl: string | null;
	vrboListingUrl: string | null;
	googleVrListingUrl: string | null;
	airbnbName: string | null;
	airbnbSummary: string | null;
	airbnbSpace: string | null;
	airbnbAccess: string | null;
	airbnbInteraction: string | null;
	airbnbNeighborhoodOverview: string | null;
	airbnbTransit: string | null;
	airbnbNotes: string | null;
	listingAmenities:
		| {
				id: number;
				amenityId: number;
				amenityName: string;
		  }[]
		| null;
	listingBedTypes:
		| {
				id: number;
				bedTypeId: number;
				quantity: number;
				bedroomNumber: number;
		  }[]
		| null;
	listingImages:
		| {
				id: number;
				caption: string | null;
				url: string;
				sortOrder: number;
		  }[]
		| null;
	customFieldValues:
		| {
				customFieldId: number;
				value: string;
		  }[]
		| null;
	calendar?: HostawayAvailability[];
	reviews?: HostawayReview[];
}

export interface HostawayAvailability {
	/** Unique identifier for the calendar entry */
	id: string;
	/** Date of the calendar entry in YYYY-MM-DD format */
	date: string;
	/**
	 * Availability indicator:
	 * 0 = Not available/blocked
	 * 1 = Available for booking
	 */
	isAvailable: 0 | 1;
	/** Processing status, typically 1 */
	isProcessed: 0 | 1;
	/**
	 * Status of the date:
	 * 'available' = Date is available for booking
	 * 'blocked' = Date is blocked and unavailable
	 * Other potential values might include 'reserved', 'pending', etc.
	 */
	status: string;
	/** Price for this date */
	price: number;
	/** Minimum stay requirement for bookings including this date */
	minimumStay: number;
	/** Maximum stay allowed for bookings including this date */
	maximumStay: number;
	/** Whether check-ins are not allowed on this date */
	closedOnArrival: boolean | null;
	/** Whether check-outs are not allowed on this date */
	closedOnDeparture: boolean | null;
	/** Optional note for this calendar date */
	note: string | null;
	/** Total number of units available on this date */
	countAvailableUnits: number;
	/** Units that are available to be booked/sold */
	availableUnitsToSell: number;
	/** Units with pending reservations */
	countPendingUnits: number;
	/** Number of reservations blocking this date */
	countBlockingReservations: number | null;
	/** Number of units that are blocked on this date */
	countBlockedUnits: number;
	/** Number of units that are already reserved */
	countReservedUnits: number | null;
	/** Target number of units to sell/book */
	desiredUnitsToSell: number | null;
	/** List of reservations associated with this date */
	reservations: any[]; // Can be typed more specifically if needed
}

export interface HostawayReview {
	id: number;
	accountId: number;
	listingMapId: number;
	reservationId: number;
	reviewerName: string;
	autoReviewId: number;
	timeDelta: null;
	scheduledDateTime: null;
	channelId: number;
	type: 'guest-to-host' | 'host-to-guest';
	status: 'expired';
	rating: number;
	externalReviewId: string;
	externalReservationId: string;
	title: string;
	publicReview: string;
	privateFeedback: null;
	revieweeResponse: null;
	revieweeResponseStatus: null;
	revieweeResponseUserId: null;
	isRevieweeRecommended: null;
	isCancelled: 0 | 1;
	isHidden: 0 | 1;
	submittedAt: string;
	insertedOn: string;
	updatedOn: string;
	autoReviewTemplateId: null;
	bookingEngineVisibility: 1;
	reviewCategory: Array<{
		id: number;
		accountId: number | null;
		reviewId: number;
		rating: number;
		comment: string | null;
		category: string;
		insertedOn: string;
		updatedOn: string;
	}>;
	channelReservationId: string;
	departureDate: string;
	arrivalDate: string;
	listingName: string;
	internalListingName: string;
	externalListingName: string;
	guestName: string;
}

export interface HostawayQuery {
	limit?: number;
	offset?: number;
	sortOrder?: string;
	city?: string;
	match?: string;
	country?: string;
	contactName?: string;
	propertyTypeId?: number;
	includeResources?: 0 | 1;
	attachObjects?: string[];
	availabilityDateStart?: string;
	availabilityDateEnd?: string;
	availabilityGuestNumber?: number;
	userId?: number;
	latestActivityStart?: Date;
	latestActivityEnd?: Date;
	isBookingEngineActive?: boolean;
}

export type HostawayCreateReservationInput = {
	channelId: number;
	listingMapId: number;
	isProcessed: boolean;
	guestName: string;
	guestFirstName: string;
	guestLastName: string;
	guestZipCode: string;
	guestAddress: string;
	guestCity: string;
	guestCountry: string;
	guestEmail: string;
	numberOfGuests: number;
	adults: number;
	children: number;
	infants: number;
	pets?: number;
	arrivalDate: string;
	departureDate: string;
	phone?: string;
	totalPrice: number;
	taxAmount: number;
	channelCommissionAmount?: number;
	cleaningFee?: number;
	securityDepositFee?: number;
	isPaid: boolean;
	currency: string;
};
