import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Thread } from '../../shared/limits';
import type { CreateGroupInput, EventInput, ProfileUpdate, SetupInput } from '../../shared/schemas';
import type {
	AdminGroupResponse,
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
} from '../../shared/types';
import { saveGroupSession, useGroupSession } from '../lib/session';
import { apiRequest } from './client';

export const queryKeys = {
	group: (groupId: string) => ['group', groupId] as const,
	me: (groupId: string) => ['group', groupId, 'me'] as const,
	match: (groupId: string) => ['group', groupId, 'match'] as const,
	messages: (groupId: string) => ['group', groupId, 'messages'] as const,
	admin: (groupId: string) => ['group', groupId, 'admin'] as const,
	// Outside ['group', …], so refreshing the group never asks for the keys again.
	restoreKeys: (groupId: string) => ['restoreKeys', groupId] as const,
};

const base = (groupId: string) => `/groups/${groupId}`;

// ---------- Queries ----------

export function useGroup(groupId: string) {
	return useQuery({
		queryKey: queryKeys.group(groupId),
		queryFn: ({ signal }) => apiRequest<GroupResponse>(base(groupId), { signal }),
	});
}

/**
 * Brings back this browser's keys for the group from the server's backup cookie, when its own
 * storage lost them. Runs at most once per visit: after that, the person picks their name as usual.
 */
export function useRestoreKeys(groupId: string, enabled: boolean) {
	return useQuery({
		queryKey: queryKeys.restoreKeys(groupId),
		queryFn: async ({ signal }) => {
			const keys = await apiRequest<RestoreKeysResponse>(`${base(groupId)}/keys`, { signal });
			const restored = {
				...(keys.participantToken && { participantToken: keys.participantToken }),
				...(keys.adminToken && { adminToken: keys.adminToken }),
			};
			if (Object.keys(restored).length) saveGroupSession(groupId, restored);
			return keys;
		},
		enabled,
		staleTime: Infinity,
		gcTime: Infinity,
		retry: false,
	});
}

/** The signed-in person. Polls gently so new messages and the draw show up on their own. */
export function useMe(groupId: string) {
	const token = useGroupSession(groupId)?.participantToken;
	return useQuery({
		queryKey: queryKeys.me(groupId),
		queryFn: ({ signal }) => apiRequest<MeResponse>(`${base(groupId)}/me`, { token, signal }),
		enabled: !!token,
		refetchInterval: 30_000,
	});
}

export function useMatch(groupId: string, enabled = true) {
	const token = useGroupSession(groupId)?.participantToken;
	const queryClient = useQueryClient();
	return useQuery({
		queryKey: queryKeys.match(groupId),
		queryFn: async ({ signal }) => {
			const match = await apiRequest<MatchResponse>(`${base(groupId)}/me/match`, { token, signal });
			// Fetching the match is what opens the gift: keep "me" in step so screens stop sending people to the reveal.
			queryClient.setQueryData<MeResponse>(queryKeys.me(groupId), (me) =>
				me && !me.profile.revealedAt
					? { ...me, profile: { ...me.profile, revealedAt: new Date().toISOString() } }
					: me,
			);
			return match;
		},
		enabled: !!token && enabled,
	});
}

export function useMessages(groupId: string, { live = false } = {}) {
	const token = useGroupSession(groupId)?.participantToken;
	return useQuery({
		queryKey: queryKeys.messages(groupId),
		queryFn: ({ signal }) => apiRequest<MessagesResponse>(`${base(groupId)}/me/messages`, { token, signal }),
		enabled: !!token,
		refetchInterval: live ? 8_000 : 30_000,
	});
}

export function useAdmin(groupId: string) {
	const token = useGroupSession(groupId)?.adminToken;
	return useQuery({
		queryKey: queryKeys.admin(groupId),
		queryFn: ({ signal }) => apiRequest<AdminGroupResponse>(`${base(groupId)}/admin`, { token, signal }),
		enabled: !!token,
	});
}

// ---------- Mutations ----------

export function useCreateGroup() {
	return useMutation({
		mutationFn: (input: CreateGroupInput) =>
			apiRequest<CreateGroupResponse>('/groups', { method: 'POST', body: input }),
	});
}

