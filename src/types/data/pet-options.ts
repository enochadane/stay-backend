const petOptions = {
	status: 'success',
	data: {
		sizes: [
			{
				id: 1002,
				locale_key: 'less-than-20-lbs',
				status: 'active',
				name: 'Less than 20 lbs',
				type: 'size',
				ordinal: 1,
			},
			{
				id: 1003,
				locale_key: 'more-than-20-lbs',
				status: 'active',
				name: 'More than 20 lbs',
				type: 'size',
				ordinal: 2,
			},
		],
		types: [
			{
				id: 1000,
				locale_key: 'dogs',
				status: 'active',
				name: 'Dogs',
				type: 'type',
				ordinal: 1,
			},
			{
				id: 1001,
				locale_key: 'cats',
				status: 'active',
				name: 'Cats',
				type: 'type',
				ordinal: 2,
			},
			{
				id: 1004,
				locale_key: 'any-pet',
				status: 'active',
				name: 'Any type of pet',
				type: 'type',
				ordinal: 3,
			},
		],
	},
};
export default petOptions;
