import { describe, expect, it } from 'vitest';
import {
	dayLabel,
	daysUntil,
	defaultEventDate,
	formatEventDate,
	formatMoney,
	formatShortDate,
	formatTime,
	initials,
} from './format';
import { groupIdFromLink, readKeysFromHash } from './session';

describe('format', () => {
	it('formats money for each language', () => {
		expect(formatMoney(30, 'EUR', 'lt')).toMatch(/^30\s€$/);
		expect(formatMoney(30, 'EUR', 'en')).toBe('€30');
		expect(formatMoney(24.9, 'EUR', 'en')).toBe('€24.90');
		expect(formatMoney(15, 'GBP', 'en')).toBe('£15');
	});

	it('makes initials from one or more names', () => {
		expect(initials('Ieva')).toBe('I');
		expect(initials('ieva petraitė')).toBe('IP');
		expect(initials('Teta Rūta Jonaitienė')).toBe('TJ');
		expect(initials('   ')).toBe('?');
	});

	it('counts whole days to the event, ignoring the time of day', () => {
		const event = { date: '2026-12-24', time: '18:00' };
		expect(daysUntil(event, new Date(2026, 11, 16, 23, 59))).toBe(8);
		expect(daysUntil(event, new Date(2026, 11, 24, 9, 0))).toBe(0);
	});

	it('defaults to the next Christmas Eve', () => {
		expect(defaultEventDate(new Date(2026, 10, 1))).toBe('2026-12-24');
		expect(defaultEventDate(new Date(2026, 11, 24))).toBe('2026-12-24');
		expect(defaultEventDate(new Date(2026, 11, 27))).toBe('2027-12-24');
	});

	it('labels chat days as today, yesterday or a date', () => {
		const labels = { today: 'Today', yesterday: 'Yesterday' };
		const now = new Date();
		const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12);
		expect(dayLabel(now.toISOString(), 'en', labels)).toBe('Today');
		expect(dayLabel(yesterday.toISOString(), 'en', labels)).toBe('Yesterday');
		expect(dayLabel('2020-03-05T12:00:00Z', 'en', labels)).toBe('2020-03-05');
		expect(dayLabel('2020-03-05T12:00:00Z', 'lt', labels)).toBe('kovo 5 d., ketvirtadienis');
	});

	it('writes dates the Lithuanian way and times on the 24-hour clock', () => {
		const event = { date: '2026-12-24', time: '18:30' };
		expect(formatEventDate(event, 'lt')).toBe('2026 m. gruodžio 24 d.');
		expect(formatEventDate(event, 'en')).toBe('2026-12-24');
		expect(formatEventDate(event, 'en', true)).toBe('2026-12-24 18:30');
		expect(formatTime(new Date(2026, 11, 24, 7, 5).toISOString(), 'en')).toBe('07:05');
		expect(formatShortDate(new Date(2026, 11, 16, 12).toISOString(), 'lt')).toBe('gruodžio 16 d.');
	});
});

describe('links and keys', () => {
	it('finds the group in pasted invite and personal links', () => {
		expect(groupIdFromLink('https://santa.netlify.app/g/AbCdEfGh123_-xyz/join')).toBe('AbCdEfGh123_-xyz');
		expect(groupIdFromLink('  https://santa.netlify.app/g/AbCdEfGh123_-xyz#k=abc  ')).toBe('AbCdEfGh123_-xyz');
		expect(groupIdFromLink('https://santa.netlify.app/g/AbCdEfGh123_-xyz')).toBe('AbCdEfGh123_-xyz');
		expect(groupIdFromLink('https://santa.netlify.app/welcome')).toBeNull();
		expect(groupIdFromLink('hello')).toBeNull();
	});

	it('reads personal and organizer keys from a link fragment, ignoring junk', () => {
		const key = 'person1.' + 'a'.repeat(43);
		expect(readKeysFromHash(`#k=${key}`)).toEqual({ participantToken: key, adminToken: undefined });
		expect(readKeysFromHash(`#o=${'b'.repeat(43)}`)).toEqual({
			participantToken: undefined,
			adminToken: 'b'.repeat(43),
		});
		expect(readKeysFromHash('#k=short')).toEqual({ participantToken: undefined, adminToken: undefined });
		expect(readKeysFromHash('#k=<script>alert(1)</script>xxxxxxxxxxxx')).toEqual({
			participantToken: undefined,
			adminToken: undefined,
		});
	});
});
