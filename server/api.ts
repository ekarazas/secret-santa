import { z } from 'zod';
import { drawAssignments, type DrawRules, type RandomInt } from '../shared/draw';
import { LIMITS, RETENTION_DAYS_AFTER_EVENT, type Thread } from '../shared/limits';
import {
	claimSchema,
	createGroupSchema,
	eventSchema,
	markReadSchema,
	participantRefSchema,
	profileUpdateSchema,
	resetDrawSchema,
	sendMessageSchema,
	setupSchema,
	type EventDetails,
	type Setup,
	type Wishlist,
} from '../shared/schemas';
import type {
	AdminGroupResponse,
	AdminParticipant,
	ChatMessage,
	ClaimResponse,
	CreateGroupResponse,
	GroupResponse,
	ImageResponse,
	MatchResponse,
	MeResponse,
	MessagesResponse,
	MyProfile,
	RestoreKeysResponse,
} from '../shared/types';
import {
	bearerToken,
	errorResponse,
	HttpError,
	image,
	json,
	keyCookie,
	noContent,
	readBody,
	readImage,
	readKeyCookie,
} from './http';
import type { KeyValueStore } from './kv';
import { hashSecret, isValidId, newId, newSecret, secretMatches, secureRandomInt } from './security';

/*
 * Storage layout. A group is spread over several keys, so people writing at the same time never
 * overwrite each other, and every key has exactly one kind of writer:
 *
 *   groups/{g}/group                 StoredGroup        the organizer
 *   groups/{g}/assignments           StoredAssignments  the draw; created once, atomically
 *   groups/{g}/claims/{p}            StoredClaim        created once, atomically, when a person picks their name
 *   groups/{g}/profiles/{p}          StoredProfile      that person
 *   groups/{g}/images/{p}/{id}       image bytes        that person
 *   groups/{g}/messages/{giver}/{m}  StoredMessage      a giver and their recipient
 *
 * Message keys are `{time}-{role}-{random}`, so a thread sorts by time and unread counts need no reads.
 */
interface StoredGroup {
	version: 1;
	id: string;
	createdAt: string;
	expiresAt: string;
	event: EventDetails;
	adminTokenHash: string;
	organizerId: string | null;
	participants: { id: string; name: string }[];
	exclusions: [string, string][];
	previous: [string, string][];
}

interface StoredAssignments {
	drawnAt: string;
	/** giver id → receiver id. Never sent to the organizer, and only their own entry to each giver. */
	pairs: Record<string, string>;
}

interface StoredClaim {
	tokenHash: string;
	claimedAt: string;
}

interface StoredProfile extends MyProfile {
	updatedAt: string;
}

type Role = 'santa' | 'recipient';

interface StoredMessage {
	from: Role;
	text: string;
	at: string;
}

const keys = {
	all: (g: string) => `groups/${g}/`,
	group: (g: string) => `groups/${g}/group`,
	assignments: (g: string) => `groups/${g}/assignments`,
	claims: (g: string) => `groups/${g}/claims/`,
	claim: (g: string, p: string) => `groups/${g}/claims/${p}`,
	profile: (g: string, p: string) => `groups/${g}/profiles/${p}`,
	images: (g: string, p: string) => `groups/${g}/images/${p}/`,
	image: (g: string, imageId: string) => `groups/${g}/images/${imageId}`,
	messages: (g: string) => `groups/${g}/messages/`,
	thread: (g: string, giver: string) => `groups/${g}/messages/${giver}/`,
};

const ROLE_CODES: Record<Role, string> = { santa: 's', recipient: 'r' };

const emptyProfile = (): MyProfile => ({
	photo: null,
	wishlist: { items: [], preferences: '' },
	giftStatus: 'ideas',
	revealedAt: null,
	readAt: { withRecipient: null, withSanta: null },
});

export interface ApiOptions {
	store: KeyValueStore;
	randomInt?: RandomInt;
	now?: () => Date;
}

