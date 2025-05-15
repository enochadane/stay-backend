export const PROPERTY_TYPE_MAP = {
	PROPERTY_TYPE_APARTMENT: 'Apartment',
	PROPERTY_TYPE_BARN: 'Barn',
	PROPERTY_TYPE_BED_AND_BREAKFAST: 'Bed and Breakfast',
	PROPERTY_TYPE_BOAT: 'Boat',
	PROPERTY_TYPE_BUILDING: 'Building',
	PROPERTY_TYPE_BUNGALOW: 'Bungalow',
	PROPERTY_TYPE_CABIN: 'Cabin',
	PROPERTY_TYPE_CAMPGROUND: 'Campground',
	PROPERTY_TYPE_CARAVAN: 'Caravan',
	PROPERTY_TYPE_CASTLE: 'Castle',
	PROPERTY_TYPE_CHACARA: 'Chácara',
	PROPERTY_TYPE_CHALET: 'Chalet',
	PROPERTY_TYPE_CHATEAU: 'Château',
	PROPERTY_TYPE_CONDO: 'Condo',
	PROPERTY_TYPE_CORPORATE_APARTMENT: 'Corporate Apartment',
	PROPERTY_TYPE_COTTAGE: 'Cottage',
	PROPERTY_TYPE_ESTATE: 'Estate',
	PROPERTY_TYPE_FARMHOUSE: 'Farmhouse',
	PROPERTY_TYPE_GUESTHOUSE: 'Guesthouse',
	PROPERTY_TYPE_HOSTEL: 'Hostel',
	PROPERTY_TYPE_HOTEL: 'Hotel',
	PROPERTY_TYPE_HOUSE: 'House',
	PROPERTY_TYPE_HOUSE_BOAT: 'House Boat',
	PROPERTY_TYPE_LODGE: 'Lodge',
	PROPERTY_TYPE_MAS: 'Mas',
	PROPERTY_TYPE_MILL: 'Mill',
	PROPERTY_TYPE_MOBILE_HOME: 'Mobile Home',
	PROPERTY_TYPE_RECREATIONAL_VEHICLE: 'Recreational Vehicle',
	PROPERTY_TYPE_RESORT: 'Resort',
	PROPERTY_TYPE_RIAD: 'Riad',
	PROPERTY_TYPE_STUDIO: 'Studio',
	PROPERTY_TYPE_SUITES: 'Suites',
	PROPERTY_TYPE_TOWER: 'Tower',
	PROPERTY_TYPE_TOWNHOME: 'Townhome',
	PROPERTY_TYPE_VILLA: 'Villa',
	PROPERTY_TYPE_YACHT: 'Yacht',
};

export const BathroomFeatureNameToAmenityMap = {
	// Maps to bathroom-details-standing-shower in essential.bathroom
	AMENITY_SHOWER: {
		amenitySubCategoryKey: 'bathroom',
		details: [
			{
				inputType: 'checkboxes',
				inputValue: true,
				isSecret: false,
				amenityDetailKey: 'bathroom-details-standing-shower',
			},
		],
	},

	// Maps to bathroom-details-bathtub in essential.bathroom
	AMENITY_TUB: {
		amenitySubCategoryKey: 'bathroom',
		details: [
			{
				inputType: 'checkboxes',
				inputValue: true,
				isSecret: false,
				amenityDetailKey: 'bathroom-details-bathtub',
			},
		],
	},

	// Maps to bathroom-details-bathtub in essential.bathroom
	AMENITY_COMBO_TUB_SHOWER: {
		amenitySubCategoryKey: 'bathroom',
		details: [
			{
				inputType: 'checkboxes',
				inputValue: true,
				isSecret: false,
				amenityDetailKey: 'bathroom-details-bathtub',
			},
		],
	},

	// Maps to bidet in unique category
	AMENITY_BIDET: {
		amenitySubCategoryKey: 'bidet',
		details: [],
	},

	// Maps to toilet in essential.bathroom (but no direct mapping exists in amenities.json)
	AMENITY_TOILET: null,

	// No direct mapping exists for outdoor shower
	AMENITY_OUTDOOR_SHOWER: null,

	// Maps to jacuzzi-tub in property-highlights category
	AMENITY_JETTED_TUB: {
		amenitySubCategoryKey: 'jacuzzi-tub',
		details: [],
	},
};

