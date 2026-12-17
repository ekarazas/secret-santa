import { createContext, useContext, useEffect, useLayoutEffect, type ReactNode } from 'react';
import { Navigate, Outlet, useLocation, useNavigate, useParams } from 'react-router';
import { useGroup, useRestoreKeys } from '../api/hooks';
import { LoadingState } from '../components/ui';
import {
	readKeysFromHash,
	saveGroupSession,
	setCurrentGroup,
	useGroupSession,
	type GroupSession,
} from '../lib/session';

interface GroupContextValue {
	groupId: string;
	session: GroupSession | undefined;
}

const GroupContext = createContext<GroupContextValue | null>(null);

export function useGroupContext(): GroupContextValue {
	const value = useContext(GroupContext);
	if (!value) throw new Error('useGroupContext must be used inside a group route');
	return value;
}

/**
 * Entry for every /g/:groupId route. Takes keys from the link's #fragment into this device's
 * storage, then removes them from the address bar so they don't linger in history or screenshots.
 */
export function GroupRoot() {
	const { groupId = '' } = useParams();
	const location = useLocation();
	const navigate = useNavigate();
	const session = useGroupSession(groupId);
	const group = useGroup(groupId);
	// The browser may have cleared its storage since the last visit: ask for the backup first.
	const needsRestore = !location.hash && !session?.participantToken && !session?.adminToken;
	const restore = useRestoreKeys(groupId, needsRestore);

	useLayoutEffect(() => {
		if (!location.hash) return;
		const keys = readKeysFromHash(location.hash);
		if (keys.participantToken || keys.adminToken) saveGroupSession(groupId, keys);
		navigate({ pathname: location.pathname, search: location.search }, { replace: true });
	}, [groupId, location.hash, location.pathname, location.search, navigate]);

	useEffect(() => {
		if (session) setCurrentGroup(groupId);
	}, [groupId, session]);

	// Keep the stored title fresh for the group switcher and the welcome screen.
	const title = group.data?.event.title;
	useEffect(() => {
		if (title && session && session.title !== title) saveGroupSession(groupId, { title });
	}, [groupId, session, title]);

	if (needsRestore && restore.isPending && restore.fetchStatus !== 'idle') return <LoadingState minHeight="100dvh" />;

	return (
		<GroupContext.Provider value={{ groupId, session }}>
			<Outlet />
		</GroupContext.Provider>
	);
}

/** Sends people without a key for this group to pick their name first. */
export function RequireParticipant({ children }: { children?: ReactNode }) {
	const { groupId, session } = useGroupContext();
	const location = useLocation();
	if (location.hash) return null;
	if (!session?.participantToken) {
		return <Navigate to={session?.adminToken ? `/g/${groupId}/manage` : `/g/${groupId}/join`} replace />;
	}
	return <>{children ?? <Outlet />}</>;
}