/** Handles every `/api/*` request. Framework-free, so it runs on Netlify, in Vite dev and in tests. */
export async function handleApi(request: Request, options: ApiOptions): Promise<Response> {
	try {
		return await new Api(options).route(request);
	} catch (error) {
		if (error instanceof HttpError) return errorResponse(error);
		// Log the failure, never the request: it may hold keys or personal data.
		console.error('Unhandled API error', error instanceof Error ? error.message : error);
		return errorResponse(new HttpError(500, 'internal_error', 'Something went wrong. Please try again.'));
	}
}

class Api {
	private readonly store: KeyValueStore;
	private readonly randomInt: RandomInt;
	private readonly now: () => Date;

	constructor(options: ApiOptions) {
		this.store = options.store;
		this.randomInt = options.randomInt ?? secureRandomInt;
		this.now = options.now ?? (() => new Date());
	}

	async route(request: Request): Promise<Response> {
		const segments = new URL(request.url).pathname.split('/').filter(Boolean);
		if (segments[0] !== 'api' || segments[1] !== 'groups') throw notFound();

		const [, , groupId, ...rest] = segments;
		const method = request.method.toUpperCase();

		if (groupId === undefined) {
			if (method === 'POST') return this.createGroup(request);
			throw methodNotAllowed();
		}
		if (!isValidId(groupId)) throw notFound();

		if (rest[0] === 'images' && rest.length === 3 && method === 'GET') {
			return this.getImage(groupId, rest[1], rest[2]);
		}
		if (rest[0] === 'admin' && rest[1] === 'photo' && rest.length === 3) {
			if (method === 'POST') return this.setPhotoFor(request, groupId, rest[2]);
			if (method === 'DELETE') return this.removePhotoFor(request, groupId, rest[2]);
			throw methodNotAllowed();
		}

		switch (`${method} ${rest.join('/')}`) {
			case 'GET ':
				return this.getGroup(groupId);
			case 'POST claim':
				return this.claim(request, groupId);
			case 'GET keys':
				return this.restoreKeys(request, groupId);
			case 'GET me':
				return this.getMe(request, groupId);
			case 'PATCH me/profile':
				return this.updateProfile(request, groupId);
			case 'POST me/images':
				return this.uploadImage(request, groupId);
			case 'GET me/match':
				return this.getMatch(request, groupId);
			case 'GET me/messages':
				return this.getMessages(request, groupId);
			case 'POST me/messages':
				return this.sendMessage(request, groupId);
			case 'POST me/read':
				return this.markRead(request, groupId);
			case 'GET admin':
				return this.getAdminView(request, groupId);
			case 'DELETE admin':
				return this.deleteGroup(request, groupId);
			case 'PUT admin/event':
				return this.updateEvent(request, groupId);
			case 'PUT admin/setup':
				return this.updateSetup(request, groupId);
			case 'POST admin/draw':
				return this.draw(request, groupId);
			case 'DELETE admin/draw':
				return this.resetDraw(request, groupId);
			case 'POST admin/reset-link':
				return this.resetLink(request, groupId);
			default:
				throw notFound();
		}
	}

	// ---------- Public: anyone with the group link ----------

	private async createGroup(request: Request): Promise<Response> {
		const { event, setup, organizerIndex } = await readBody(request, createGroupSchema);
		assertDrawPossible(setup);

		const participants = setup.participants.map(({ name }) => ({ id: newId(9), name }));
		const organizerId = organizerIndex === null ? null : participants[organizerIndex].id;
		const groupId = newId();
		const adminToken = newSecret();
		const group: StoredGroup = {
			version: 1,
			id: groupId,
			createdAt: this.now().toISOString(),
			expiresAt: expiryDate(event.date, this.now()).toISOString(),
			event,
			adminTokenHash: hashSecret(adminToken),
			organizerId,
			participants,
			...rulesToIds(setup, participants),
		};
		await this.store.setJSON(keys.group(groupId), group, { onlyIfNew: true });

		const participantToken = organizerId ? await this.createClaim(groupId, organizerId) : null;
		return json({ groupId, adminToken, participantToken } satisfies CreateGroupResponse, 201, [
			this.keyCookie('organizer', group, adminToken),
			...(participantToken ? [this.keyCookie('participant', group, participantToken)] : []),
		]);
	}