export const BathroomRoomType = {
	FULL_BATH: 'full-bathroom', // Has both toilet and bathing facility
	HALF_BATH: 'half-bathroom', // Has toilet only
	SHOWER_INDOOR_OR_OUTDOOR: 'shower-indoor-or-outdoor', // Standalone shower facility
};

export const BedroomFeatureName = {
	AMENITY_KING: 'King',
	AMENITY_QUEEN: 'Queen',
	AMENITY_DOUBLE: 'Double',
	AMENITY_TWIN_SINGLE: 'Twin Single',
	AMENITY_CHILD_BED: 'Child Bed',
	AMENITY_BABY_CRIB: 'Baby Crib',
	AMENITY_SLEEP_SOFA: 'Sleep Sofa',
	AMENITY_BUNK_BED: 'Bunk Bed',
	AMENITY_MURPHY_BED: 'Murphy Bed',
};

export const BedroomRoomType = {
	BEDROOM: 'Bedroom',
	LIVING_SLEEPING_COMBO: 'Living Sleeping Combo',
	OTHER_SLEEPING_AREA: 'Other Sleeping Area',
};

export const ListingFeatureNameToAmenityMap = {
	// Direct matches
	EV_CAR_CHARGER: {
		amenitySubCategoryKey: 'ev-charger',
		details: [],
	},
	FIRE_PIT: {
		amenitySubCategoryKey: 'firepit',
		details: [],
	},
	SPORTS_BASKETBALL_COURT: {
		amenitySubCategoryKey: 'basketball',
		details: [],
	},
	SPORTS_CYCLING: {
		amenitySubCategoryKey: 'cycling',
		details: [],
	},
	SPORTS_HIKING: {
		amenitySubCategoryKey: 'hiking',
		details: [],
	},
	SPORTS_KAYAKING: {
		amenitySubCategoryKey: 'kayaking-nearby',
		details: [],
	},
	SPORTS_SAILING: {
		amenitySubCategoryKey: 'sailing',
		details: [],
	},
	SPORTS_SWIMMING: {
		amenitySubCategoryKey: 'swimming-pool',
		details: [],
	},
	SPORTS_FISHING: {
		amenitySubCategoryKey: 'fishing',
		details: [],
	},
	SPORTS_GOLF: {
		amenitySubCategoryKey: 'golf-course',
		details: [],
	},
	SPORTS_ICE_SKATING: {
		amenitySubCategoryKey: 'ice-skating',
		details: [],
	},
	LOCATION_TYPE_BEACH_FRONT: {
		amenitySubCategoryKey: 'beachfront',
		details: [],
	},
	LOCATION_TYPE_BEACH_VIEW: {
		amenitySubCategoryKey: 'beach-view',
		details: [],
	},
	LOCATION_TYPE_LAKE_VIEW: {
		amenitySubCategoryKey: 'lake-view',
		details: [],
	},
	LOCATION_TYPE_WATERFRONT: {
		amenitySubCategoryKey: 'waterfront',
		details: [],
	},
	LOCATION_TYPE_SKI_IN_OUT: {
		amenitySubCategoryKey: 'ski-in-ski-out',
		details: [],
	},
	LOCATION_TYPE_OCEAN_FRONT: {
		amenitySubCategoryKey: 'oceanfront',
		details: [],
	},
	LOCAL_FITNESS_CENTER: {
		amenitySubCategoryKey: 'gym',
		details: [],
	},

	// All others don't have direct mappings
	SPORTS_DEEPSEA_FISHING: null,
	SPORTS_FISHING_FLY: null,
	SPORTS_FISHING_FRESHWATER: null,
	SPORTS_GOLF_OPTIONAL: null,
	SPORTS_HUNTING: null,
	SPORTS_JET_SKIING: null,
	SPORTS_MOUNTAIN_BIKING: null,
	SPORTS_MOUNTAIN_CLIMBING: null,
	SPORTS_MOUNTAINEERING: null,
	SPORTS_PIER_FISHING: null,
	SPORTS_RAFTING: null,
	SPORTS_SCUBA_OR_SNORKELING: null,
	SPORTS_SKI_LIFT_PRIVILEGES: null,
	SPORTS_SKI_LIFT_PRIVILEGES_OPTIONAL: null,
	SPORTS_SKIING: null,
	SPORTS_SNORKELING: null,
	SPORTS_SNORKELING_DIVING: null,
	SPORTS_FISHING_BAY: null,
	SPORTS_SPELUNKING: null,
	SPORTS_FISHING_SURF: null,
	SPORTS_SURFING: null,
	SPORTS_SKIING_WATER: null,
	SPORTS_TUBING_WATER: null,
	SPORTS_WHITEWATER_RAFTING: null,
	SPORTS_WIND_SURFING: null,
	SPORTS_CROSS_COUNTRY_SKIING: null,
	SPORTS_PARASAILING: null,
	SPORTS_ROCK_CLIMBING: null,
	SPORTS_SNOWBOARDING: null,
	SPORTS_SNOWMOBILING: null,
	CAR_NECESSARY: null,
	CAR_NOT_NECESSARY: null,
	CAR_RECOMMENDED: null,
	LOCATION_TYPE_BEACH: null,
	LOCATION_TYPE_LAKE: null,
	LOCATION_TYPE_LAKE_FRONT: null,
	LOCATION_TYPE_NEAR_OCEAN: null,
	LOCATION_TYPE_OCEAN_VIEW: null,
	LOCATION_TYPE_RIVER: null,
	LOCATION_TYPE_WATER_VIEW: null,
	LOCATION_TYPE_MOUNTAIN: null,
	LOCATION_TYPE_MOUNTAIN_VIEW: null,
	LOCATION_TYPE_SKI_IN: null,
	LOCATION_TYPE_SKI_OUT: null,
	LOCATION_TYPE_GOLF_COURSE_FRONT: null,
	LOCATION_TYPE_GOLF_COURSE_VIEW: null,
	LOCATION_TYPE_DOWNTOWN: null,
	LOCATION_TYPE_RESORT: null,
	LOCATION_TYPE_RURAL: null,
	LOCATION_TYPE_TOWN: null,
	LOCATION_TYPE_VILLAGE: null,
	ATTRACTIONS_BAY: null,
	ATTRACTIONS_COIN_LAUNDRY: null,
	ATTRACTIONS_DUTY_FREE: null,
	ATTRACTIONS_HEALTH_BEAUTY_SPA: null,
	ATTRACTIONS_MARINA: null,
	ATTRACTIONS_MUSEUMS: null,
	ATTRACTIONS_THEME_PARKS: null,
	ATTRACTIONS_WATER_PARKS: null,
	ATTRACTIONS_WINERY_TOURS: null,
	ATTRACTIONS_ZOO: null,
	LEISURE_ANTIQUING: null,
	LEISURE_BIRD_WATCHING: null,
	LEISURE_ECO_TOURISM: null,
	LEISURE_GAMBLING: null,
	LEISURE_HORSEBACK_RIDING: null,
	LEISURE_OUTLET_SHOPPING: null,
	LEISURE_PADDLE_BOATING: null,
	LEISURE_SLEDDING: null,
	LEISURE_WHALE_WATCHING: null,
	LEISURE_BOATING: null,
	LEISURE_SHOPPING: null,
	LEISURE_WILDLIFE_VIEWING: null,
	LEISURE_WATER_SPORTS: null,
	LOCAL_HOSPITAL: null,
	LOCAL_LAUNDROMAT: null,
	ENHANCED_CLEANING_PRACTICES: null,
	CLEANING_DISINFECTION: null,
	SELF_CHECKIN_CHECKOUT: null,
	GUEST_GAP_PERIOD_24_HOURS: null,
	GUEST_GAP_PERIOD_48_HOURS: null,
	GUEST_GAP_PERIOD_72_HOURS: null,
	COMMON_SURFACE_DISINFECTANT_CLEANED: null,
	LINENS_HIGH_TEMP_WASH: null,
	SG_CLEAN: null,
	SAFE_AND_CLEAN: null,
	CESCO: null,
	SAFETY_AND_HEALTH_ADMINISTRATION: null,
	CLEAN_AND_SAFE: null,
	MINISTRY_INDUSTRY_TRADE_TOURISM: null,
	SAFE_HOSPITALITY: null,
	PROTECTED_TOURIST: null,
	REGIONAL_GUIDELINES_NOT_SURE: null,
	ASSOCIATION_SANITARY_UNPLV: null,
	ASSOCIATION_SANITARY_SAFESTAY: null,
	ASSOCIATION_SANITARY_DTV_DFV: null,
	ASSOCIATION_SANITARY_EHHA: null,
	ASSOCIATION_SANITARY_CRISTAL: null,
	ASSOCIATION_SANITARY_SAFETRAVELS: null,
	ASSOCIATION_SANITARY_HUT: null,
	ASSOCIATION_SANITARY_SAFEHOME_VRMA_VRHP: null,
	INDUSTRY_ASSOCIATIONS_NOT_SURE: null,
};

