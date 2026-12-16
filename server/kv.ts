import type { Store } from '@netlify/blobs';

/** The small slice of key-value storage the API needs. */
export interface KeyValueStore {
	getJSON<T>(key: string): Promise<T | null>;
	/** Writes `value`. With `onlyIfNew`, writes only if the key does not exist yet and returns whether it wrote. */
	setJSON(key: string, value: unknown, options?: { onlyIfNew?: boolean }): Promise<boolean>;
	getBytes(key: string): Promise<{ data: ArrayBuffer; contentType: string } | null>;
	setBytes(key: string, data: ArrayBuffer, contentType: string): Promise<void>;
	delete(key: string): Promise<void>;
	listKeys(prefix: string): Promise<string[]>;
}

export function blobStore(store: Store): KeyValueStore {
	return {
		async getJSON<T>(key: string) {
			return ((await store.get(key, { type: 'json' })) as T | null) ?? null;
		},
		async setJSON(key, value, options) {
			const result = await store.setJSON(key, value, options?.onlyIfNew ? { onlyIfNew: true } : undefined);
			return result.modified;
		},
		async getBytes(key) {
			const result = await store.getWithMetadata(key, { type: 'arrayBuffer' });
			if (!result) return null;
			return { data: result.data, contentType: String(result.metadata.contentType ?? '') };
		},
		async setBytes(key, data, contentType) {
			await store.set(key, data, { metadata: { contentType } });
		},
		async delete(key) {
			await store.delete(key);
		},
		async listKeys(prefix) {
			const { blobs } = await store.list({ prefix });
			return blobs.map((blob) => blob.key);
		},
	};
}

/** In-memory store for tests and local development. Data is lost when the process stops. */
export function memoryStore(): KeyValueStore {
	const data = new Map<string, string>();
	const bytes = new Map<string, { data: ArrayBuffer; contentType: string }>();
	return {
		async getJSON<T>(key: string) {
			const value = data.get(key);
			return value === undefined ? null : (JSON.parse(value) as T);
		},
		async setJSON(key, value, options) {
			if (options?.onlyIfNew && data.has(key)) return false;
			data.set(key, JSON.stringify(value));
			return true;
		},
		async getBytes(key) {
			return bytes.get(key) ?? null;
		},
		async setBytes(key, value, contentType) {
			bytes.set(key, { data: value, contentType });
		},
		async delete(key) {
			data.delete(key);
			bytes.delete(key);
		},
		async listKeys(prefix) {
			return [...data.keys(), ...bytes.keys()].filter((key) => key.startsWith(prefix));
		},
	};
}