	private async getGroup(groupId: string): Promise<Response> {
		const group = await this.loadGroup(groupId);
		const [participants, assignments] = await Promise.all([
			this.participantsView(group),
			this.loadAssignments(groupId),
		]);
		return json({
			event: group.event,
			drawn: assignments !== null,
			participants: participants.map(({ joinedAt: _, ...participant }) => participant),
		} satisfies GroupResponse);
	}

	private async claim(request: Request, groupId: string): Promise<Response> {
		const { participantId } = await readBody(request, claimSchema);
		const group = await this.loadGroup(groupId);
		findParticipant(group, participantId);
		const token = await this.createClaim(groupId, participantId);
		if (!token) {
			throw new HttpError(409, 'already_claimed', 'Someone has already picked this name.');
		}
		return json({ token } satisfies ClaimResponse, 201, [this.keyCookie('participant', group, token)]);
	}

	/**
	 * Gives back the keys this browser's backup cookies hold, once they are checked. Lets someone
	 * whose browser cleared its storage open the invite link again and carry on, without the
	 * organizer resetting their link. Cookies that no longer work are removed.
	 */
	private async restoreKeys(request: Request, groupId: string): Promise<Response> {
		const group = await this.loadGroup(groupId);
		const savedParticipant = readKeyCookie(request, 'participant');
		const savedAdmin = readKeyCookie(request, 'organizer');
		const participantToken =
			savedParticipant && (await this.participantFor(group, savedParticipant)) ? savedParticipant : null;
		const adminToken = savedAdmin && secretMatches(savedAdmin, group.adminTokenHash) ? savedAdmin : null;

		const cookies = [
			...(savedParticipant && !participantToken ? [this.keyCookie('participant', group, null)] : []),
			...(savedAdmin && !adminToken ? [this.keyCookie('organizer', group, null)] : []),
		];
		return json({ participantToken, adminToken } satisfies RestoreKeysResponse, 200, cookies);
	}

	private async getImage(groupId: string, owner: string, imageName: string): Promise<Response> {
		if (!isValidId(owner) || !isValidId(imageName)) throw notFound();
		await this.loadGroup(groupId);
		const stored = await this.store.getBytes(keys.image(groupId, `${owner}/${imageName}`));
		if (!stored || !stored.contentType.startsWith('image/')) throw notFound();
		return image(stored.data, stored.contentType);
	}

	// ---------- Participant: requires the person's own key ----------

	private async getMe(request: Request, groupId: string): Promise<Response> {
		const group = await this.loadGroup(groupId);
		const me = await this.authenticateParticipant(request, group);
		const [profile, assignments] = await Promise.all([
			this.loadProfile(groupId, me.id),
			this.loadAssignments(groupId),
		]);

		const unread: Record<Thread, number> = { withRecipient: 0, withSanta: 0 };
		if (assignments) {
			const santaId = santaOf(assignments, me.id);
			[unread.withRecipient, unread.withSanta] = await Promise.all([
				this.countUnread(groupId, me.id, 'santa', profile.readAt.withRecipient),
				this.countUnread(groupId, santaId, 'recipient', profile.readAt.withSanta),
			]);
		}

		// Also keeps the backup cookie, so people who joined before it existed get one too.
		return json(
			{
				id: me.id,
				name: me.name,
				organizer: group.organizerId === me.id,
				drawn: assignments !== null,
				profile,
				unread,
			} satisfies MeResponse,
			200,
			[this.keyCookie('participant', group, bearerToken(request))],
		);
	}