export const SafetyFeatureNameToAmenityMap = {
	CARBON_MONOXIDE_DETECTOR: {
		amenitySubCategoryKey: 'carbon-monoxide-alarm',
	},
	DEADBOLT_LOCK: null, // No direct mapping found
	EMERGENCY_EXIT_ROUTE: null, // No direct mapping found
	FIRE_EMERGENCY_CONTACT: null, // No direct mapping found
	FIRE_EXTINGUISHER: {
		amenitySubCategoryKey: 'fire-extinguisher',
		details: [
			{
				inputType: 'text',
				inputValue: '',
				isSecret: false,
				amenityDetailKey: 'fire-extinguisher-location',
			},
		],
	},
	FIRST_AID_KIT: {
		amenitySubCategoryKey: 'first-aid-kit',
		details: [
			{
				inputType: 'text',
				inputValue: '',
				isSecret: false,
				amenityDetailKey: 'first-aid-kit-location',
			},
			{
				inputType: 'text-note',
				inputValue: '',
				isSecret: false,
				amenityDetailKey: 'first-aid-kit-note',
			},
		],
	},
	MEDICAL_EMERGENCY_CONTACT: null, // No direct mapping found
	OUTDOOR_LIGHTING: null, // No direct mapping found
	POLICE_EMERGENCY_CONTACT: null, // No direct mapping found
	SMOKE_DETECTOR: {
		amenitySubCategoryKey: 'smoke-alarm',
	},
};

