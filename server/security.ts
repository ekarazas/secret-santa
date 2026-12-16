import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import type { RandomInt } from '../shared/draw';

/** Cryptographically secure random integers for the draw. */
export const secureRandomInt: RandomInt = (maxExclusive) => randomInt(maxExclusive);

/** A URL-safe random id. 16 bytes = 128 bits: unguessable. */
export function newId(bytes = 16): string {
	return randomBytes(bytes).toString('base64url');
}

/** A URL-safe random secret. 32 bytes = 256 bits. */
export function newSecret(): string {
	return randomBytes(32).toString('base64url');
}

/** Only hashes of secrets are stored, so a leaked store does not leak working links. */
export function hashSecret(secret: string): string {
	return createHash('sha256').update(secret, 'utf8').digest('hex');
}

/** Compares a secret with a stored hash in constant time. */
export function secretMatches(secret: string, storedHash: string): boolean {
	const actual = Buffer.from(hashSecret(secret), 'hex');
	const expected = Buffer.from(storedHash, 'hex');
	return actual.length === expected.length && timingSafeEqual(actual, expected);
}

const ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

export function isValidId(value: string): boolean {
	return ID_PATTERN.test(value);
}
