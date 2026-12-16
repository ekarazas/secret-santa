import { describe, expect, it } from 'vitest';
import {
	createGroupSchema,
	eventSchema,
	isSafeWebLink,
	profileUpdateSchema,
	sendMessageSchema,
	setupSchema,
	wishItemSchema,
} from './schemas';

const people = (...names: string[]) => names.map((name) => ({ name }));

describe('text clean-up', () => {
	it('trims, collapses spaces and removes control and direction-override characters', () => {
		const result = setupSchema.parse({ participants: people('  Ieva\u0007  ', 'Jo‮nas', 'Ma   ma') });
		expect(result.participants.map((person) => person.name)).toEqual(['Ieva', 'Jonas', 'Ma ma']);
	});

	it('keeps line breaks in multi-line text but limits blank lines', () => {
		const result = sendMessageSchema.parse({ thread: 'withSanta', text: 'Labas\r\n\r\n\r\n\r\nKaip sekasi?  ' });
		expect(result.text).toBe('Labas\n\nKaip sekasi?');
	});
});

describe('event', () => {
	it('fills in sensible defaults', () => {
		expect(eventSchema.parse({ title: 'Kalėdos', date: '2026-12-24' })).toEqual({
			title: 'Kalėdos',
			date: '2026-12-24',
			time: '18:00',
			budget: null,
			currency: 'EUR',
			note: '',
		});
	});

	it.each([
		[{ title: '', date: '2026-12-24' }, 'validation.groupNameRequired'],
		[{ title: 'X', date: '2026-02-30' }, 'validation.date'],
		[{ title: 'X', date: '24.12.2026' }, 'validation.date'],
		[{ title: 'X', date: '2026-12-24', time: '25:00' }, 'validation.time'],
		[{ title: 'X', date: '2026-12-24', budget: 12.5 }, 'validation.wholeNumber'],
		[{ title: 'X'.repeat(61), date: '2026-12-24' }, 'validation.tooLong'],
	])('rejects %j with %s', (input, message) => {
		const result = eventSchema.safeParse(input);
		expect(result.success).toBe(false);
		expect(result.error?.issues[0].message).toBe(message);
	});

	it('rejects unknown currencies', () => {
		expect(eventSchema.safeParse({ title: 'X', date: '2026-12-24', currency: 'BTC' }).success).toBe(false);
	});
});

describe('people and rules', () => {
	it('needs at least three people', () => {
		const result = setupSchema.safeParse({ participants: people('A', 'B') });
		expect(result.error?.issues[0].message).toBe('validation.tooFewPeople');
	});

	it('treats names that differ only in case as duplicates', () => {
		const result = setupSchema.safeParse({ participants: people('Ieva', 'IEVA', 'Jonas') });
		expect(result.error?.issues[0].message).toBe('validation.duplicateName');
	});

	it.each([[[0, 0]], [[0, 3]]])('rejects the rule %j', (rule) => {
		const result = setupSchema.safeParse({ participants: people('A', 'B', 'C'), exclusions: [rule] });
		expect(result.error?.issues[0].message).toBe('validation.invalidRule');
	});

	it('checks that the organizer is one of the people', () => {
		const event = { title: 'X', date: '2026-12-24' };
		const setup = { participants: people('A', 'B', 'C') };
		expect(createGroupSchema.safeParse({ event, setup, organizerIndex: 2 }).success).toBe(true);
		expect(createGroupSchema.safeParse({ event, setup, organizerIndex: 3 }).success).toBe(false);
	});
});

describe('wishlist', () => {
	it.each(['https://shop.lt/item?id=1', 'http://example.com'])('accepts the web link %s', (link) => {
		expect(isSafeWebLink(link)).toBe(true);
	});

	it.each(['javascript:alert(1)', 'data:text/html,<script>', 'ftp://x', 'shop.lt', ''])(
		'rejects %s as a link',
		(link) => {
			expect(isSafeWebLink(link)).toBe(false);
		},
	);

	it('accepts a wish without a link but not with a dangerous one', () => {
		expect(wishItemSchema.safeParse({ id: 'abcd', title: 'Knyga' }).success).toBe(true);
		const result = wishItemSchema.safeParse({ id: 'abcd', title: 'Knyga', link: 'javascript:alert(1)' });
		expect(result.error?.issues[0].message).toBe('validation.link');
	});

	it('allows prices with cents but not fractions of a cent', () => {
		expect(wishItemSchema.safeParse({ id: 'abcd', title: 'X', price: 24.9 }).success).toBe(true);
		expect(wishItemSchema.safeParse({ id: 'abcd', title: 'X', price: 24.999 }).success).toBe(false);
	});

	it('only accepts image ids in the owner/name form', () => {
		expect(wishItemSchema.safeParse({ id: 'abcd', title: 'X', imageId: 'person1/abcdefgh12' }).success).toBe(true);
		expect(wishItemSchema.safeParse({ id: 'abcd', title: 'X', imageId: '../../etc/passwd' }).success).toBe(false);
	});

	it('refuses an empty profile update', () => {
		expect(profileUpdateSchema.safeParse({}).success).toBe(false);
		expect(profileUpdateSchema.safeParse({ giftStatus: 'wrapped' }).success).toBe(true);
		expect(profileUpdateSchema.safeParse({ giftStatus: 'lost' }).success).toBe(false);
	});
});

describe('messages', () => {
	it('refuses empty and over-long messages', () => {
		expect(sendMessageSchema.safeParse({ thread: 'withSanta', text: '   ' }).error?.issues[0].message).toBe(
			'validation.messageRequired',
		);
		expect(sendMessageSchema.safeParse({ thread: 'withSanta', text: 'x'.repeat(501) }).success).toBe(false);
		expect(sendMessageSchema.safeParse({ thread: 'someoneElse', text: 'Labas' }).success).toBe(false);
	});
});