export const UnitFeatureNameToAmenityMap = {
	SUITABILITY_ACCESSIBILITY_WHEELCHAIR_ACCESSIBLE: {
		amenitySubCategoryKey: 'wheelchair-accessibility',
	},
	KITCHEN_DINING_KITCHEN: {
		amenitySubCategoryKey: 'kitchen',
		details: [
			{
				inputType: 'radio',
				inputValue: 'kitchen-type-full',
				isSecret: false,
				amenityDetailKey: 'kitchen-type',
			},
		],
	},
	KITCHEN_DINING_AREA: {
		amenitySubCategoryKey: 'dining-area',
	},
	KITCHEN_DINING_REFRIGERATOR: {
		amenitySubCategoryKey: 'refrigerator',
	},
	KITCHEN_DINING_MICROWAVE: {
		amenitySubCategoryKey: 'microwave',
	},
	KITCHEN_DINING_COFFEEMAKER: {
		amenitySubCategoryKey: 'coffee-maker',
	},
	KITCHEN_DINING_DISHWASHER: {
		amenitySubCategoryKey: 'dishwasher',
	},
	KITCHEN_DINING_DISHES_UTENSILS: {
		amenitySubCategoryKey: 'dishes-and-silverware',
	},
	KITCHEN_DINING_STOVE: {
		amenitySubCategoryKey: 'kitchen',
		details: [
			{
				inputType: 'radio',
				inputValue: 'kitchen-type-full',
				isSecret: false,
				amenityDetailKey: 'kitchen-type',
			},
		],
	},
	KITCHEN_DINING_OVEN: {
		amenitySubCategoryKey: 'oven',
	},
	KITCHEN_DINING_ICE_MAKER: {
		amenitySubCategoryKey: 'ice-maker',
	},
	KITCHEN_DINING_HIGHCHAIR: {
		amenitySubCategoryKey: 'high-chair',
	},
	KITCHEN_DINING_TOASTER: {
		amenitySubCategoryKey: 'toaster',
	},
	KITCHEN_DINING_ROOM: {
		amenitySubCategoryKey: 'dining-area',
	},
	ENTERTAINMENT_TELEVISION: {
		amenitySubCategoryKey: 'tv',
	},
	ENTERTAINMENT_STEREO: {
		amenitySubCategoryKey: 'stereo',
	},
	ENTERTAINMENT_VIDEO_LIBRARY: {
		amenitySubCategoryKey: 'movie-collection',
	},
	ENTERTAINMENT_MUSIC_LIBRARY: {
		amenitySubCategoryKey: 'stereo',
	},
	ENTERTAINMENT_VIDEO_GAMES: {
		amenitySubCategoryKey: 'video-games',
	},
	ENTERTAINMENT_GAMES: {
		amenitySubCategoryKey: 'board-games',
	},
	ENTERTAINMENT_BOOKS: {
		amenitySubCategoryKey: 'book-collection',
	},
	ENTERTAINMENT_POOL_TABLE: {
		amenitySubCategoryKey: 'pool-table',
	},
	ENTERTAINMENT_PING_PONG_TABLE: {
		amenitySubCategoryKey: 'ping-pong-table',
	},
	ENTERTAINMENT_FOOSBALL: {
		amenitySubCategoryKey: 'foosball-table',
	},
	ENTERTAINMENT_DVD: {
		amenitySubCategoryKey: 'dvd-player',
	},
	OUTDOOR_GRILL: {
		amenitySubCategoryKey: 'bbq',
	},
	OUTDOOR_DECK_PATIO_UNCOVERED: {
		amenitySubCategoryKey: 'deck',
	},
	OUTDOOR_LANAI_GAZEBO_COVERED: {
		amenitySubCategoryKey: 'patio',
	},
	OUTDOOR_BALCONY: {
		amenitySubCategoryKey: 'balcony',
	},
	OUTDOOR_GARDEN: {
		amenitySubCategoryKey: 'garden',
	},
	OUTDOOR_TENNIS: {
		amenitySubCategoryKey: 'tennis-court',
	},
	OUTDOOR_GOLF: {
		amenitySubCategoryKey: 'golf-course',
	},
	POOL_SPA_COMMUNAL_POOL: {
		amenitySubCategoryKey: 'swimming-pool',
		details: [
			{
				inputType: 'radio',
				inputValue: 'swimming-pool-access-shared',
				isSecret: false,
				amenityDetailKey: 'swimming-pool-access',
			},
		],
	},
	POOL_SPA_PRIVATE_POOL: {
		amenitySubCategoryKey: 'swimming-pool',
		details: [
			{
				inputType: 'radio',
				inputValue: 'swimming-pool-access-private',
				isSecret: false,
				amenityDetailKey: 'swimming-pool-access',
			},
		],
	},
	POOL_SPA_HOT_TUB: {
		amenitySubCategoryKey: 'hot-tub',
	},
	POOL_SPA_SAUNA: {
		amenitySubCategoryKey: 'sauna',
	},
	POOL_SPA_INDOOR_POOL: {
		amenitySubCategoryKey: 'swimming-pool',
		details: [
			{
				inputType: 'radio',
				inputValue: 'swimming-pool-indoor-outdoor-indoor',
				isSecret: false,
				amenityDetailKey: 'swimming-pool-indoor-outdoor',
			},
		],
	},
	POOL_SPA_HEATED_POOL: {
		amenitySubCategoryKey: 'swimming-pool',
		details: [
			{
				inputType: 'radio',
				inputValue: 'swimming-pool-heating-heated',
				isSecret: false,
				amenityDetailKey: 'swimming-pool-heating',
			},
		],
	},
	AMENITIES_INTERNET: {
		amenitySubCategoryKey: 'internet',
	},
	AMENITIES_FIREPLACE: {
		amenitySubCategoryKey: 'fireplace',
	},
	AMENITIES_WOOD_STOVE: {
		amenitySubCategoryKey: 'wood-burning-stove',
	},
	AMENITIES_AIR_CONDITIONING: {
		amenitySubCategoryKey: 'air-conditioning',
	},
	AMENITIES_HEATING: {
		amenitySubCategoryKey: 'heating',
	},
	AMENITIES_LINENS: {
		amenitySubCategoryKey: 'linens-and-towels',
	},
	AMENITIES_TOWELS: {
		amenitySubCategoryKey: 'linens-and-towels',
	},
	AMENITIES_WASHER: {
		amenitySubCategoryKey: 'laundry',
		details: [
			{
				inputType: 'checkboxes',
				inputValue: 'laundry-details-washer',
				isSecret: false,
				amenityDetailKey: 'laundry-details',
			},
		],
	},
	AMENITIES_DRYER: {
		amenitySubCategoryKey: 'laundry',
		details: [
			{
				inputType: 'checkboxes',
				inputValue: 'laundry-details-dryer',
				isSecret: false,
				amenityDetailKey: 'laundry-details',
			},
		],
	},
	AMENITIES_PARKING: {
		amenitySubCategoryKey: 'parking',
	},
	AMENITIES_GARAGE: {
		amenitySubCategoryKey: 'garage',
	},
	AMENITIES_TELEPHONE: {
		amenitySubCategoryKey: 'telephone',
	},
	AMENITIES_FITNESS_ROOM: {
		amenitySubCategoryKey: 'gym',
	},
	AMENITIES_IRON_BOARD: {
		amenitySubCategoryKey: 'ironing-board',
	},
	AMENITIES_HAIR_DRYER: {
		amenitySubCategoryKey: 'bathroom',
		details: [
			{
				inputType: 'checkboxes',
				inputValue: 'bathroom-details-hair-dryer',
				isSecret: false,
				amenityDetailKey: 'bathroom-details',
			},
		],
	},
	AMENITIES_ELEVATOR: {
		amenitySubCategoryKey: 'elevator',
	},
	AMENITIES_DESK: {
		amenitySubCategoryKey: 'work-study-space',
	},
	OUTDOOR_FENCED_POOL: {
		amenitySubCategoryKey: 'swimming-pool',
		details: [
			{
				inputType: 'checkboxes',
				inputValue: 'swimming-pool-details-fenced-pool',
				isSecret: false,
				amenityDetailKey: 'swimming-pool-details',
			},
		],
	},
	OUTDOOR_FENCED_YARD: {
		amenitySubCategoryKey: 'fenced-yard',
	},
	AMENITIES_FREE_WIFI: {
		amenitySubCategoryKey: 'wifi',
	},
	AMENITIES_SMART_TV: {
		amenitySubCategoryKey: 'tv',
		details: [
			{
				inputType: 'checkboxes',
				inputValue: 'tv-type-and-service-smart-tv',
				isSecret: false,
				amenityDetailKey: 'tv-type-and-service',
			},
		],
	},
	AMENITIES_OFFICE: {
		amenitySubCategoryKey: 'work-study-space',
	},
	AMENITIES_PRINTER: {
		amenitySubCategoryKey: 'printer',
	},
	AMENITIES_DESK_CHAIR: {
		amenitySubCategoryKey: 'desk-chair',
	},
	KITCHEN_DINING_DINING_TABLE: {
		amenitySubCategoryKey: 'dining-table',
	},
	GENERAL_TRAVEL_CRIB: {
		amenitySubCategoryKey: 'travel-crib',
	},
	OUTDOOR_PLAY_AREA: {
		amenitySubCategoryKey: 'outdoor-playground',
	},
};
