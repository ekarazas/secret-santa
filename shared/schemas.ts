import { z } from 'zod';
import { CURRENCIES, GIFT_STATUSES, LIMITS, THREADS } from './limits';

/*
 * Validation messages are translation keys (see src/i18n). The browser shows them in the
 * person's language; the API returns them in `issues` so the browser can do the same.
 */

// Control characters (other than the newline in multi-line text) and Unicode direction overrides
// have no place in names or notes and can be used to make text look like something else.
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0009\u000B-\u001F\u007F‪-‮⁦-⁩]/g;

export const singleLine = (max: number) =>
	z
		.string()
		.transform((value) => value.replace(CONTROL_CHARS, '').replace(/\s+/g, ' ').trim())
		.pipe(z.string().max(max, 'validation.tooLong'));

export const multiLine = (max: number) =>
	z
		.string()
		.transform((value) =>
			value
				.replace(/\r\n?/g, '\n')
				.replace(CONTROL_CHARS, '')
				.replace(/[ \t]+\n/g, '\n')
				.replace(/\n{3,}/g, '\n\n')
				.trim(),
		)
		.pipe(z.string().max(max, 'validation.tooLong'));

const required = (max: number, message: string) => singleLine(max).pipe(z.string().min(1, message));

const isoDate = z
	.string()
	.regex(/^\d{4}-\d{2}-\d{2}$/, 'validation.date')
	.refine((value) => {
		const date = new Date(`${value}T00:00:00Z`);
		return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
	}, 'validation.date');

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'validation.time');

/** Only plain web links: blocks `javascript:` and other schemes that could run code when clicked. */
export function isSafeWebLink(value: string): boolean {
	try {
		const url = new URL(value);
		return url.protocol === 'https:' || url.protocol === 'http:';
	} catch {
		return false;
	}
}

const optionalLink = singleLine(LIMITS.wishLinkLength).refine(
	(value) => value === '' || isSafeWebLink(value),
	'validation.link',
);

export const idSchema = z.string().regex(/^[A-Za-z0-9_-]{4,64}$/, 'validation.invalid');

/** Images are stored per person: `{participantId}/{random}`. */
export const imageIdSchema = z.string().regex(/^[A-Za-z0-9_-]{4,64}\/[A-Za-z0-9_-]{8,64}$/, 'validation.invalid');

export const participantNameSchema = required(LIMITS.nameLength, 'validation.nameRequired');

export const eventSchema = z.object({
	title: required(LIMITS.titleLength, 'validation.groupNameRequired'),
	date: isoDate,
	time: time.default('18:00'),
	budget: z.number().int('validation.wholeNumber').min(0).max(LIMITS.maxBudget).nullable().default(null),
	currency: z.enum(CURRENCIES).default('EUR'),
	note: multiLine(LIMITS.noteLength).default(''),
});

const pair = z.tuple([z.int().nonnegative(), z.int().nonnegative()]);

/** People and draw rules. Rules refer to people by their position in `participants`. */
export const setupSchema = z
	.object({
		participants: z
			.array(z.object({ id: idSchema.optional(), name: participantNameSchema }))
			.min(LIMITS.minParticipants, 'validation.tooFewPeople')
			.max(LIMITS.maxParticipants, 'validation.tooManyPeople'),
		/** Pairs that never draw each other, in either direction (e.g. couples). */
		exclusions: z.array(pair).max(LIMITS.maxRules).default([]),
		/** Last year's [giver, receiver] pairs, so nobody gets the same person twice in a row. */
		previous: z.array(pair).max(LIMITS.maxRules).default([]),
	})
	.superRefine((value, ctx) => {
		const seen = new Set<string>();
		value.participants.forEach(({ name }, index) => {
			const key = name.toLocaleLowerCase();
			if (seen.has(key)) {
				ctx.addIssue({
					code: 'custom',
					path: ['participants', index, 'name'],
					message: 'validation.duplicateName',
				});
			}
			seen.add(key);
		});
		for (const field of ['exclusions', 'previous'] as const) {
			value[field].forEach(([a, b], index) => {
				if (a >= value.participants.length || b >= value.participants.length || a === b) {
					ctx.addIssue({ code: 'custom', path: [field, index], message: 'validation.invalidRule' });
				}
			});
		}
	});

export const createGroupSchema = z
	.object({
		event: eventSchema,
		setup: setupSchema,
		/** Position of the organizer in `setup.participants`, or null when they are not taking part. */
		organizerIndex: z.int().nonnegative().nullable().default(null),
	})
	.refine(
		(value) => value.organizerIndex === null || value.organizerIndex < value.setup.participants.length,
		'validation.invalid',
	);

export const claimSchema = z.object({ participantId: idSchema });

export const wishItemSchema = z.object({
	id: idSchema,
	title: required(LIMITS.wishTitleLength, 'validation.wishRequired'),
	link: optionalLink.default(''),
	price: z.number().min(0).max(LIMITS.maxPrice).multipleOf(0.01).nullable().default(null),
	imageId: imageIdSchema.nullable().default(null),
	variations: singleLine(LIMITS.wishVariationsLength).default(''),
	note: multiLine(LIMITS.wishNoteLength).default(''),
});

export const wishlistSchema = z.object({
	items: z.array(wishItemSchema).max(LIMITS.wishlistItems, 'validation.tooManyWishes'),
	preferences: multiLine(LIMITS.preferencesLength).default(''),
});

export const profileUpdateSchema = z
	.object({
		photo: imageIdSchema.nullable().optional(),
		wishlist: wishlistSchema.optional(),
		giftStatus: z.enum(GIFT_STATUSES).optional(),
	})
	.refine((value) => Object.values(value).some((field) => field !== undefined), 'validation.invalid');

export const sendMessageSchema = z.object({
	thread: z.enum(THREADS),
	text: multiLine(LIMITS.messageLength).pipe(z.string().min(1, 'validation.messageRequired')),
});

export const markReadSchema = z.object({ thread: z.enum(THREADS) });

export const participantRefSchema = z.object({ participantId: idSchema });

/** Resetting a draw deletes every match and conversation, so it has to be asked for explicitly. */
export const resetDrawSchema = z.object({ confirm: z.literal(true) });

export type EventInput = z.input<typeof eventSchema>;
export type EventDetails = z.output<typeof eventSchema>;
export type SetupInput = z.input<typeof setupSchema>;
export type Setup = z.output<typeof setupSchema>;
export type CreateGroupInput = z.input<typeof createGroupSchema>;
export type WishItem = z.output<typeof wishItemSchema>;
export type WishItemInput = z.input<typeof wishItemSchema>;
export type Wishlist = z.output<typeof wishlistSchema>;
export type ProfileUpdate = z.input<typeof profileUpdateSchema>;
