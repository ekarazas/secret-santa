import { beforeEach, describe, expect, it } from 'vitest';
import { RETENTION_DAYS_AFTER_EVENT } from '../shared/limits';
import type { CreateGroupInput } from '../shared/schemas';
import type {
	AdminGroupResponse,
	ClaimResponse,
	CreateGroupResponse,
	GroupResponse,
	MatchResponse,
	MeResponse,
	MessagesResponse,
	RestoreKeysResponse,
} from '../shared/types';
import { handleApi, purgeExpiredGroups } from './api';
import { memoryStore, type KeyValueStore } from './kv';

let store: KeyValueStore;
let now: Date;

async function call(
	method: string,
	path: string,
	options: { body?: unknown; token?: string; raw?: Uint8Array<ArrayBuffer>; cookie?: string } = {},
) {
	const headers: Record<string, string> = {};
	if (options.cookie) headers.cookie = options.cookie;
	if (options.body !== undefined) headers['content-type'] = 'application/json';
	if (options.raw) headers['content-type'] = 'image/webp';
	if (options.token) headers.authorization = `Bearer ${options.token}`;
	const response = await handleApi(
		new Request(`http://localhost${path}`, {
			method,
			headers,
			body: options.raw ?? (options.body === undefined ? undefined : JSON.stringify(options.body)),
		}),
		{ store, now: () => now },
	);
	const isJson = response.headers.get('content-type')?.startsWith('application/json');
	const text = isJson ? await response.text() : '';
	return { status: response.status, body: text ? JSON.parse(text) : null, headers: response.headers };
}

const NAMES = ['Močiutė', 'Senelis', 'Mama', 'Tėtis', 'Ieva', 'Jonas'];

function groupInput(overrides: Partial<CreateGroupInput['setup']> = {}): CreateGroupInput {
	return {
		event: { title: 'Kalėdos su šeima', date: '2026-12-24', time: '18:00', budget: 30, currency: 'EUR', note: '' },
		setup: { participants: NAMES.map((name) => ({ name })), exclusions: [[2, 3]], previous: [], ...overrides },
		organizerIndex: null,
	};
}

async function createGroup(input = groupInput()) {
	const { status, body } = await call('POST', '/api/groups', { body: input });
	expect(status).toBe(201);
	return body as CreateGroupResponse;
}

async function joinAll(groupId: string) {
	const group = (await call('GET', `/api/groups/${groupId}`)).body as GroupResponse;
	const tokens = new Map<string, string>();
	for (const participant of group.participants) {
		const { body } = await call('POST', `/api/groups/${groupId}/claim`, {
			body: { participantId: participant.id },
		});
		tokens.set(participant.name, (body as ClaimResponse).token);
	}
	return { group, tokens };
}

beforeEach(() => {
	store = memoryStore();
	now = new Date('2026-12-01T12:00:00Z');
});

describe('creating a group', () => {
	it('creates a group that is not drawn yet', async () => {
		const { groupId, adminToken } = await createGroup();
		expect(groupId).toMatch(/^[A-Za-z0-9_-]{22}$/);
		expect(adminToken.length).toBeGreaterThanOrEqual(43);

		const { body } = await call('GET', `/api/groups/${groupId}`);
		const group = body as GroupResponse;
		expect(group.drawn).toBe(false);
		expect(group.participants.map((participant) => participant.name)).toEqual(NAMES);
		expect(group.participants.every((participant) => !participant.joined)).toBe(true);
	});

	it('rejects invalid input with a readable message', async () => {
		const tooFew = await call('POST', '/api/groups', {
			body: groupInput({ participants: [{ name: 'A' }, { name: 'B' }] }),
		});
		expect(tooFew.status).toBe(400);
		expect(tooFew.body.error.code).toBe('validation_failed');

		const duplicate = await call('POST', '/api/groups', {
			body: groupInput({ participants: [{ name: 'Ieva' }, { name: 'ieva' }, { name: 'Jonas' }] }),
		});
		expect(duplicate.status).toBe(400);
	});

	it('detects rules that make the draw impossible', async () => {
		const { status, body } = await call('POST', '/api/groups', {
			body: groupInput({
				participants: [{ name: 'A' }, { name: 'B' }, { name: 'C' }],
				exclusions: [[0, 1]],
			}),
		});
		expect(status).toBe(422);
		expect(body.error.code).toBe('draw_impossible');
	});

	it('requires JSON and limits the body size', async () => {
		const response = await handleApi(
			new Request('http://localhost/api/groups', {
				method: 'POST',
				body: 'x',
				headers: { 'content-type': 'text/plain' },
			}),
			{ store },
		);
		expect(response.status).toBe(415);

		const huge = await call('POST', '/api/groups', { body: { padding: 'x'.repeat(40_000) } });
		expect(huge.status).toBe(413);
	});

	it('never lets API responses be cached', async () => {
		const { groupId } = await createGroup();
		const { headers } = await call('GET', `/api/groups/${groupId}`);
		expect(headers.get('cache-control')).toBe('no-store');
	});
});

