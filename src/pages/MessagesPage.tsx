import { Box, Button, Stack, Typography } from '@mui/material';
import { Gift, Lock, MessageCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import type { ChatMessage } from '../../shared/types';
import { useMatch, useMe, useMessages } from '../api/hooks';
import { EmptyState, ErrorState, LoadingState, PageHeader, PersonAvatar } from '../components/ui';
import { useI18n } from '../i18n';
import { OrnamentIllustration, PegSanta } from '../illustrations/Figurines';
import { dayLabel, formatTime } from '../lib/format';
import { color, radius } from '../theme/tokens';
import { useGroupContext } from './GroupRoot';

/**
 * Two conversations, deliberately shown as two different-looking blocks so nobody mixes them up:
 * the person you give a gift to (you are anonymous) and your own Secret Santa (they are anonymous).
 */
export function MessagesPage() {
	const { groupId } = useGroupContext();
	const { t, locale } = useI18n();
	const navigate = useNavigate();
	const me = useMe(groupId);
	const drawn = !!me.data?.drawn;
	const messages = useMessages(groupId);
	const match = useMatch(groupId, drawn && !!me.data?.profile.revealedAt);

	if (me.error) return <ErrorState error={me.error} onRetry={() => me.refetch()} />;
	if (!me.data) return <LoadingState />;
	if (!drawn) {
		return (
			<>
				<PageHeader title={t('messages.title')} />
				<EmptyState
					illustration={<OrnamentIllustration />}
					title={t('messages.noMessages')}
					body={t('messages.notDrawn')}
				/>
			</>
		);
	}
	if (messages.error) return <ErrorState error={messages.error} onRetry={() => messages.refetch()} />;
	if (!messages.data) return <LoadingState />;

	const revealed = !!me.data.profile.revealedAt;
	const recipient = match.data?.recipient;
	const lastLine = (thread: ChatMessage[]) => {
		const last = thread[thread.length - 1];
		if (!last) return null;
		const isToday = dayLabel(last.at, locale, { today: 'today', yesterday: '' }) === 'today';
		const when = isToday
			? formatTime(last.at, locale)
			: dayLabel(last.at, locale, { today: t('chat.today'), yesterday: t('chat.yesterday') });
		return { text: `${last.mine ? `${t('chat.you')}: ` : ''}${last.text}`, when };
	};

	return (
		<Box>
			<PageHeader title={t('messages.title')} />
			<Typography
				variant="body2"
				color="text.secondary"
				sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mb: 3 }}
			>
				<Lock size={16} style={{ flexShrink: 0, marginTop: 2 }} color={color.goldLight} />
				{t('messages.privacy')}
			</Typography>

			<Stack spacing={2.5}>
				{/* 1. The person I give a gift to. I am anonymous here. */}
				<ConversationCard
					tone="recipient"
					picture={
						revealed && recipient ? (
							<PersonAvatar
								name={recipient.name}
								photo={recipient.photo}
								groupId={groupId}
								size={60}
								ring
							/>
						) : (
							<Circle>
								<Gift size={26} color={color.terracottaLight} />
							</Circle>
						)
					}
					title={
						revealed && recipient ? t('messages.youGiveTo', { name: recipient.name }) : t('home.matchTitle')
					}
					body={
						revealed && recipient
							? t('messages.youGiveToBody', { name: recipient.name })
							: t('messages.revealFirst')
					}
					last={revealed ? lastLine(messages.data.withRecipient) : null}
					unread={me.data.unread.withRecipient}
					action={
						revealed ? (
							<Button
								variant="contained"
								fullWidth
								startIcon={<MessageCircle />}
								onClick={() => navigate(`/g/${groupId}/messages/recipient`)}
								disabled={!recipient}
							>
								{t('messages.writeTo', { name: recipient?.name ?? '…' })}
							</Button>
						) : (
							<Button variant="contained" fullWidth onClick={() => navigate(`/g/${groupId}/reveal`)}>
								{t('reveal.open')}
							</Button>
						)
					}
				/>

				{/* 2. My own Secret Santa. They are anonymous to me. */}
				<ConversationCard
					tone="santa"
					picture={
						<Circle>
							<Box sx={{ width: 34, mt: 2 }}>
								<PegSanta />
							</Box>
						</Circle>
					}
					title={t('messages.santaGivesYou')}
					body={t('messages.santaGivesYouBody')}
					last={lastLine(messages.data.withSanta)}
					unread={me.data.unread.withSanta}
					action={
						<Button
							variant={me.data.unread.withSanta ? 'contained' : 'outlined'}
							fullWidth
							startIcon={<MessageCircle />}
							onClick={() => navigate(`/g/${groupId}/messages/santa`)}
						>
							{t('messages.openSanta')}
						</Button>
					}
				/>
			</Stack>
		</Box>
	);
}

function Circle({ children }: { children: ReactNode }) {
	return (
		<Box
			sx={{
				width: 60,
				height: 60,
				borderRadius: '50%',
				flexShrink: 0,
				display: 'grid',
				placeItems: 'center',
				overflow: 'hidden',
				backgroundColor: color.bg,
				boxShadow: `0 0 0 2px ${color.bg}, 0 0 0 3.5px ${color.gold}`,
			}}
		>
			{children}
		</Box>
	);
}

function ConversationCard({
	tone,
	picture,
	title,
	body,
	last,
	unread,
	action,
}: {
	tone: 'recipient' | 'santa';
	picture: ReactNode;
	title: string;
	body: string;
	last: { text: string; when: string } | null;
	unread: number;
	action: ReactNode;
}) {
	const { t } = useI18n();
	return (
		<Box
			component="section"
			aria-label={title}
			sx={{
				borderRadius: `${radius.xl}px`,
				p: { xs: 2.5, sm: 3 },
				// Two clearly different looks: a warm card for the person you give to,
				// a quiet card with a gold edge for your own Secret Santa.
				...(tone === 'recipient'
					? { backgroundColor: color.bgRaised, border: `1px solid ${color.lineStrong}` }
					: { backgroundColor: color.surface, border: `1px solid ${color.lineGold}` }),
			}}
		>
			<Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 2 }}>
				{picture}
				<Box sx={{ minWidth: 0 }}>
					<Typography variant="h3" component="h2" sx={{ fontSize: { xs: '1.25rem', sm: '1.375rem' } }}>
						{title}
					</Typography>
					{unread > 0 && (
						<Box
							component="span"
							sx={{
								display: 'inline-block',
								mt: 0.75,
								px: 1.25,
								py: 0.25,
								borderRadius: `${radius.pill}px`,
								backgroundColor: color.action,
								color: color.ivory,
								fontSize: 13,
								fontWeight: 600,
							}}
						>
							{t('home.unread', { count: unread })}
						</Box>
					)}
				</Box>
			</Stack>
			<Typography color="text.secondary" sx={{ mb: last ? 1.5 : 2.5 }}>
				{body}
			</Typography>
			{last && (
				<Box
					sx={{
						display: 'flex',
						gap: 1.5,
						alignItems: 'baseline',
						mb: 2.5,
						px: 2,
						py: 1.5,
						borderRadius: `${radius.md}px`,
						backgroundColor: 'rgba(20, 38, 38, 0.5)',
					}}
				>
					<Typography variant="body2" noWrap sx={{ flex: 1, fontWeight: unread ? 600 : 400 }}>
						{last.text}
					</Typography>
					<Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
						{last.when}
					</Typography>
				</Box>
			)}
			{action}
		</Box>
	);
}
