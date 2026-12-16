import { Box, Button, Stack, Typography } from '@mui/material';
import { CalendarDays, Wallet } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Navigate, useNavigate } from 'react-router';
import type { WishItem } from '../../shared/schemas';
import { imageUrl } from '../api/client';
import { useGroup, useMatch, useMe, useSendMessage, useUpdateProfile } from '../api/hooks';
import { MessageInput } from '../components/AskField';
import { GiftProgressPicker } from '../components/GiftProgress';
import { Tabs } from '../components/Tabs';
import { useToast } from '../components/Toast';
import { EmptyState, ErrorState, InlineError, LoadingState, PageHeader, PersonAvatar } from '../components/ui';
import { WishCard, WishDetailDialog, WishGrid } from '../components/WishCard';
import { useI18n } from '../i18n';
import { OrnamentIllustration } from '../illustrations/Figurines';
import { daysUntil, formatMoney } from '../lib/format';
import { color, radius } from '../theme/tokens';
import { useGroupContext } from './GroupRoot';

type Tab = 'wishlist' | 'notes';

export function MatchPage() {
	const { groupId } = useGroupContext();
	const { t, locale } = useI18n();
	const navigate = useNavigate();
	const toast = useToast();
	const me = useMe(groupId);
	const group = useGroup(groupId);
	const match = useMatch(groupId, !!me.data?.drawn);
	const send = useSendMessage(groupId);
	const updateProfile = useUpdateProfile(groupId);
	const [tab, setTab] = useState<Tab>('wishlist');
	const [open, setOpen] = useState<WishItem | null>(null);

	if (me.data && !me.isFetching && !me.data.drawn) return <Navigate to={`/g/${groupId}`} replace />;
	if (me.data && !me.isFetching && !me.data.profile.revealedAt)
		return <Navigate to={`/g/${groupId}/reveal`} replace />;
	const error = me.error ?? group.error ?? match.error;
	if (error) return <ErrorState error={error} onRetry={() => match.refetch()} />;
	if (!me.data || !group.data || !match.data) return <LoadingState />;

	const { recipient } = match.data;
	const { event } = group.data;
	const days = daysUntil(event);
	const items = recipient.wishlist.items;

	const ask = (text: string) =>
		send.mutateAsync({ thread: 'withRecipient', text }).then(() => toast(t('match.sent')));

	return (
		<Box>
			<PageHeader title={t('match.title')} back={`/g/${groupId}`} align="center" />

			<Box
				sx={{
					display: 'grid',
					gridTemplateColumns: { xs: '1fr', md: '320px 1fr' },
					gap: { xs: 4, md: 5 },
					alignItems: 'start',
				}}
			>
				{/* Person: portrait, name, budget and date, and the anonymous question. */}
				<Box sx={{ position: { md: 'sticky' }, top: { md: 32 } }}>
					<Portrait groupId={groupId} name={recipient.name} photo={recipient.photo} />
					<Typography variant="h2" component="h2" sx={{ mt: 2.5, textAlign: { xs: 'center', md: 'left' } }}>
						{recipient.name}
					</Typography>
					<Stack
						direction="row"
						spacing={2.5}

						sx={{ justifyContent: { xs: 'center', md: 'flex-start' }, mt: 1.5, color: color.textSecondary }}
					>
						<Meta icon={<Wallet size={16} />}>
							{event.budget === null
								? t('match.noBudget')
								: t('match.budget', { amount: formatMoney(event.budget, event.currency, locale) })}
						</Meta>
						<Meta icon={<CalendarDays size={16} />}>
							{days > 0 ? t('match.daysLeft', { count: days }) : t('match.eventToday')}
						</Meta>
					</Stack>

					<Box sx={{ mt: 3 }}>
						<MessageInput
							placeholder={t('match.askPlaceholder')}
							label={t('match.askLabel', { name: recipient.name })}
							sendLabel={t('chat.send')}
							onSend={ask}
							busy={send.isPending}
						/>
						<InlineError error={send.error} />
						<Button
							variant="text"
							size="small"
							onClick={() => navigate(`/g/${groupId}/messages/recipient`)}
							sx={{ mt: 1, color: color.textSecondary }}
						>
							{t('match.viewConversation')}
						</Button>
					</Box>

					<Box sx={{ mt: 3, pt: 3, borderTop: `1px solid ${color.line}` }}>
						<Typography
							variant="overline"
							component="h3"
							sx={{ color: color.goldLight, mb: 1.5, display: 'block' }}
						>
							{t('match.progress')}
						</Typography>
						<GiftProgressPicker
							status={me.data.profile.giftStatus}
							onChange={(giftStatus) => updateProfile.mutate({ giftStatus })}
							disabled={updateProfile.isPending}
						/>
						<InlineError error={updateProfile.error} />
					</Box>
				</Box>

				{/* Their wishes and notes. */}
				<Box>
					<Tabs
						value={tab}
						onChange={setTab}
						labels={{ wishlist: `${t('match.tabWishlist')} · ${items.length}`, notes: t('match.tabNotes') }}
					/>
					{tab === 'wishlist' ? (
						items.length ? (
							<WishGrid>
								{items.map((item) => (
									<WishCard
										key={item.id}
										groupId={groupId}
										item={item}
										currency={event.currency}
										onOpen={() => setOpen(item)}
									/>
								))}
							</WishGrid>
						) : (
							<EmptyState
								illustration={<OrnamentIllustration />}
								title={t('match.emptyWishlist', { name: recipient.name })}
								body={t('match.emptyWishlistHint')}
							/>
						)
					) : recipient.wishlist.preferences ? (
						<Typography sx={{ whiteSpace: 'pre-line', lineHeight: 1.75 }}>
							{recipient.wishlist.preferences}
						</Typography>
					) : (
						<Typography color="text.secondary" sx={{ py: 4 }}>
							{t('match.notesEmpty')}
						</Typography>
					)}
				</Box>
			</Box>

			<WishDetailDialog groupId={groupId} item={open} currency={event.currency} onClose={() => setOpen(null)} />
		</Box>
	);
}