describe('joining', () => {
	it('lets each name be picked only once', async () => {
		const { groupId } = await createGroup();
		const group = (await call('GET', `/api/groups/${groupId}`)).body as GroupResponse;
		const participantId = group.participants[0].id;

		const first = await call('POST', `/api/groups/${groupId}/claim`, { body: { participantId } });
		expect(first.status).toBe(201);
		const second = await call('POST', `/api/groups/${groupId}/claim`, { body: { participantId } });
		expect(second.status).toBe(409);
		expect(second.body.error.code).toBe('already_claimed');
	});

	it('rejects made-up and stolen tokens', async () => {
		const { groupId } = await createGroup();
		const { tokens } = await joinAll(groupId);
		const token = tokens.get('Ieva')!;
		const [participantId] = token.split('.');

		expect((await call('GET', `/api/groups/${groupId}/me`)).status).toBe(401);
		expect((await call('GET', `/api/groups/${groupId}/me`, { token: `${participantId}.guess` })).status).toBe(401);
		expect((await call('GET', `/api/groups/${groupId}/me`, { token })).status).toBe(200);

		const { adminToken } = await createGroup();
		expect((await call('GET', `/api/groups/${groupId}/me`, { token: adminToken })).status).toBe(401);
	});
});

describe('the draw', () => {
	it('shows each person only their own match', async () => {
		const { groupId, adminToken } = await createGroup();
		const { tokens } = await joinAll(groupId);

		const early = await call('GET', `/api/groups/${groupId}/me/match`, { token: tokens.get('Ieva') });
		expect(early.status).toBe(409);

		expect((await call('POST', `/api/groups/${groupId}/admin/draw`, { token: adminToken })).status).toBe(204);
		expect((await call('POST', `/api/groups/${groupId}/admin/draw`, { token: adminToken })).status).toBe(409);

		const receivers = new Set<string>();
		for (const [name, token] of tokens) {
			const { status, body } = await call('GET', `/api/groups/${groupId}/me/match`, { token });
			expect(status).toBe(200);
			const recipient = (body as MatchResponse).recipient.name;
			expect(recipient).not.toBe(name);
			receivers.add(recipient);
		}
		expect(receivers.size).toBe(NAMES.length);
	});

	it('keeps couples apart and remembers who has revealed', async () => {
		const { groupId, adminToken } = await createGroup();
		const { tokens } = await joinAll(groupId);
		await call('POST', `/api/groups/${groupId}/admin/draw`, { token: adminToken });

		const mama = (await call('GET', `/api/groups/${groupId}/me/match`, { token: tokens.get('Mama') })).body;
		expect(mama.recipient.name).not.toBe('Tėtis');

		const me = (await call('GET', `/api/groups/${groupId}/me`, { token: tokens.get('Mama') })).body as MeResponse;
		expect(me.drawn).toBe(true);
		expect(me.profile.revealedAt).not.toBeNull();
	});

	it('never shows the organizer who drew whom', async () => {
		const { groupId, adminToken } = await createGroup();
		await joinAll(groupId);
		await call('POST', `/api/groups/${groupId}/admin/draw`, { token: adminToken });

		const { status, body } = await call('GET', `/api/groups/${groupId}/admin`, { token: adminToken });
		expect(status).toBe(200);
		expect(JSON.stringify(body)).not.toMatch(/recipient|pairs|assign/i);
		expect((body as AdminGroupResponse).drawn).toBe(true);
	});

	it('lets the organizer change people only before the draw', async () => {
		const { groupId, adminToken } = await createGroup();
		const admin = (await call('GET', `/api/groups/${groupId}/admin`, { token: adminToken }))
			.body as AdminGroupResponse;
		const kept = admin.participants.slice(0, 5).map(({ id, name }) => ({ id, name }));

		const update = await call('PUT', `/api/groups/${groupId}/admin/setup`, {
			token: adminToken,
			body: { participants: [...kept, { name: 'Teta' }], exclusions: [], previous: [[0, 1]] },
		});
		expect(update.status).toBe(204);

		const after = (await call('GET', `/api/groups/${groupId}/admin`, { token: adminToken }))
			.body as AdminGroupResponse;
		expect(after.participants.map((participant) => participant.name)).toContain('Teta');
		expect(after.participants[0].id).toBe(kept[0].id);
		expect(after.previous).toEqual([[kept[0].id, kept[1].id]]);

		await call('POST', `/api/groups/${groupId}/admin/draw`, { token: adminToken });
		const late = await call('PUT', `/api/groups/${groupId}/admin/setup`, {
			token: adminToken,
			body: { participants: kept, exclusions: [], previous: [] },
		});
		expect(late.status).toBe(409);
	});

	it('requires the organizer key for organizer actions', async () => {
		const { groupId } = await createGroup();
		const { tokens } = await joinAll(groupId);
		const asParticipant = await call('POST', `/api/groups/${groupId}/admin/draw`, { token: tokens.get('Ieva') });
		expect(asParticipant.status).toBe(401);
		expect((await call('DELETE', `/api/groups/${groupId}/admin`)).status).toBe(401);
	});
});

