import { describe, expect, it } from 'vitest';
import { formatTyped, isComplete } from './DateTimeInput';

describe('typing a date or time', () => {
	it('adds separators as digits are typed', () => {
		expect(formatTyped('date', '2026')).toBe('2026');
		expect(formatTyped('date', '20261')).toBe('2026-1');
		expect(formatTyped('date', '20261224')).toBe('2026-12-24');
		expect(formatTyped('time', '18')).toBe('18');
		expect(formatTyped('time', '183')).toBe('18:3');
		expect(formatTyped('time', '1830')).toBe('18:30');
	});

	it('lets Backspace remove a separator instead of getting stuck on it', () => {
		// The field showed "2026-1"; Backspace leaves "2026-", which formats back to "2026".
		expect(formatTyped('date', '2026-')).toBe('2026');
		expect(formatTyped('time', '18:')).toBe('18');
	});

	it('ignores letters and extra digits, and accepts pasted values', () => {
		expect(formatTyped('date', '2026a12b24c')).toBe('2026-12-24');
		expect(formatTyped('date', '2026-12-245')).toBe('2026-12-24');
		expect(formatTyped('time', '18:30:59')).toBe('18:30');
		expect(formatTyped('date', '2026.12.24')).toBe('2026-12-24');
	});

	it('only accepts complete, real values', () => {
		expect(isComplete('date', '2026-12-24')).toBe(true);
		expect(isComplete('date', '2028-02-29')).toBe(true);
		expect(isComplete('date', '2026-02-30')).toBe(false);
		expect(isComplete('date', '2026-13-01')).toBe(false);
		expect(isComplete('date', '2026-12')).toBe(false);
		expect(isComplete('time', '23:59')).toBe(true);
		expect(isComplete('time', '24:00')).toBe(false);
		expect(isComplete('time', '18:60')).toBe(false);
		expect(isComplete('time', '18:3')).toBe(false);
	});
});
