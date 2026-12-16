import { Badge, Box, Button, ButtonBase, Stack, Typography } from '@mui/material';
import { Heart, House, MessageCircle, Users, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { NavLink, Outlet, useMatches, useNavigate } from 'react-router';
import { ApiError } from '../api/client';
import { useGroup, useMe } from '../api/hooks';
import { useI18n, type MessageKey } from '../i18n';
import { OrnamentIllustration } from '../illustrations/Figurines';
import { leaveAndForgetGroup } from '../lib/session';
import { useGroupContext } from '../pages/GroupRoot';
import { color, layout, motion, radius } from '../theme/tokens';
import { Wordmark } from './Brand';
import { MusicToggle } from './MusicToggle';
import { useToast } from './Toast';
import { EmptyState, ErrorState, LoadingState, PersonAvatar } from './ui';

interface NavItem {
	to: string;
	label: MessageKey;
	icon: LucideIcon;
	end?: boolean;
	badge?: number;
}

/** Layout for the signed-in screens: bottom navigation on phones, a quiet sidebar on desktop. */
export function AppShell() {
	const { groupId } = useGroupContext();
	const { t } = useI18n();
	const me = useMe(groupId);
	const group = useGroup(groupId);
	useMessageNotifications(groupId);
	// Grids (wishlists) get a wider column on desktop; reading screens stay narrow.
	const wide = useMatches().some((match) => (match.handle as { wide?: boolean } | undefined)?.wide);

	if (me.error instanceof ApiError && me.error.status === 401) return <LinkInvalid />;
	if (me.error instanceof ApiError && me.error.status === 404) return <GroupGone />;
	if (me.error) {
		return (
			<Box sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', px: 3 }}>
				<ErrorState error={me.error} onRetry={() => me.refetch()} />
			</Box>
		);
	}
	if (me.isPending) return <LoadingState minHeight="100dvh" />;

	const unread = (me.data?.unread.withRecipient ?? 0) + (me.data?.unread.withSanta ?? 0);
	const items: NavItem[] = [
		{ to: `/g/${groupId}`, label: 'nav.home', icon: House, end: true },
		{ to: `/g/${groupId}/wishlist`, label: 'nav.wishlist', icon: Heart },
		{ to: `/g/${groupId}/messages`, label: 'nav.messages', icon: MessageCircle, badge: unread },
		{ to: `/g/${groupId}/family`, label: 'nav.family', icon: Users },
	];
	const name = me.data?.name ?? '';
	const photo = me.data?.profile.photo ?? null;

	return (
		<Box sx={{ minHeight: '100dvh', display: 'flex' }}>
			{/* Desktop sidebar. */}
			<Box
				component="nav"
				aria-label={t('nav.main')}
				sx={{
					display: { xs: 'none', md: 'flex' },
					flexDirection: 'column',
					width: layout.sidebar,
					flexShrink: 0,
					position: 'sticky',
					top: 0,
					height: '100dvh',
					px: 2.5,
					py: 4,
					borderRight: `1px solid ${color.line}`,
				}}
			>
				<Box sx={{ pl: 1.5, mb: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
					<Wordmark />
					<MusicToggle />
				</Box>
				<Typography variant="caption" color="text.secondary" sx={{ px: 1.5, mb: 5, display: 'block' }} noWrap>
					{group.data?.event.title}
				</Typography>
				<Stack spacing={0.5}>
					{items.map((item) => (
						<SidebarLink key={item.to} item={item} label={t(item.label)} />
					))}
				</Stack>
				<Box sx={{ flex: 1 }} />
				<ButtonBase
					component={NavLink}
					to={`/g/${groupId}/profile`}
					sx={{
						display: 'flex',
						justifyContent: 'flex-start',
						gap: 1.5,
						p: 1.5,
						borderRadius: `${radius.md}px`,
						'&:hover': { backgroundColor: 'rgba(240,220,196,0.04)' },
						'&.active': { backgroundColor: 'rgba(240,220,196,0.06)' },
					}}
				>
					<PersonAvatar name={name} photo={photo} groupId={groupId} size={36} />
					<Box sx={{ textAlign: 'left', minWidth: 0 }}>
						<Typography variant="body2" noWrap>
							{name}
						</Typography>
						<Typography variant="caption" color="text.secondary">
							{t('profile.title')}
						</Typography>
					</Box>
				</ButtonBase>
			</Box>

			<Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
				{/* Phone top bar: brand and the profile avatar. */}
				<Box
					component="header"
					sx={{
						display: { xs: 'flex', md: 'none' },
						alignItems: 'center',
						justifyContent: 'space-between',
						px: 2.5,
						pt: 'max(12px, env(safe-area-inset-top))',
						pb: 1,
					}}
				>
					<Wordmark />
					<Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
						<MusicToggle />
						<ButtonBase
							component={NavLink}
							to={`/g/${groupId}/profile`}
							aria-label={t('common.openProfile')}
							sx={{ borderRadius: '50%', p: 0.5 }}
						>
							<PersonAvatar name={name} photo={photo} groupId={groupId} size={36} />
						</ButtonBase>
					</Stack>
				</Box>

				<Box
					component="main"
					sx={{
						flex: 1,
						width: '100%',
						maxWidth: wide ? layout.wide : layout.content + 48,
						mx: 'auto',
						px: { xs: 2.5, sm: 3 },
						pt: { xs: 2, md: 6 },
						pb: { xs: `calc(${layout.bottomNav + 32}px + env(safe-area-inset-bottom))`, md: 8 },
						animation: 'fadeIn 320ms var(--motion-ease) both',
					}}
				>
					<Outlet />
				</Box>
			</Box>

			{/* Wide screens: empty space as wide as the sidebar, so the content column sits in the middle. */}
			<Box
				aria-hidden="true"
				sx={{ display: { xs: 'none', lg: 'block' }, width: layout.sidebar, flexShrink: 0 }}
			/>

			{/* Phone bottom navigation. */}
			<Box
				component="nav"
				aria-label={t('nav.main')}
				sx={{
					display: { xs: 'grid', md: 'none' },
					gridTemplateColumns: 'repeat(4, 1fr)',
					position: 'fixed',
					left: 0,
					right: 0,
					bottom: 0,
					zIndex: 10,
					height: `calc(${layout.bottomNav}px + env(safe-area-inset-bottom))`,
					pb: 'env(safe-area-inset-bottom)',
					backgroundColor: 'rgba(20, 38, 38, 0.92)',
					backdropFilter: 'blur(12px)',
					borderTop: `1px solid ${color.line}`,
				}}
			>
				{items.map((item) => (
					<BottomLink key={item.to} item={item} label={t(item.label)} />
				))}
			</Box>
		</Box>
	);
}

function NavIcon({ item }: { item: NavItem }) {
	const Icon = item.icon;
	return (
		<Badge
			badgeContent={item.badge}
			invisible={!item.badge}
			max={9}
			sx={{
				'& .MuiBadge-badge': {
					backgroundColor: color.action,
					color: color.ivory,
					fontSize: 10,
					minWidth: 17,
					height: 17,
					px: 0.5,
					border: `2px solid ${color.bg}`,
					boxSizing: 'content-box',
				},
			}}
		>
			<Icon size={22} strokeWidth={1.6} />
		</Badge>
	);
}

function BottomLink({ item, label }: { item: NavItem; label: string }) {
	return (
		<ButtonBase
			component={NavLink}
			to={item.to}
			end={item.end}
			aria-label={item.badge ? `${label} (${item.badge})` : undefined}
			sx={{
				display: 'flex',
				flexDirection: 'column',
				gap: 0.5,
				color: color.textSecondary,
				fontSize: 11.5,
				fontWeight: 500,
				letterSpacing: '0.02em',
				position: 'relative',
				transition: `color ${motion.base} ${motion.ease}`,
				'&::before': {
					content: '""',
					position: 'absolute',
					top: 0,
					width: 20,
					height: 2,
					borderRadius: 2,
					backgroundColor: color.action,
					transform: 'scaleX(0)',
					transition: `transform ${motion.base} ${motion.ease}`,
				},
				'&.active': { color: color.ivory, '&::before': { transform: 'scaleX(1)' } },
			}}
		>
			<NavIcon item={item} />
			{label}
		</ButtonBase>
	);
}

function SidebarLink({ item, label }: { item: NavItem; label: string }) {
	return (
		<ButtonBase
			component={NavLink}
			to={item.to}
			end={item.end}
			aria-label={item.badge ? `${label} (${item.badge})` : undefined}
			sx={{
				justifyContent: 'flex-start',
				gap: 1.75,
				height: 48,
				px: 1.5,
				borderRadius: `${radius.md}px`,
				color: color.textSecondary,
				fontSize: 15,
				fontWeight: 500,
				transition: `background-color ${motion.base} ${motion.ease}, color ${motion.base} ${motion.ease}`,
				'&:hover': { backgroundColor: 'rgba(240,220,196,0.04)', color: color.text },
				'&.active': {
					color: color.ivory,
					backgroundColor: 'rgba(240,220,196,0.06)',
					boxShadow: `inset 2px 0 0 ${color.terracotta}`,
				},
			}}
		>
			<NavIcon item={item} />
			{label}
		</ButtonBase>
	);
}

/** Shows a short notice when a new anonymous message arrives, and puts the count in the tab title. */
function useMessageNotifications(groupId: string) {
	const me = useMe(groupId);
	const { t } = useI18n();
	const toast = useToast();
	const previous = useRef<{ withRecipient: number; withSanta: number } | null>(null);
	const unread = me.data?.unread;

	useEffect(() => {
		if (!unread) return;
		const before = previous.current;
		previous.current = unread;
		if (!before) return;
		if (unread.withSanta > before.withSanta) {
			toast(t('chat.newFromSanta'));
		} else if (unread.withRecipient > before.withRecipient) {
			toast(t('chat.newFromRecipient'));
		}
	}, [unread, t, toast]);

	const total = (unread?.withRecipient ?? 0) + (unread?.withSanta ?? 0);
	useEffect(() => {
		const base = t('common.appName');
		document.title = total ? `(${total}) ${base}` : base;
		return () => {
			document.title = base;
		};
	}, [total, t]);
}

function LinkInvalid(): ReactNode {
	const { groupId } = useGroupContext();
	const { t } = useI18n();
	const navigate = useNavigate();
	return (
		<Box sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', px: 3 }}>
			<EmptyState
				illustration={<OrnamentIllustration />}
				title={t('linkInvalid.title')}
				body={t('linkInvalid.body')}
				action={
					<Button
						variant="contained"
						onClick={() => {
							// The join page drops the old key once it is showing (dropping it here first would
							// let this screen redirect on its own, and the person would land on the welcome).
							navigate(`/g/${groupId}/join`, {
								replace: true,
								state: { skipIntro: true, dropKey: true },
							});
						}}
					>
						{t('linkInvalid.action')}
					</Button>
				}
			/>
		</Box>
	);
}

/** The group was deleted by its organizer (or expired): say so and let this device forget it. */
function GroupGone(): ReactNode {
	const { groupId } = useGroupContext();
	const { t } = useI18n();
	const navigate = useNavigate();
	return (
		<Box sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', px: 3 }}>
			<EmptyState
				illustration={<OrnamentIllustration />}
				title={t('notFound.title')}
				body={t('errors.not_found')}
				action={
					<Button
						variant="contained"
						onClick={() => {
							leaveAndForgetGroup(groupId, navigate);
						}}
					>
						{t('notFound.action')}
					</Button>
				}
			/>
		</Box>
	);
}