describe('wishlists, gift status and messages', () => {
	it('shares a wishlist with the Secret Santa only', async () => {
		const { groupId, adminToken } = await createGroup();
		const { tokens } = await joinAll(groupId);
		await call('POST', `/api/groups/${groupId}/admin/draw`, { token: adminToken });

		for (const [name, token] of tokens) {
			const response = await call('PATCH', `/api/groups/${groupId}/me/profile`, {
				token,
				body: {
					wishlist: {
						items: [
							{
								id: 'item1',
								title: `${name} nori knygos`,
								link: 'https://example.com/book',
								price: 14.99,
							},
						],
						preferences: 'Mėgstu šokoladą',
					},
					giftStatus: 'purchased',
				},
			});
			expect(response.status).toBe(200);
		}

		const match = (await call('GET', `/api/groups/${groupId}/me/match`, { token: tokens.get('Ieva') }))
			.body as MatchResponse;
		expect(match.recipient.wishlist.items[0].title).toBe(`${match.recipient.name} nori knygos`);
		expect(match.recipient.wishlist.items[0].price).toBe(14.99);
		expect(JSON.stringify(match)).not.toContain('giftStatus');

		const group = (await call('GET', `/api/groups/${groupId}`)).body as GroupResponse;
		expect(group.participants.every((participant) => participant.hasWishlist)).toBe(true);
		expect(JSON.stringify(group)).not.toContain('knygos');
	});

	it('rejects links that could run code', async () => {
		const { groupId } = await createGroup();
		const { tokens } = await joinAll(groupId);
		const response = await call('PATCH', `/api/groups/${groupId}/me/profile`, {
			token: tokens.get('Ieva'),
			body: { wishlist: { items: [{ id: 'item1', title: 'X', link: 'javascript:alert(1)' }], preferences: '' } },
		});
		expect(response.status).toBe(400);
	});

	it('passes questions between a Santa and their recipient without revealing the Santa', async () => {
		const { groupId, adminToken } = await createGroup();
		const { tokens } = await joinAll(groupId);
		await call('POST', `/api/groups/${groupId}/admin/draw`, { token: adminToken });

		const ievaToken = tokens.get('Ieva')!;
		const recipient = (
			(await call('GET', `/api/groups/${groupId}/me/match`, { token: ievaToken })).body as MatchResponse
		).recipient.name;
		const recipientToken = tokens.get(recipient)!;

		const sent = await call('POST', `/api/groups/${groupId}/me/messages`, {
			token: ievaToken,
			body: { thread: 'withRecipient', text: 'Kokio dydžio pirštines nešioji?' },
		});
		expect(sent.status).toBe(201);
		now = new Date(now.getTime() + 60_000);
		await call('POST', `/api/groups/${groupId}/me/messages`, {
			token: recipientToken,
			body: { thread: 'withSanta', text: 'M dydžio, ačiū!' },
		});

		const ievaMe = (await call('GET', `/api/groups/${groupId}/me`, { token: ievaToken })).body as MeResponse;
		expect(ievaMe.unread).toEqual({ withRecipient: 1, withSanta: 0 });
		expect(
			(
				await call('POST', `/api/groups/${groupId}/me/read`, {
					token: ievaToken,
					body: { thread: 'withRecipient' },
				})
			).status,
		).toBe(204);
		const ievaAfterRead = (await call('GET', `/api/groups/${groupId}/me`, { token: ievaToken })).body as MeResponse;
		expect(ievaAfterRead.unread.withRecipient).toBe(0);

		const ievaView = (await call('GET', `/api/groups/${groupId}/me/messages`, { token: ievaToken }))
			.body as MessagesResponse;
		expect(ievaView.withRecipient.map((message) => [message.mine, message.text])).toEqual([
			[true, 'Kokio dydžio pirštines nešioji?'],
			[false, 'M dydžio, ačiū!'],
		]);

		const recipientView = (await call('GET', `/api/groups/${groupId}/me/messages`, { token: recipientToken }))
			.body as MessagesResponse;
		expect(recipientView.withSanta.map((message) => message.mine)).toEqual([false, true]);
		const ievaId = ievaToken.split('.')[0];
		expect(JSON.stringify(recipientView)).not.toContain('Ieva');
		expect(JSON.stringify(recipientView)).not.toContain(ievaId);
	});

	it('only lets a person write to their own Santa and recipient', async () => {
		const { groupId, adminToken } = await createGroup();
		const { tokens } = await joinAll(groupId);
		await call('POST', `/api/groups/${groupId}/admin/draw`, { token: adminToken });

		// The server decides the thread from the draw: a sender cannot name another person.
		const forged = await call('POST', `/api/groups/${groupId}/me/messages`, {
			token: tokens.get('Jonas'),
			body: { thread: 'withRecipient', text: 'Labas', participantId: 'someone-else' },
		});
		expect(forged.status).toBe(201);
		const match = (await call('GET', `/api/groups/${groupId}/me/match`, { token: tokens.get('Jonas') }))
			.body as MatchResponse;
		for (const [name, token] of tokens) {
			const view = (await call('GET', `/api/groups/${groupId}/me/messages`, { token })).body as MessagesResponse;
			expect(view.withSanta.length).toBe(name === match.recipient.name ? 1 : 0);
		}
	});
});

