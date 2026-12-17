import type { z } from 'zod';
import { LIMITS } from '../shared/limits';
import type { ApiErrorBody, ApiErrorCode } from '../shared/types';

/** An error the API reports to the browser. `message` is an English fallback; the browser translates `code`. */
export class HttpError extends Error {
	constructor(
		readonly status: number,
		readonly code: ApiErrorCode,
		message: string,
		readonly issues?: { path: string; message: string }[],
	) {
		super(message);
	}
}

const SECURITY_HEADERS = {
	'X-Content-Type-Options': 'nosniff',
	'Referrer-Policy': 'no-referrer',
	'X-Robots-Tag': 'noindex, nofollow',
	'Cross-Origin-Resource-Policy': 'same-origin',
} as const;

const JSON_HEADERS = {
	...SECURITY_HEADERS,
	'Content-Type': 'application/json; charset=utf-8',
	// Responses hold personal data: never cache them anywhere.
	'Cache-Control': 'no-store',
} as const;

export function json(body: unknown, status = 200, cookies: string[] = []): Response {
	const headers = new Headers(JSON_HEADERS);
	cookies.forEach((cookie) => headers.append('Set-Cookie', cookie));
	return new Response(JSON.stringify(body), { status, headers });
}

export function noContent(): Response {
	return new Response(null, { status: 204, headers: JSON_HEADERS });
}

/** Serves an uploaded image. Image URLs are unguessable and never change, so the browser may keep them. */
export function image(data: ArrayBuffer, contentType: string): Response {
	return new Response(data, {
		status: 200,
		headers: {
			...SECURITY_HEADERS,
			'Content-Type': contentType,
			'Cache-Control': 'private, max-age=31536000, immutable',
			'Content-Security-Policy': "default-src 'none'; sandbox",
			'Content-Disposition': 'inline',
		},
	});
}

export function errorResponse(error: HttpError): Response {
	const body: ApiErrorBody = { error: { code: error.code, message: error.message, issues: error.issues } };
	return json(body, error.status);
}

async function readLimited(request: Request, maxBytes: number): Promise<Uint8Array> {
	const declared = Number(request.headers.get('content-length') ?? 0);
	if (declared > maxBytes) throw new HttpError(413, 'payload_too_large', 'The request is too large.');
	const data = new Uint8Array(await request.arrayBuffer());
	if (data.byteLength > maxBytes) throw new HttpError(413, 'payload_too_large', 'The request is too large.');
	return data;
}

/** Reads a JSON body of limited size and validates it with `schema`. */
export async function readBody<S extends z.ZodType>(request: Request, schema: S): Promise<z.output<S>> {
	const contentType = request.headers.get('content-type') ?? '';
	if (!contentType.toLowerCase().startsWith('application/json')) {
		throw new HttpError(415, 'unsupported_media_type', 'Send the request body as JSON.');
	}
	const text = new TextDecoder().decode(await readLimited(request, LIMITS.maxBodyBytes));

	let data: unknown;
	try {
		data = JSON.parse(text);
	} catch {
		throw new HttpError(400, 'bad_request', 'The request body is not valid JSON.');
	}

	const result = schema.safeParse(data);
	if (!result.success) {
		const issues = result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }));
		throw new HttpError(400, 'validation_failed', 'Some fields are not valid.', issues);
	}
	return result.data;
}

/**
 * Reads an uploaded image. The type is decided by the file's own bytes, not by what the client
 * claims, and only formats browsers display safely are accepted.
 */
export async function readImage(request: Request): Promise<{ data: ArrayBuffer; contentType: string }> {
	const data = await readLimited(request, LIMITS.maxImageBytes);
	const contentType = sniffImageType(data);
	if (!contentType) throw new HttpError(415, 'unsupported_image', 'Upload a JPEG, PNG or WebP image.');
	return { data: data.slice().buffer, contentType };
}

function sniffImageType(bytes: Uint8Array): string | null {
	const startsWith = (offset: number, ...values: number[]) => values.every((value, i) => bytes[offset + i] === value);
	if (startsWith(0, 0xff, 0xd8, 0xff)) return 'image/jpeg';
	if (startsWith(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'image/png';
	if (startsWith(0, 0x52, 0x49, 0x46, 0x46) && startsWith(8, 0x57, 0x45, 0x42, 0x50)) return 'image/webp';
	return null;
}

/** Reads the token from an `Authorization: Bearer <token>` header. */
export function bearerToken(request: Request): string {
	const header = request.headers.get('authorization') ?? '';
	const match = /^Bearer ([A-Za-z0-9_.-]{1,200})$/.exec(header);
	if (!match) throw new HttpError(401, 'unauthorized', 'This link is not valid.');
	return match[1];
}

/**
 * A backup copy of a person's key, kept by the browser in an HttpOnly cookie. Browsers clear a
 * site's localStorage on their own (Safari after 7 days without a visit, in-app browsers whenever
 * they like), but keep cookies the server set. Scoped to the group's API path, unreadable by scripts.
 */
export type KeyCookie = 'participant' | 'organizer';

const COOKIE_NAMES: Record<KeyCookie, string> = { participant: 'ss_p', organizer: 'ss_o' };
const MAX_COOKIE_AGE_SECONDS = 400 * 24 * 60 * 60;

export function keyCookie(kind: KeyCookie, groupId: string, token: string | null, expiresAt?: Date, now = new Date()) {
	const attributes = `Path=/api/groups/${groupId}; HttpOnly; Secure; SameSite=Strict`;
	if (!token || !expiresAt) return `${COOKIE_NAMES[kind]}=; Max-Age=0; ${attributes}`;
	const seconds = Math.floor((expiresAt.getTime() - now.getTime()) / 1000);
	const maxAge = Math.min(Math.max(seconds, 0), MAX_COOKIE_AGE_SECONDS);
	return `${COOKIE_NAMES[kind]}=${token}; Max-Age=${maxAge}; ${attributes}`;
}

/** Reads a key cookie, or null when it is missing or malformed. */
export function readKeyCookie(request: Request, kind: KeyCookie): string | null {
	const name = COOKIE_NAMES[kind];
	for (const part of (request.headers.get('cookie') ?? '').split(';')) {
		const [key, ...value] = part.trim().split('=');
		if (key === name) {
			const token = value.join('=');
			return /^[A-Za-z0-9_.-]{1,200}$/.test(token) ? token : null;
		}
	}
	return null;
}