	private async updateProfile(request: Request, groupId: string): Promise<Response> {
		const group = await this.loadGroup(groupId);
		const me = await this.authenticateParticipant(request, group);
		const update = await readBody(request, profileUpdateSchema);

		const ownImage = (imageId: string | null) => imageId === null || imageId.startsWith(`${me.id}/`);
		if (
			(update.photo !== undefined && !ownImage(update.photo)) ||
			update.wishlist?.items.some((item) => !ownImage(item.imageId))
		) {
			throw new HttpError(400, 'validation_failed', 'Images must be your own uploads.');
		}

		const current = await this.loadProfile(groupId, me.id);
		const next: MyProfile = {
			...current,
			...(update.photo !== undefined && { photo: update.photo }),
			...(update.wishlist && { wishlist: update.wishlist }),
			...(update.giftStatus && { giftStatus: update.giftStatus }),
		};
		await this.saveProfile(groupId, me.id, next);
		await this.deleteUnusedImages(groupId, me.id, next);
		return json(next);
	}

	private async uploadImage(request: Request, groupId: string): Promise<Response> {
		const group = await this.loadGroup(groupId);
		const me = await this.authenticateParticipant(request, group);
		const imageId = await this.storeImage(request, groupId, me.id);
		return json({ imageId } satisfies ImageResponse, 201);
	}

	/** Reads an uploaded image and stores it under the person it belongs to. */
	private async storeImage(request: Request, groupId: string, participantId: string): Promise<string> {
		const { data, contentType } = await readImage(request);
		const existing = await this.store.listKeys(keys.images(groupId, participantId));
		if (existing.length >= LIMITS.imagesPerPerson) {
			// Uploads that never made it into the profile are cleaned up first.
			await this.deleteUnusedImages(groupId, participantId, await this.loadProfile(groupId, participantId));
			if ((await this.store.listKeys(keys.images(groupId, participantId))).length >= LIMITS.imagesPerPerson) {
				throw new HttpError(429, 'too_many_images', 'You have uploaded too many images.');
			}
		}
		const imageId = `${participantId}/${newId(12)}`;
		await this.store.setBytes(keys.image(groupId, imageId), data, contentType);
		return imageId;
	}

	private async getMatch(request: Request, groupId: string): Promise<Response> {
		const group = await this.loadGroup(groupId);
		const me = await this.authenticateParticipant(request, group);
		const assignments = await this.requireAssignments(groupId);

		const recipient = findParticipant(group, assignments.pairs[me.id]);
		const [myProfile, recipientProfile] = await Promise.all([
			this.loadProfile(groupId, me.id),
			this.loadProfile(groupId, recipient.id),
		]);
		if (!myProfile.revealedAt) {
			await this.saveProfile(groupId, me.id, { ...myProfile, revealedAt: this.now().toISOString() });
		}

		return json({
			recipient: {
				id: recipient.id,
				name: recipient.name,
				photo: recipientProfile.photo,
				wishlist: recipientProfile.wishlist,
			},
		} satisfies MatchResponse);
	}

	private async getMessages(request: Request, groupId: string): Promise<Response> {
		const group = await this.loadGroup(groupId);
		const me = await this.authenticateParticipant(request, group);
		const assignments = await this.requireAssignments(groupId);
		const santaId = santaOf(assignments, me.id);

		// The recipient's view never contains anything that identifies their Santa: no ids, no names.
		const [withRecipient, withSanta] = await Promise.all([
			this.loadThread(groupId, me.id, 'santa'),
			this.loadThread(groupId, santaId, 'recipient'),
		]);
		return json({ withRecipient, withSanta } satisfies MessagesResponse);
	}

	private async sendMessage(request: Request, groupId: string): Promise<Response> {
		const group = await this.loadGroup(groupId);
		const me = await this.authenticateParticipant(request, group);
		const { thread, text } = await readBody(request, sendMessageSchema);
		const assignments = await this.requireAssignments(groupId);

		// A thread belongs to a giver: the giver writes as "santa", their recipient as "recipient".
		// Who may write where follows from the draw, never from anything the client sends.
		const [threadOwner, role]: [string, Role] =
			thread === 'withRecipient' ? [me.id, 'santa'] : [santaOf(assignments, me.id), 'recipient'];
		const prefix = keys.thread(groupId, threadOwner);
		if ((await this.store.listKeys(prefix)).length >= LIMITS.messagesPerThread) {
			throw new HttpError(429, 'too_many_messages', 'This conversation has too many messages.');
		}

		const at = this.now();
		const messageId = `${encodeTime(at)}-${ROLE_CODES[role]}-${newId(6)}`;
		const message: StoredMessage = { from: role, text, at: at.toISOString() };
		await this.store.setJSON(`${prefix}${messageId}`, message, { onlyIfNew: true });

		// Writing in a thread means the writer has read it.
		const profile = await this.loadProfile(groupId, me.id);
		await this.saveProfile(groupId, me.id, { ...profile, readAt: { ...profile.readAt, [thread]: message.at } });

		return json({ id: messageId, mine: true, text, at: message.at } satisfies ChatMessage, 201);
	}