describe('images', () => {
	const WEBP = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 1, 2, 3, 4]);

	it('stores uploads, serves them safely and removes unused ones', async () => {
		const { groupId } = await createGroup();
		const { tokens } = await joinAll(groupId);
		const token = tokens.get('Ieva')!;

		const upload = await call('POST', `/api/groups/${groupId}/me/images`, { token, raw: WEBP });
		expect(upload.status).toBe(201);
		const imageId = upload.body.imageId as string;

		const served = await call('GET', `/api/groups/${groupId}/images/${imageId}`);
		expect(served.status).toBe(200);
		expect(served.headers.get('content-type')).toBe('image/webp');
		expect(served.headers.get('x-content-type-options')).toBe('nosniff');

		await call('PATCH', `/api/groups/${groupId}/me/profile`, { token, body: { photo: imageId } });
		const group = (await call('GET', `/api/groups/${groupId}`)).body as GroupResponse;
		expect(group.participants.find((participant) => participant.name === 'Ieva')!.photo).toBe(imageId);

		await call('PATCH', `/api/groups/${groupId}/me/profile`, { token, body: { photo: null } });
		expect((await call('GET', `/api/groups/${groupId}/images/${imageId}`)).status).toBe(404);
	});

	it('rejects files that are not images and images that belong to someone else', async () => {
		const { groupId } = await createGroup();
		const { tokens } = await joinAll(groupId);
		const html = new TextEncoder().encode('<script>alert(1)</script>');
		const bad = await call('POST', `/api/groups/${groupId}/me/images`, { token: tokens.get('Ieva'), raw: html });
		expect(bad.status).toBe(415);

		const upload = await call('POST', `/api/groups/${groupId}/me/images`, { token: tokens.get('Ieva'), raw: WEBP });
		const stolen = await call('PATCH', `/api/groups/${groupId}/me/profile`, {
			token: tokens.get('Jonas'),
			body: { photo: upload.body.imageId },
		});
		expect(stolen.status).toBe(400);
	});
});

