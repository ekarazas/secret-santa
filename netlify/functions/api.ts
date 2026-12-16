import { getStore } from '@netlify/blobs';
import type { Config } from '@netlify/functions';
import { handleApi } from '../../server/api';
import { blobStore } from '../../server/kv';

export default async (request: Request): Promise<Response> => {
	// Strong consistency: a name picked a moment ago must show as taken on the next read.
	const store = blobStore(getStore({ name: 'secret-santa', consistency: 'strong' }));
	return handleApi(request, { store });
};

export const config: Config = {
	path: '/api/*',
};
