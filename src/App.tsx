import { Box, Button } from '@mui/material';
import type { ComponentType } from 'react';
import { createBrowserRouter, Navigate, RouterProvider, useNavigate, useRouteError } from 'react-router';
import { AppShell } from './components/AppShell';
import { Snowfall } from './components/Snowfall';
import { EmptyState } from './components/ui';
import { useI18n } from './i18n';
import { OrnamentIllustration } from './illustrations/Figurines';
import { useSessions } from './lib/session';
import { GroupRoot, RequireParticipant } from './pages/GroupRoot';
import { WelcomePage } from './pages/WelcomePage';

/** Loads a page on first visit, so each screen's code downloads only when it's opened. */
function page<K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) {
	return async () => ({ Component: (await load())[name] });
}

const router = createBrowserRouter([
	{
		errorElement: <RouteError />,
		children: [
			{ path: '/', element: <Start /> },
			{ path: '/welcome', element: <WelcomePage /> },
			{ path: '/create', lazy: page(() => import('./pages/CreateGroupPage'), 'CreateGroupPage') },
			{
				path: '/g/:groupId',
				element: <GroupRoot />,
				children: [
					{ path: 'join', lazy: page(() => import('./pages/JoinPage'), 'JoinPage') },
					{ path: 'manage', lazy: page(() => import('./pages/ManagePage'), 'ManagePage') },
					{
						path: 'reveal',
						element: <RequireParticipant />,
						children: [{ index: true, lazy: page(() => import('./pages/RevealPage'), 'RevealPage') }],
					},
					{
						element: (
							<RequireParticipant>
								<AppShell />
							</RequireParticipant>
						),
						children: [
							{ index: true, lazy: page(() => import('./pages/HomePage'), 'HomePage') },
							{
								path: 'match',
								lazy: page(() => import('./pages/MatchPage'), 'MatchPage'),
								handle: { wide: true },
							},
							{
								path: 'wishlist',
								lazy: page(() => import('./pages/WishlistPage'), 'WishlistPage'),
								handle: { wide: true },
							},
							{ path: 'messages', lazy: page(() => import('./pages/MessagesPage'), 'MessagesPage') },
							{ path: 'messages/:thread', lazy: page(() => import('./pages/ChatPage'), 'ChatPage') },
							{ path: 'family', lazy: page(() => import('./pages/FamilyPage'), 'FamilyPage') },
							{ path: 'profile', lazy: page(() => import('./pages/ProfilePage'), 'ProfilePage') },
						],
					},
				],
			},
			{ path: '*', element: <NotFound /> },
		],
	},
]);

export function App() {
	return (
		<>
			{/* Snow falls behind every screen. */}
			<Snowfall />
			<RouterProvider router={router} />
		</>
	);
}

/** Opens the group used last on this device, or the welcome screen. */
function Start() {
	const { current, groups } = useSessions();
	if (current && groups[current]?.participantToken) return <Navigate to={`/g/${current}`} replace />;
	return <WelcomePage />;
}

function NotFound() {
	const { t } = useI18n();
	const navigate = useNavigate();
	return (
		<Box sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', px: 3 }}>
			<EmptyState
				illustration={<OrnamentIllustration />}
				title={t('notFound.title')}
				body={t('notFound.body')}
				action={
					<Button variant="contained" onClick={() => navigate('/')}>
						{t('notFound.action')}
					</Button>
				}
			/>
		</Box>
	);
}

function RouteError() {
	const error = useRouteError();
	const { t } = useI18n();
	console.error(error);
	return (
		<Box sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', px: 3 }}>
			<EmptyState
				illustration={<OrnamentIllustration />}
				title={t('errors.generic')}
				action={
					<Button variant="contained" onClick={() => window.location.assign('/')}>
						{t('notFound.action')}
					</Button>
				}
			/>
		</Box>
	);
}