	private async markRead(request: Request, groupId: string): Promise<Response> {
		const group = await this.loadGroup(groupId);
		const me = await this.authenticateParticipant(request, group);
		const { thread } = await readBody(request, markReadSchema);
		const profile = await this.loadProfile(groupId, me.id);
		await this.saveProfile(groupId, me.id, {
			...profile,
			readAt: { ...profile.readAt, [thread]: this.now().toISOString() },
		});
		return noContent();
	}

	// ---------- Organizer: requires the organizer key ----------

	private async getAdminView(request: Request, groupId: string): Promise<Response> {
		const group = await this.loadGroup(groupId);
		this.authenticateAdmin(request, group);
		const [participants, assignments] = await Promise.all([
			this.participantsView(group),
			this.loadAssignments(groupId),
		]);
		return json(
			{
				event: group.event,
				drawn: assignments !== null,
				drawnAt: assignments?.drawnAt ?? null,
				expiresAt: group.expiresAt,
				participants,
				exclusions: group.exclusions,
				previous: group.previous,
			} satisfies AdminGroupResponse,
			200,
			[this.keyCookie('organizer', group, bearerToken(request))],
		);
	}

	private async updateEvent(request: Request, groupId: string): Promise<Response> {
		const group = await this.loadGroup(groupId);
		this.authenticateAdmin(request, group);
		const { event } = await readBody(request, z.object({ event: eventSchema }));
		await this.store.setJSON(keys.group(groupId), {
			...group,
			event,
			expiresAt: expiryDate(event.date, this.now()).toISOString(),
		} satisfies StoredGroup);
		return json({ event });
	}

	/** Changes the people and the rules. Only possible before the draw. */
	private async updateSetup(request: Request, groupId: string): Promise<Response> {
		const group = await this.loadGroup(groupId);
		this.authenticateAdmin(request, group);
		const setup = await readBody(request, setupSchema);
		if (await this.loadAssignments(groupId)) {
			throw new HttpError(409, 'already_drawn', 'Names have already been drawn.');
		}
		assertDrawPossible(setup);

		const existing = new Set(group.participants.map((participant) => participant.id));
		const participants = setup.participants.map(({ id, name }) => ({
			id: id && existing.has(id) ? id : newId(9),
			name,
		}));
		const kept = new Set(participants.map((participant) => participant.id));
		const removed = group.participants.filter((participant) => !kept.has(participant.id));

		await this.store.setJSON(keys.group(groupId), {
			...group,
			organizerId: group.organizerId && kept.has(group.organizerId) ? group.organizerId : null,
			participants,
			...rulesToIds(setup, participants),
		} satisfies StoredGroup);
		await Promise.all(removed.map((participant) => this.deleteParticipantData(groupId, participant.id)));
		return noContent();
	}

	private async draw(request: Request, groupId: string): Promise<Response> {
		const group = await this.loadGroup(groupId);
		this.authenticateAdmin(request, group);

		const position = new Map(group.participants.map((participant, index) => [participant.id, index]));
		const toIndexes = (pairs: [string, string][]) =>
			pairs.map(([a, b]) => [position.get(a) ?? -1, position.get(b) ?? -1] as [number, number]);
		const receivers = drawAssignments(
			group.participants.length,
			{ exclusions: toIndexes(group.exclusions), previous: toIndexes(group.previous) },
			this.randomInt,
		);
		if (!receivers) throw drawImpossible();

		const assignments: StoredAssignments = {
			drawnAt: this.now().toISOString(),
			pairs: Object.fromEntries(
				group.participants.map((participant, giver) => [
					participant.id,
					group.participants[receivers[giver]].id,
				]),
			),
		};
		// Atomic create: a double click cannot draw twice.
		const created = await this.store.setJSON(keys.assignments(groupId), assignments, { onlyIfNew: true });
		if (!created) throw new HttpError(409, 'already_drawn', 'Names have already been drawn.');
		return noContent();
	}