describe('organizer tools', () => {
	it('lets the organizer add and remove a photo for someone who has not joined', async () => {
		const WEBP = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 1, 2, 3, 4]);
		const { groupId, adminToken } = await createGroup();
		const group = (await call('GET', `/api/groups/${groupId}`)).body as GroupResponse;
		const grandma = group.participants[0];

		const anonymous = await call('POST', `/api/groups/${groupId}/admin/photo/${grandma.id}`, { raw: WEBP });
		expect(anonymous.status).toBe(401);

		const upload = await call('POST', `/api/groups/${groupId}/admin/photo/${grandma.id}`, {
			token: adminToken,
			raw: WEBP,
		});
		expect(upload.status).toBe(201);
		const after = (await call('GET', `/api/groups/${groupId}`)).body as GroupResponse;
		expect(after.participants[0].photo).toBe(upload.body.imageId);
		expect(after.participants[0].joined).toBe(false);
		expect((await call('GET', `/api/groups/${groupId}/images/${upload.body.imageId}`)).status).toBe(200);

		expect(
			(await call('DELETE', `/api/groups/${groupId}/admin/photo/${grandma.id}`, { token: adminToken })).status,
		).toBe(204);
		expect(((await call('GET', `/api/groups/${groupId}`)).body as GroupResponse).participants[0].photo).toBeNull();
		expect((await call('GET', `/api/groups/${groupId}/images/${upload.body.imageId}`)).status).toBe(404);
	});

	it('lets the organizer take part from the start', async () => {
		const { body } = await call('POST', '/api/groups', { body: { ...groupInput(), organizerIndex: 0 } });
		const { groupId, participantToken } = body as CreateGroupResponse;
		const me = (await call('GET', `/api/groups/${groupId}/me`, { token: participantToken! })).body as MeResponse;
		expect(me.name).toBe('Močiutė');
		expect(me.organizer).toBe(true);
	});

	it('resets a draw only when explicitly confirmed', async () => {
		const { groupId, adminToken } = await createGroup();
		const { tokens } = await joinAll(groupId);
		await call('POST', `/api/groups/${groupId}/admin/draw`, { token: adminToken });
		await call('POST', `/api/groups/${groupId}/me/messages`, {
			token: tokens.get('Ieva'),
			body: { thread: 'withRecipient', text: 'Labas' },
		});

		const unconfirmed = await call('DELETE', `/api/groups/${groupId}/admin/draw`, { token: adminToken, body: {} });
		expect(unconfirmed.status).toBe(400);

		const reset = await call('DELETE', `/api/groups/${groupId}/admin/draw`, {
			token: adminToken,
			body: { confirm: true },
		});
		expect(reset.status).toBe(204);
		expect((await call('GET', `/api/groups/${groupId}`)).body.drawn).toBe(false);
		expect(await store.listKeys(`groups/${groupId}/messages/`)).toEqual([]);
		expect((await call('POST', `/api/groups/${groupId}/admin/draw`, { token: adminToken })).status).toBe(204);
	});

	it('resets a lost link so the person can pick their name again', async () => {
		const { groupId, adminToken } = await createGroup();
		const { group, tokens } = await joinAll(groupId);
		const ieva = group.participants.find((participant) => participant.name === 'Ieva')!;

		const reset = await call('POST', `/api/groups/${groupId}/admin/reset-link`, {
			token: adminToken,
			body: { participantId: ieva.id },
		});
		expect(reset.status).toBe(204);
		expect((await call('GET', `/api/groups/${groupId}/me`, { token: tokens.get('Ieva') })).status).toBe(401);
		const again = await call('POST', `/api/groups/${groupId}/claim`, { body: { participantId: ieva.id } });
		expect(again.status).toBe(201);
	});

	it('keeps a backup of the key in a cookie only the group’s API can read', async () => {
		const { groupId } = await createGroup();
		const group = (await call('GET', `/api/groups/${groupId}`)).body as GroupResponse;
		const claim = await call('POST', `/api/groups/${groupId}/claim`, {
			body: { participantId: group.participants[0].id },
		});
		const token = (claim.body as ClaimResponse).token;
		const [cookie] = claim.headers.getSetCookie();
		expect(cookie).toContain(`ss_p=${token};`);
		expect(cookie).toContain(`Path=/api/groups/${groupId};`);
		expect(cookie).toMatch(/HttpOnly; Secure; SameSite=Strict/);
		// Lives until the group is deleted, some weeks after the event (from 1 Dec noon to 24 Dec + retention).
		expect(cookie).toContain(`Max-Age=${(23 + RETENTION_DAYS_AFTER_EVENT) * 24 * 60 * 60 - 12 * 60 * 60};`);

		// People who joined before the backup existed get it the next time they open the app.
		const me = await call('GET', `/api/groups/${groupId}/me`, { token });
		expect(me.headers.getSetCookie()[0]).toContain(`ss_p=${token};`);
	});

	it('gives back the keys of a browser that lost its storage, once they are checked', async () => {
		const { groupId, adminToken } = await createGroup();
		const { group, tokens } = await joinAll(groupId);

		const restored = await call('GET', `/api/groups/${groupId}/keys`, {
			cookie: `ss_p=${tokens.get('Ieva')}; ss_o=${adminToken}`,
		});
		expect(restored.body as RestoreKeysResponse).toEqual({ participantToken: tokens.get('Ieva'), adminToken });
		expect(restored.headers.getSetCookie()).toEqual([]);

		const nothing = await call('GET', `/api/groups/${groupId}/keys`);
		expect(nothing.body as RestoreKeysResponse).toEqual({ participantToken: null, adminToken: null });

		// After the organizer resets the link, the old key stops working and its cookie is removed.
		const ieva = group.participants.find((participant) => participant.name === 'Ieva')!;
		await call('POST', `/api/groups/${groupId}/admin/reset-link`, {
			token: adminToken,
			body: { participantId: ieva.id },
		});
		const stale = await call('GET', `/api/groups/${groupId}/keys`, {
			cookie: `ss_p=${tokens.get('Ieva')}; ss_o=forged-organizer-key-1234567890`,
		});
		expect(stale.body as RestoreKeysResponse).toEqual({ participantToken: null, adminToken: null });
		expect(stale.headers.getSetCookie()).toEqual([
			`ss_p=; Max-Age=0; Path=/api/groups/${groupId}; HttpOnly; Secure; SameSite=Strict`,
			`ss_o=; Max-Age=0; Path=/api/groups/${groupId}; HttpOnly; Secure; SameSite=Strict`,
		]);
	});

	it('deletes everything when the group is deleted or expires', async () => {
		const { groupId, adminToken } = await createGroup();
		await joinAll(groupId);
		expect((await call('DELETE', `/api/groups/${groupId}/admin`, { token: adminToken })).status).toBe(204);
		expect(await store.listKeys(`groups/${groupId}/`)).toEqual([]);

		const second = await createGroup();
		now = new Date('2027-03-01T00:00:00Z');
		expect((await call('GET', `/api/groups/${second.groupId}`)).status).toBe(404);
		expect(await store.listKeys(`groups/${second.groupId}/`)).toEqual([]);
	});

	it('purges expired groups on the daily clean-up without touching current ones', async () => {
		const old = await createGroup();
		await joinAll(old.groupId);
		const current = await createGroup({
			...groupInput(),
			event: { ...groupInput().event, date: '2027-12-24' },
		});
		expect(await purgeExpiredGroups(store, new Date('2027-03-01T00:00:00Z'))).toBe(1);
		expect(await store.listKeys(`groups/${old.groupId}/`)).toEqual([]);
		expect((await store.listKeys(`groups/${current.groupId}/`)).length).toBeGreaterThan(0);
	});
});
