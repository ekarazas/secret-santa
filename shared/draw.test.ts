import { describe, expect, it } from 'vitest';
import { drawAssignments, mathRandomInt, type DrawRules } from './draw';

function expectValid(receivers: number[] | null, count: number, rules: DrawRules = {}) {
	expect(receivers).not.toBeNull();
	const result = receivers!;
	expect([...result].sort((a, b) => a - b)).toEqual(Array.from({ length: count }, (_, i) => i));
	result.forEach((receiver, giver) => expect(receiver).not.toBe(giver));
	for (const [a, b] of rules.exclusions ?? []) {
		expect(result[a]).not.toBe(b);
		expect(result[b]).not.toBe(a);
	}
	for (const [giver, receiver] of rules.previous ?? []) {
		expect(result[giver]).not.toBe(receiver);
	}
}

describe('drawAssignments', () => {
	it('gives everyone exactly one other person', () => {
		for (let count = 2; count <= 30; count++) {
			expectValid(drawAssignments(count, {}, mathRandomInt), count);
		}
	});

	it('keeps excluded pairs apart in both directions', () => {
		const rules: DrawRules = {
			exclusions: [
				[0, 1],
				[2, 3],
				[4, 5],
			],
		};
		for (let run = 0; run < 200; run++) {
			expectValid(drawAssignments(6, rules, mathRandomInt), 6, rules);
		}
	});

	it("does not repeat last year's pairs, but allows the reverse direction", () => {
		const rules: DrawRules = {
			previous: [
				[0, 1],
				[1, 2],
				[2, 3],
				[3, 0],
			],
		};
		const seenReverse = new Set<string>();
		for (let run = 0; run < 300; run++) {
			const result = drawAssignments(4, rules, mathRandomInt);
			expectValid(result, 4, rules);
			if (result![1] === 0) seenReverse.add('1→0');
		}
		expect(seenReverse.has('1→0')).toBe(true);
	});

	it('returns null when the rules make a draw impossible', () => {
		expect(drawAssignments(1, {}, mathRandomInt)).toBeNull();
		// Person 0 is excluded from everyone else.
		expect(
			drawAssignments(
				4,
				{
					exclusions: [
						[0, 1],
						[0, 2],
						[0, 3],
					],
				},
				mathRandomInt,
			),
		).toBeNull();
		// Three people where two may not draw each other: both would have to give to person 2.
		expect(drawAssignments(3, { exclusions: [[0, 1]] }, mathRandomInt)).toBeNull();
		// Nobody may give to person 0.
		expect(
			drawAssignments(
				3,
				{
					previous: [
						[1, 0],
						[2, 0],
					],
				},
				mathRandomInt,
			),
		).toBeNull();
	});

	it('finds the only valid draws under tight rules', () => {
		const rules: DrawRules = {
			exclusions: [
				[0, 1],
				[2, 3],
			],
		};
		for (let run = 0; run < 50; run++) {
			expectValid(drawAssignments(4, rules, mathRandomInt), 4, rules);
		}
	});

	it('picks valid draws with roughly equal probability', () => {
		// Three people have exactly two valid draws: 0→1→2→0 and 0→2→1→0.
		const counts = new Map<string, number>();
		const runs = 4000;
		for (let run = 0; run < runs; run++) {
			const key = drawAssignments(3, {}, mathRandomInt)!.join(',');
			counts.set(key, (counts.get(key) ?? 0) + 1);
		}
		expect(counts.size).toBe(2);
		for (const value of counts.values()) {
			expect(value / runs).toBeGreaterThan(0.45);
			expect(value / runs).toBeLessThan(0.55);
		}
	});
});