export function useClaim(groupId: string) {
	return useMutation({
		mutationFn: (participantId: string) =>
			apiRequest<ClaimResponse>(`${base(groupId)}/claim`, { method: 'POST', body: { participantId } }),
	});
}

export function useUpdateProfile(groupId: string) {
	const token = useGroupSession(groupId)?.participantToken;
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (update: ProfileUpdate) =>
			apiRequest<MyProfile>(`${base(groupId)}/me/profile`, { method: 'PATCH', token, body: update }),
		onSuccess: (profile) => {
			queryClient.setQueryData<MeResponse>(queryKeys.me(groupId), (me) => (me ? { ...me, profile } : me));
			void queryClient.invalidateQueries({ queryKey: queryKeys.group(groupId), exact: true });
		},
	});
}

export function useUploadImage(groupId: string) {
	const token = useGroupSession(groupId)?.participantToken;
	return useMutation({
		mutationFn: (image: Blob) =>
			apiRequest<ImageResponse>(`${base(groupId)}/me/images`, { method: 'POST', token, blob: image }),
	});
}

export function useSendMessage(groupId: string) {
	const token = useGroupSession(groupId)?.participantToken;
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: { thread: Thread; text: string }) =>
			apiRequest<ChatMessage>(`${base(groupId)}/me/messages`, { method: 'POST', token, body: input }),
		onSuccess: (message, { thread }) => {
			queryClient.setQueryData<MessagesResponse>(queryKeys.messages(groupId), (data) =>
				data ? { ...data, [thread]: [...data[thread], message] } : data,
			);
		},
	});
}

export function useMarkRead(groupId: string) {
	const token = useGroupSession(groupId)?.participantToken;
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (thread: Thread) =>
			apiRequest<void>(`${base(groupId)}/me/read`, { method: 'POST', token, body: { thread } }),
		onSuccess: (_, thread) => {
			queryClient.setQueryData<MeResponse>(queryKeys.me(groupId), (me) =>
				me ? { ...me, unread: { ...me.unread, [thread]: 0 } } : me,
			);
		},
	});
}

/** Organizer actions. Every one of them refreshes what the group screens show. */
export function useAdminActions(groupId: string) {
	const token = useGroupSession(groupId)?.adminToken;
	const queryClient = useQueryClient();
	// Refetch everything about the group, including screens not open right now, before the action
	// counts as done: the next screen must not act on what was true before it.
	const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.group(groupId), refetchType: 'all' });

	const updateEvent = useMutation({
		mutationFn: (event: EventInput) =>
			apiRequest<{ event: unknown }>(`${base(groupId)}/admin/event`, { method: 'PUT', token, body: { event } }),
		onSuccess: refresh,
	});
	const updateSetup = useMutation({
		mutationFn: (setup: SetupInput) =>
			apiRequest<void>(`${base(groupId)}/admin/setup`, { method: 'PUT', token, body: setup }),
		onSuccess: refresh,
	});
	const draw = useMutation({
		mutationFn: () => apiRequest<void>(`${base(groupId)}/admin/draw`, { method: 'POST', token }),
		onSuccess: refresh,
	});
	const resetDraw = useMutation({
		mutationFn: () =>
			apiRequest<void>(`${base(groupId)}/admin/draw`, { method: 'DELETE', token, body: { confirm: true } }),
		onSuccess: refresh,
	});
	const resetLink = useMutation({
		mutationFn: (participantId: string) =>
			apiRequest<void>(`${base(groupId)}/admin/reset-link`, { method: 'POST', token, body: { participantId } }),
		onSuccess: refresh,
	});
	const setPhoto = useMutation({
		mutationFn: ({ participantId, image }: { participantId: string; image: Blob }) =>
			apiRequest<ImageResponse>(`${base(groupId)}/admin/photo/${participantId}`, {
				method: 'POST',
				token,
				blob: image,
			}),
		onSuccess: refresh,
	});
	const removePhoto = useMutation({
		mutationFn: (participantId: string) =>
			apiRequest<void>(`${base(groupId)}/admin/photo/${participantId}`, { method: 'DELETE', token }),
		onSuccess: refresh,
	});
	const deleteGroup = useMutation({
		mutationFn: () => apiRequest<void>(`${base(groupId)}/admin`, { method: 'DELETE', token }),
	});

	return { updateEvent, updateSetup, draw, resetDraw, resetLink, setPhoto, removePhoto, deleteGroup };
}
