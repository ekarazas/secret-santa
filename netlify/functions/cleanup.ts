import { getStore } from '@netlify/blobs';
import type { Config } from '@netlify/functions';
import { purgeExpiredGroups } from '../../server/api';
import { blobStore } from '../../server/kv';

/** Daily: removes groups whose retention period has ended, even if nobody opens them again. */
export default async (): Promise<void> => {
	const deleted = await purgeExpiredGroups(blobStore(getStore({ name: 'secret-santa', consistency: 'strong' })));
	console.log(`Removed ${deleted} expired group(s)`);
};

export const config: Config = {
	schedule: '@daily',
};
