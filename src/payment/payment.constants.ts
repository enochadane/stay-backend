export enum SUBSCRIPTION_TYPE {
	GOOD = 'good',
	BETTER = 'better',
	BEST = 'best',
}

export enum PaymentFor {
	BOOKING = 'booking',
	HOST_SUBSCRIPTION = 'host_subscription',
}

export const SUBSCRIPTION_BENEFITS = {
	good: {
		uploadImageCountLimit: 15,
	},
	better: {
		uploadImageCountLimit: 40,
	},
	best: {
		uploadImageCountLimit: Infinity,
	},
} as const;