	/** Undoes the draw: matches, conversations and gift progress all go, wishlists and photos stay. */
	private async resetDraw(request: Request, groupId: string): Promise<Response> {
		const group = await this.loadGroup(groupId);
		this.authenticateAdmin(request, group);
		await readBody(request, resetDrawSchema);

		await this.store.delete(keys.assignments(groupId));
		const messageKeys = await this.store.listKeys(keys.messages(groupId));
		await Promise.all(messageKeys.map((key) => this.store.delete(key)));
		await Promise.all(
			group.participants.map(async (participant) => {
				const profile = await this.loadProfile(groupId, participant.id);
				const fresh = emptyProfile();
				await this.saveProfile(groupId, participant.id, {
					...profile,
					giftStatus: fresh.giftStatus,
					revealedAt: fresh.revealedAt,
					readAt: fresh.readAt,
				});
			}),
		);
		return noContent();
	}

	/** The organizer adds a photo for someone, e.g. grandparents who won't upload their own. */
	private async setPhotoFor(request: Request, groupId: string, participantId: string): Promise<Response> {
		const group = await this.loadGroup(groupId);
		this.authenticateAdmin(request, group);
		findParticipant(group, participantId);
		const imageId = await this.storeImage(request, groupId, participantId);
		const profile = await this.loadProfile(groupId, participantId);
		const next = { ...profile, photo: imageId };
		await this.saveProfile(groupId, participantId, next);
		await this.deleteUnusedImages(groupId, participantId, next);
		return json({ imageId } satisfies ImageResponse, 201);
	}

	private async removePhotoFor(request: Request, groupId: string, participantId: string): Promise<Response> {
		const group = await this.loadGroup(groupId);
		this.authenticateAdmin(request, group);
		findParticipant(group, participantId);
		const profile = await this.loadProfile(groupId, participantId);
		const next = { ...profile, photo: null };
		await this.saveProfile(groupId, participantId, next);
		await this.deleteUnusedImages(groupId, participantId, next);
		return noContent();
	}

	/** Lets a person who lost their link pick their name again. */
	private async resetLink(request: Request, groupId: string): Promise<Response> {
		const group = await this.loadGroup(groupId);
		this.authenticateAdmin(request, group);
		const { participantId } = await readBody(request, participantRefSchema);
		findParticipant(group, participantId);
		await this.store.delete(keys.claim(groupId, participantId));
		return noContent();
	}

	private async deleteGroup(request: Request, groupId: string): Promise<Response> {
		const group = await this.loadGroup(groupId);
		this.authenticateAdmin(request, group);
		await this.deleteAll(groupId);
		return noContent();
	}

	// ---------- Helpers ----------

	private async loadGroup(groupId: string): Promise<StoredGroup> {
		const group = await this.store.getJSON<StoredGroup>(keys.group(groupId));
		if (!group) throw notFound();
		if (new Date(group.expiresAt) <= this.now()) {
			await this.deleteAll(groupId);
			throw notFound();
		}
		return group;
	}

	/** Creates the claim and returns the person's key, or null when the name is already taken. */
	private async createClaim(groupId: string, participantId: string): Promise<string | null> {
		const secret = newSecret();
		const claim: StoredClaim = { tokenHash: hashSecret(secret), claimedAt: this.now().toISOString() };
		// Atomic create: if two people tap the same name at once, only one of them gets it.
		const created = await this.store.setJSON(keys.claim(groupId, participantId), claim, { onlyIfNew: true });
		return created ? `${participantId}.${secret}` : null;
	}

	private loadAssignments(groupId: string) {
		return this.store.getJSON<StoredAssignments>(keys.assignments(groupId));
	}

