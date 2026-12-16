import { useSyncExternalStore } from 'react';

/**
 * The keys this device holds, per group. They live in localStorage only: the server stores
 * nothing but their hashes, and keys travel in links' #fragment, which is never sent to a server.
 */
export interface GroupSession {
	title: string;
	/** `{participantId}.{secret}`: opens this person's match. */
	participantToken?: string;
	/** Opens the organizer tools. */
	adminToken?: string;
	updatedAt: number;
}

interface SessionState {
	current: string | null;
	groups: Record<string, GroupSession>;
}

const STORAGE_KEY = 'secret-santa:sessions:v1';
const EMPTY: SessionState = { current: null, groups: {} };
const listeners = new Set<() => void>();
let cache: SessionState | null = null;

function read(): SessionState {
	if (cache) return cache;
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		const parsed = raw ? (JSON.parse(raw) as SessionState) : EMPTY;
		cache = parsed && typeof parsed === 'object' && parsed.groups ? parsed : EMPTY;
	} catch {
		cache = EMPTY;
	}
	return cache;
}

function write(next: SessionState): void {
	cache = next;
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
	} catch {
		// Storage full or blocked: keys still work for this visit.
	}
	listeners.forEach((listener) => listener());
}

if (typeof window !== 'undefined') {
	// Keep tabs in step: joining in one tab shows up in the others.
	window.addEventListener('storage', (event) => {
		if (event.key !== STORAGE_KEY) return;
		cache = null;
		listeners.forEach((listener) => listener());
	});
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

export function useSessions(): SessionState {
	return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function useGroupSession(groupId: string | undefined): GroupSession | undefined {
	const state = useSessions();
	return groupId ? state.groups[groupId] : undefined;
}

export function getGroupSession(groupId: string): GroupSession | undefined {
	return read().groups[groupId];
}

export function saveGroupSession(groupId: string, update: Partial<GroupSession>): void {
	const state = read();
	const previous = state.groups[groupId];
	write({
		current: groupId,
		groups: {
			...state.groups,
			[groupId]: { ...previous, ...update, title: update.title ?? previous?.title ?? '', updatedAt: Date.now() },
		},
	});
}

export function setCurrentGroup(groupId: string): void {
	const state = read();
	if (state.current !== groupId && state.groups[groupId]) write({ ...state, current: groupId });
}

export function clearParticipantToken(groupId: string): void {
	const state = read();
	const previous = state.groups[groupId];
	if (!previous) return;
	const { participantToken: _, ...rest } = previous;
	write({ ...state, groups: { ...state.groups, [groupId]: rest } });
}

export function forgetGroup(groupId: string): void {
	const state = read();
	const { [groupId]: _, ...groups } = state.groups;
	const remaining = Object.entries(groups).sort(([, a], [, b]) => b.updatedAt - a.updatedAt);
	write({ current: state.current === groupId ? (remaining[0]?.[0] ?? null) : state.current, groups });
}

/**
 * Leaves the group's screens; the welcome screen then forgets the group's keys once it is showing.
 * Forgetting while a group screen is still open would make it redirect to the join page instead.
 */
export function leaveAndForgetGroup(
	groupId: string,
	navigate: (to: string, options: { replace: boolean; state: { forget: string } }) => unknown,
) {
	navigate('/welcome', { replace: true, state: { forget: groupId } });
}

/** Reads `#k=…` (participant) and `#o=…` (organizer) keys from a link's fragment. */
export function readKeysFromHash(hash: string): { participantToken?: string; adminToken?: string } {
	const params = new URLSearchParams(hash.replace(/^#/, ''));
	const valid = (value: string | null) => (value && /^[A-Za-z0-9_.-]{20,200}$/.test(value) ? value : undefined);
	return { participantToken: valid(params.get('k')), adminToken: valid(params.get('o')) };
}

const origin = () => window.location.origin;

export const links = {
	invite: (groupId: string, participantId?: string) =>
		`${origin()}/g/${groupId}/join${participantId ? `?p=${encodeURIComponent(participantId)}` : ''}`,
	personal: (groupId: string, token: string) => `${origin()}/g/${groupId}#k=${token}`,
	organizer: (groupId: string, token: string) => `${origin()}/g/${groupId}/manage#o=${token}`,
};

/** Finds a group id in a pasted invite or personal link. */
export function groupIdFromLink(text: string): string | null {
	const match = /\/g\/([A-Za-z0-9_-]{8,64})(?:[/?#]|$)/.exec(text.trim());
	return match ? match[1] : null;
}
