import { describe, expect, it } from 'vitest';
import { en } from './en';
import { addressName } from './index';
import { lt } from './lt';

function keys(node: object, prefix = ''): string[] {
	return Object.entries(node).flatMap(([key, value]) =>
		typeof value === 'string' || 'other' in value ? [`${prefix}${key}`] : keys(value, `${prefix}${key}.`),
	);
}

describe('translations', () => {
	it('has every English key in Lithuanian', () => {
		expect(keys(lt).sort()).toEqual(keys(en).sort());
	});

	it('keeps the same placeholders in both languages', () => {
		const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
		const get = (root: object, key: string) =>
			key.split('.').reduce<unknown>((node, part) => (node as Record<string, unknown>)[part], root);
		for (const key of keys(en)) {
			const english = get(en, key);
			const lithuanian = get(lt, key);
			const englishText = typeof english === 'string' ? english : (english as { other: string }).other;
			const lithuanianText =
				typeof lithuanian === 'string' ? lithuanian : (lithuanian as { other: string }).other;
			expect(placeholders(lithuanianText), key).toEqual(placeholders(englishText));
		}
	});
});

describe('addressName', () => {
	it('uses the Lithuanian vocative for common endings', () => {
		expect(addressName('Jonas', 'lt')).toBe('Jonai');
		expect(addressName('Tėtis', 'lt')).toBe('Tėti');
		expect(addressName('Paulius', 'lt')).toBe('Pauliau');
		expect(addressName('Močiutė', 'lt')).toBe('Močiute');
		expect(addressName('Ieva Petraitė', 'lt')).toBe('Ieva');
	});

	it('leaves names as they are in English', () => {
		expect(addressName('Jonas', 'en')).toBe('Jonas');
	});
});
