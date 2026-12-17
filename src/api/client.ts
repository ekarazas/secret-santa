import type { ApiErrorBody, ApiErrorCode } from '../../shared/types';

export class ApiError extends Error {
	constructor(
		readonly status: number,
		readonly code: ApiErrorCode | 'network',
		message: string,
		readonly issues: { path: string; message: string }[] = [],
	) {
		super(message);
	}
}

interface RequestOptions {
	method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
	token?: string;
	body?: unknown;
	/** Raw upload body (images). */
	blob?: Blob;
	signal?: AbortSignal;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
	const headers: Record<string, string> = { Accept: 'application/json' };
	if (options.token) headers.Authorization = `Bearer ${options.token}`;
	let body: BodyInit | undefined;
	if (options.blob) {
		headers['Content-Type'] = options.blob.type || 'application/octet-stream';
		body = options.blob;
	} else if (options.body !== undefined) {
		headers['Content-Type'] = 'application/json';
		body = JSON.stringify(options.body);
	}

	let response: Response;
	try {
		response = await fetch(`/api${path}`, {
			method: options.method ?? 'GET',
			headers,
			body,
			signal: options.signal,
			// Same-origin only: lets the server keep its backup copy of the key in an HttpOnly cookie.
			credentials: 'same-origin',
			cache: 'no-store',
		});
	} catch (error) {
		if (error instanceof DOMException && error.name === 'AbortError') throw error;
		throw new ApiError(0, 'network', 'Network error');
	}

	if (response.status === 204) return undefined as T;
	const data = (await response.json().catch(() => null)) as unknown;
	if (!response.ok) {
		const error = (data as ApiErrorBody | null)?.error;
		throw new ApiError(
			response.status,
			error?.code ?? 'internal_error',
			error?.message ?? response.statusText,
			error?.issues,
		);
	}
	return data as T;
}

export const imageUrl = (groupId: string, imageId: string) => `/api/groups/${groupId}/images/${imageId}`;
