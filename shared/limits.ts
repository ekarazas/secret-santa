/** Input limits shared by the browser and the API, so both validate the same way. */
export const LIMITS = {
	minParticipants: 3,
	maxParticipants: 40,
	nameLength: 40,
	titleLength: 60,
	noteLength: 500,
	maxBudget: 100_000,
	maxRules: 200,
	wishlistItems: 20,
	wishTitleLength: 80,
	wishLinkLength: 500,
	wishNoteLength: 300,
	wishVariationsLength: 120,
	maxPrice: 1_000_000,
	preferencesLength: 600,
	messageLength: 500,
	messagesPerThread: 200,
	/** Largest JSON request body the API accepts, in bytes. */
	maxBodyBytes: 32 * 1024,
	/** Largest image upload, in bytes. The browser resizes and re-encodes photos well below this. */
	maxImageBytes: 600 * 1024,
	imagesPerPerson: 30,
} as const;

/** Groups are deleted this many days after the exchange date. */
export const RETENTION_DAYS_AFTER_EVENT = 45;

export const CURRENCIES = ['EUR', 'USD', 'GBP', 'PLN', 'NOK', 'SEK', 'DKK', 'CHF'] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Private gift preparation steps, in order. */
export const GIFT_STATUSES = ['ideas', 'selected', 'purchased', 'wrapped', 'ready'] as const;
export type GiftStatus = (typeof GIFT_STATUSES)[number];

export const THREADS = ['withRecipient', 'withSanta'] as const;
export type Thread = (typeof THREADS)[number];