	private async requireAssignments(groupId: string): Promise<StoredAssignments> {
		const assignments = await this.loadAssignments(groupId);
		if (!assignments) throw new HttpError(409, 'not_drawn', 'Names have not been drawn yet.');
		return assignments;
	}

	private async loadProfile(groupId: string, participantId: string): Promise<MyProfile> {
		const stored = await this.store.getJSON<StoredProfile>(keys.profile(groupId, participantId));
		if (!stored) return emptyProfile();
		const { updatedAt: _, ...profile } = stored;
		return { ...emptyProfile(), ...profile };
	}

	private async saveProfile(groupId: string, participantId: string, profile: MyProfile): Promise<void> {
		const stored: StoredProfile = { ...profile, updatedAt: this.now().toISOString() };
		await this.store.setJSON(keys.profile(groupId, participantId), stored);
	}

	private async deleteUnusedImages(groupId: string, participantId: string, profile: MyProfile): Promise<void> {
		const used = new Set(
			[profile.photo, ...profile.wishlist.items.map((item) => item.imageId)]
				.filter((imageId): imageId is string => imageId !== null)
				.map((imageId) => keys.image(groupId, imageId)),
		);
		const stored = await this.store.listKeys(keys.images(groupId, participantId));
		await Promise.all(stored.filter((key) => !used.has(key)).map((key) => this.store.delete(key)));
	}

	private async loadThread(groupId: string, giverId: string, myRole: Role): Promise<ChatMessage[]> {
		const prefix = keys.thread(groupId, giverId);
		const messageKeys = (await this.store.listKeys(prefix)).sort();
		const messages = await Promise.all(messageKeys.map((key) => this.store.getJSON<StoredMessage>(key)));
		return messages.flatMap((message, index) =>
			message
				? [
						{
							id: messageKeys[index].slice(prefix.length),
							mine: message.from === myRole,
							text: message.text,
							at: message.at,
						},
					]
				: [],
		);
	}

	private async countUnread(groupId: string, giverId: string, myRole: Role, readAt: string | null): Promise<number> {
		const prefix = keys.thread(groupId, giverId);
		const since = readAt ? new Date(readAt).getTime() : 0;
		const theirCode = myRole === 'santa' ? ROLE_CODES.recipient : ROLE_CODES.santa;
		return (await this.store.listKeys(prefix)).filter((key) => {
			const [time, role] = key.slice(prefix.length).split('-');
			return role === theirCode && decodeTime(time) > since;
		}).length;
	}

	private async participantsView(group: StoredGroup): Promise<AdminParticipant[]> {
		const claimKeys = new Set(await this.store.listKeys(keys.claims(group.id)));
		return Promise.all(
			group.participants.map(async (participant) => {
				const joined = claimKeys.has(keys.claim(group.id, participant.id));
				const [claim, profile] = await Promise.all([
					joined ? this.store.getJSON<StoredClaim>(keys.claim(group.id, participant.id)) : null,
					this.loadProfile(group.id, participant.id),
				]);
				return {
					id: participant.id,
					name: participant.name,
					photo: profile?.photo ?? null,
					joined,
					hasWishlist: hasWishes(profile?.wishlist),
					organizer: group.organizerId === participant.id,
					joinedAt: claim?.claimedAt ?? null,
				};
			}),
		);
	}

	private async authenticateParticipant(request: Request, group: StoredGroup) {
		const participant = await this.participantFor(group, bearerToken(request));
		if (!participant) throw unauthorized();
		return participant;
	}

	/** The person a participant key belongs to, or null when the key is not (or no longer) valid. */
	private async participantFor(group: StoredGroup, token: string) {
		const separator = token.indexOf('.');
		if (separator < 1) return null;
		const participant = group.participants.find((candidate) => candidate.id === token.slice(0, separator));
		if (!participant) return null;
		const claim = await this.store.getJSON<StoredClaim>(keys.claim(group.id, participant.id));
		if (!claim || !secretMatches(token.slice(separator + 1), claim.tokenHash)) return null;
		return participant;
	}