function Portrait({ groupId, name, photo }: { groupId: string; name: string; photo: string | null }) {
	if (!photo) {
		// No photo: a calm monogram instead of an empty frame.
		return (
			<Box sx={{ display: 'grid', placeItems: { xs: 'center', md: 'start' }, pt: 1 }}>
				<PersonAvatar name={name} size={136} ring sx={{ fontFamily: 'var(--font-display)', fontSize: 52 }} />
			</Box>
		);
	}
	return (
		<Box
			sx={{
				position: 'relative',
				aspectRatio: { xs: '4 / 3.6', md: '4 / 5' },
				borderRadius: `${radius.xl}px`,
				overflow: 'hidden',
				backgroundColor: color.bgRaised,
				border: `1px solid ${color.line}`,
				display: 'grid',
				placeItems: 'center',
			}}
		>
			{photo ? (
				<Box
					component="img"
					src={imageUrl(groupId, photo)}
					alt=""
					sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
				/>
			) : (
				<PersonAvatar name={name} size={128} ring sx={{ fontFamily: 'var(--font-display)', fontSize: 44 }} />
			)}
			{/* Soft fade at the bottom, like a photograph on a dark shelf. */}
			<Box
				sx={{
					position: 'absolute',
					inset: 'auto 0 0 0',
					height: '35%',
					background: 'linear-gradient(180deg, rgba(20,38,38,0) 0%, rgba(20,38,38,0.55) 100%)',
				}}
			/>
		</Box>
	);
}

function Meta({ icon, children }: { icon: ReactNode; children: ReactNode }) {
	return (
		<Typography variant="body2" component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
			<Box component="span" sx={{ color: color.goldLight, display: 'inline-flex' }}>
				{icon}
			</Box>
			{children}
		</Typography>
	);
}
