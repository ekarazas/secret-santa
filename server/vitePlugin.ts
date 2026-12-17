import type { IncomingMessage } from 'node:http';
import type { Plugin } from 'vite';
import type * as ApiModule from './api';
import type * as KvModule from './kv';

/**
 * Serves `/api/*` from the Vite dev server with an in-memory store, so `npm run dev` works
 * without the Netlify CLI. Data is lost when the dev server restarts.
 * Use `npx netlify dev` to run against the real Netlify Functions and Blobs runtime instead.
 */
export function devApi(): Plugin {
	return {
		name: 'secret-santa-dev-api',
		apply: 'serve',
		configureServer(server) {
			// Loaded through Vite, so API code changes apply without restarting the dev server.
			const load = <T>(path: string) => server.ssrLoadModule(path) as Promise<T>;
			const storeReady = load<typeof KvModule>('/server/kv.ts').then((kv) => kv.memoryStore());

			server.middlewares.use(async (req, res, next) => {
				if (!req.url?.startsWith('/api/')) return next();
				try {
					const [{ handleApi }, store] = await Promise.all([
						load<typeof ApiModule>('/server/api.ts'),
						storeReady,
					]);
					const response = await handleApi(await toRequest(req), { store });
					res.statusCode = response.status;
					response.headers.forEach((value, key) => {
						if (key !== 'set-cookie') res.setHeader(key, value);
					});
					const cookies = response.headers.getSetCookie();
					if (cookies.length) res.setHeader('Set-Cookie', cookies);
					res.end(Buffer.from(await response.arrayBuffer()));
				} catch (error) {
					next(error);
				}
			});
		},
	};
}

async function toRequest(req: IncomingMessage): Promise<Request> {
	const headers = new Headers();
	for (const [key, value] of Object.entries(req.headers)) {
		if (typeof value === 'string') headers.set(key, value);
		else if (Array.isArray(value)) value.forEach((item) => headers.append(key, item));
	}
	const method = req.method ?? 'GET';
	let body: Uint8Array<ArrayBuffer> | undefined;
	if (method !== 'GET' && method !== 'HEAD') {
		const chunks: Buffer[] = [];
		for await (const chunk of req) chunks.push(chunk as Buffer);
		body = new Uint8Array(Buffer.concat(chunks));
	}
	return new Request(new URL(req.url ?? '/', 'http://localhost'), { method, headers, body });
}