	private keyCookie(kind: 'participant' | 'organizer', group: StoredGroup, token: string | null): string {
		return keyCookie(kind, group.id, token, new Date(group.expiresAt), this.now());
	}

	private authenticateAdmin(request: Request, group: StoredGroup): void {
		if (!secretMatches(bearerToken(request), group.adminTokenHash)) throw unauthorized();
	}

	private async deleteParticipantData(groupId: string, participantId: string): Promise<void> {
		const images = await this.store.listKeys(keys.images(groupId, participantId));
		await Promise.all([
			this.store.delete(keys.claim(groupId, participantId)),
			this.store.delete(keys.profile(groupId, participantId)),
			...images.map((key) => this.store.delete(key)),
		]);
	}

	private async deleteAll(groupId: string): Promise<void> {
		const all = await this.store.listKeys(keys.all(groupId));
		await Promise.all(all.map((key) => this.store.delete(key)));
	}
}

function findParticipant(group: StoredGroup, participantId: string | undefined) {
	const participant = group.participants.find((candidate) => candidate.id === participantId);
	if (!participant) throw new HttpError(404, 'not_found', 'This person is not in the group.');
	return participant;
}

function santaOf(assignments: StoredAssignments, recipientId: string): string {
	const entry = Object.entries(assignments.pairs).find(([, receiver]) => receiver === recipientId);
	if (!entry) throw new Error('Assignments are incomplete');
	return entry[0];
}

function rulesToIds(setup: Setup, participants: { id: string }[]): Pick<StoredGroup, 'exclusions' | 'previous'> {
	const toIds = (pairs: [number, number][]) =>
		pairs.map(([a, b]) => [participants[a].id, participants[b].id] as [string, string]);
	return { exclusions: toIds(setup.exclusions), previous: toIds(setup.previous) };
}

function assertDrawPossible(setup: Setup): void {
	const rules: DrawRules = { exclusions: setup.exclusions, previous: setup.previous };
	// This only checks that some valid draw exists, so ordinary randomness is enough.
	if (!drawAssignments(setup.participants.length, rules, (max) => Math.floor(Math.random() * max))) {
		throw drawImpossible();
	}
}

function hasWishes(wishlist: Wishlist | undefined): boolean {
	return !!wishlist && (wishlist.items.length > 0 || wishlist.preferences.length > 0);
}

/** Time as fixed-width base 36, so keys sort chronologically. */
const encodeTime = (date: Date) => date.getTime().toString(36).padStart(10, '0');
const decodeTime = (value: string) => parseInt(value, 36);

/** Groups delete themselves some weeks after the event, but never sooner than two weeks from now. */
function expiryDate(eventDate: string, now: Date): Date {
	const DAY = 24 * 60 * 60 * 1000;
	const afterEvent = new Date(`${eventDate}T00:00:00Z`).getTime() + RETENTION_DAYS_AFTER_EVENT * DAY;
	return new Date(Math.max(afterEvent, now.getTime() + 14 * DAY));
}

const notFound = () => new HttpError(404, 'not_found', 'This group does not exist or has been deleted.');
const unauthorized = () => new HttpError(401, 'unauthorized', 'This link is no longer valid.');
const methodNotAllowed = () => new HttpError(405, 'method_not_allowed', 'Method not allowed.');
const drawImpossible = () =>
	new HttpError(422, 'draw_impossible', 'These rules leave no valid draw. Remove a rule or add more people.');

/** Deletes every group whose retention period has ended. Runs daily (netlify/functions/cleanup.ts). */
export async function purgeExpiredGroups(store: KeyValueStore, now = new Date()): Promise<number> {
	const groupKeys = (await store.listKeys('groups/')).filter((key) => /^groups\/[^/]+\/group$/.test(key));
	let deleted = 0;
	for (const key of groupKeys) {
		const group = await store.getJSON<StoredGroup>(key);
		if (!group || new Date(group.expiresAt) > now) continue;
		const all = await store.listKeys(keys.all(group.id));
		await Promise.all(all.map((entry) => store.delete(entry)));
		deleted++;
	}
	return deleted;
}
