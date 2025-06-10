const bookingProcessOptions = {
	status: 'success',
	data: {
		types: [
			{
				id: 1000,
				locale_key: 'by-request',
				type: 'type',
				name: 'By Request',
				ordinal: 1,
				status: 'active',
			},
			{
				id: 1001,
				locale_key: 'direct',
				type: 'type',
				name: 'Direct',
				ordinal: 2,
				status: 'active',
			},
		],
		verification_tiers: [
			{
				id: 1002,
				locale_key: 'tier-1',
				type: 'verification-tier',
				name: 'Level 1: Phone + Email verified',
				ordinal: 1,
				status: 'active',
			},
			{
				id: 1003,
				locale_key: 'tier-2',
				type: 'verification-tier',
				name: 'Level 2: ID verified',
				ordinal: 2,
				status: 'active',
			},
			{
				id: 1004,
				locale_key: 'tier-3',
				type: 'verification-tier',
				name: 'Level 3: 5 stays and 4+ ratings',
				ordinal: 3,
				status: 'active',
			},
		],
	},
};
export default bookingProcessOptions;
