/** Returns a uniformly random integer in [0, maxExclusive). */
export type RandomInt = (maxExclusive: number) => number;

export const mathRandomInt: RandomInt = (maxExclusive) => Math.floor(Math.random() * maxExclusive);

export interface DrawRules {
	/** Pairs that never draw each other, in either direction (couples, siblings…). */
	exclusions?: ReadonlyArray<readonly [number, number]>;
	/** [giver, receiver] pairs that must not repeat (for example last year's draw). */
	previous?: ReadonlyArray<readonly [number, number]>;
}

const SAMPLING_ATTEMPTS = 5_000;
const SEARCH_STEP_LIMIT = 200_000;

/**
 * Draws a Secret Santa assignment for `count` people.
 *
 * Returns `receivers`, where `receivers[giver]` is the index of the person `giver` buys for,
 * or `null` when the rules leave no valid draw. Nobody ever draws themselves.
 *
 * Random permutations are sampled first, which makes every valid draw equally likely. Only when
 * the rules are so tight that sampling keeps failing does it fall back to a randomised search.
 */
export function drawAssignments(count: number, rules: DrawRules, randomInt: RandomInt): number[] | null {
	if (count < 2) return null;

	const allowed = buildAllowedMatrix(count, rules);
	// Everyone needs at least one person to give to and one person to receive from.
	for (let person = 0; person < count; person++) {
		if (!allowed[person].includes(true)) return null;
		if (!allowed.some((row) => row[person])) return null;
	}

	for (let attempt = 0; attempt < SAMPLING_ATTEMPTS; attempt++) {
		const candidate = shuffle(range(count), randomInt);
		if (candidate.every((receiver, giver) => allowed[giver][receiver])) return candidate;
	}

	return searchAssignment(allowed, randomInt);
}

function buildAllowedMatrix(count: number, { exclusions = [], previous = [] }: DrawRules): boolean[][] {
	const allowed = Array.from({ length: count }, (_, giver) =>
		Array.from({ length: count }, (_, receiver) => giver !== receiver),
	);
	const inRange = (a: number, b: number) => a >= 0 && b >= 0 && a < count && b < count;
	for (const [a, b] of exclusions) {
		if (!inRange(a, b)) continue;
		allowed[a][b] = false;
		allowed[b][a] = false;
	}
	for (const [giver, receiver] of previous) {
		if (inRange(giver, receiver)) allowed[giver][receiver] = false;
	}
	return allowed;
}

/** Backtracking search, most constrained giver first, with random candidate order. */
function searchAssignment(allowed: boolean[][], randomInt: RandomInt): number[] | null {
	const count = allowed.length;
	const options = allowed.map((row) => row.filter(Boolean).length);
	const givers = shuffle(range(count), randomInt).sort((a, b) => options[a] - options[b]);
	const receivers = new Array<number>(count).fill(-1);
	const taken = new Array<boolean>(count).fill(false);
	let steps = 0;

	const place = (position: number): boolean => {
		if (position === count) return true;
		if (++steps > SEARCH_STEP_LIMIT) return false;
		const giver = givers[position];
		for (const receiver of shuffle(range(count), randomInt)) {
			if (taken[receiver] || !allowed[giver][receiver]) continue;
			taken[receiver] = true;
			receivers[giver] = receiver;
			if (place(position + 1)) return true;
			taken[receiver] = false;
			receivers[giver] = -1;
		}
		return false;
	};

	return place(0) ? receivers : null;
}

function range(count: number): number[] {
	return Array.from({ length: count }, (_, index) => index);
}

/** Fisher–Yates shuffle, in place. */
function shuffle<T>(items: T[], randomInt: RandomInt): T[] {
	for (let i = items.length - 1; i > 0; i--) {
		const j = randomInt(i + 1);
		[items[i], items[j]] = [items[j], items[i]];
	}
	return items;
}
