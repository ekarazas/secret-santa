import { Box, IconButton, Stack, Typography } from '@mui/material';
import { ArrowLeft, Lock } from 'lucide-react';
import { Fragment, useEffect, useLayoutEffect, useRef } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import type { Thread } from '../../shared/limits';
import type { ChatMessage } from '../../shared/types';
import { useMarkRead, useMatch, useMe, useMessages, useSendMessage } from '../api/hooks';
import { MessageInput } from '../components/AskField';
import { ErrorState, InlineError, LoadingState, PersonAvatar } from '../components/ui';
import { useI18n } from '../i18n';
import { PegSanta } from '../illustrations/Figurines';
import { dayLabel, formatTime } from '../lib/format';
import { color, layout, radius } from '../theme/tokens';
import { useGroupContext } from './GroupRoot';

const THREADS: Record<string, Thread> = { santa: 'withSanta', recipient: 'withRecipient' };

export function ChatPage() {
	const { groupId } = useGroupContext();
	const { thread: threadParam = '' } = useParams();
	const thread = THREADS[threadParam];
	const { t, locale } = useI18n();
	const navigate = useNavigate();
	const me = useMe(groupId);
	const messages = useMessages(groupId, { live: true });
	// Only after the reveal: fetching the match is what reveals it.
	const match = useMatch(groupId, thread === 'withRecipient' && !!me.data?.profile.revealedAt);
	const send = useSendMessage(groupId);
	const markRead = useMarkRead(groupId);
	const endRef = useRef<HTMLDivElement>(null);

	const list = thread ? messages.data?.[thread] : undefined;
	const count = list?.length ?? 0;
	const unread = thread ? (me.data?.unread[thread] ?? 0) : 0;

	// Reading the thread marks it read, including messages that arrive while it is open.
	const { mutate: markThreadRead } = markRead;
	useEffect(() => {
		if (thread && unread > 0) markThreadRead(thread);
	}, [thread, unread, count, markThreadRead]);

	useLayoutEffect(() => {
		endRef.current?.scrollIntoView({ block: 'end' });
	}, [count]);

	if (!thread) return <Navigate to={`/g/${groupId}/messages`} replace />;
	if (me.data && !me.isFetching && !me.data.drawn) return <Navigate to={`/g/${groupId}/messages`} replace />;
	if (me.data && !me.isFetching && thread === 'withRecipient' && !me.data.profile.revealedAt) {
		return <Navigate to={`/g/${groupId}/reveal`} replace />;
	}
	if (me.isPending || messages.isPending) return <LoadingState />;
	if (messages.error) return <ErrorState error={messages.error} onRetry={() => messages.refetch()} />;

	const recipientName = match.data?.recipient.name ?? '…';
	const withSanta = thread === 'withSanta';
	const theirLabel = withSanta ? t('messages.yourSanta') : recipientName;
	// In the recipient's chat, remind the Santa that they write anonymously.
	const myLabel = withSanta ? t('chat.you') : t('chat.youAnonymous');

	return (
		<Box
			sx={{
				display: 'flex',
				flexDirection: 'column',
				minHeight: { xs: 'calc(100dvh - 220px)', md: 'calc(100dvh - 160px)' },
			}}
		>
			{/* Who this conversation is with, in large, plain words. */}
			<Box sx={{ position: 'relative', textAlign: 'center', mb: 3 }}>
				<IconButton
					aria-label={t('common.back')}
					onClick={() => navigate(`/g/${groupId}/messages`)}
					sx={{ position: 'absolute', left: -8, top: 0 }}
				>
					<ArrowLeft />
				</IconButton>
				<Box sx={{ display: 'grid', placeItems: 'center', mb: 1.5 }}>
					{withSanta ? (
						<Box
							sx={{
								width: 64,
								height: 64,
								borderRadius: '50%',
								overflow: 'hidden',
								display: 'grid',
								placeItems: 'center',
								backgroundColor: color.surface,
								boxShadow: `0 0 0 2px ${color.bg}, 0 0 0 3.5px ${color.gold}`,
							}}
						>
							<Box sx={{ width: 36, mt: 2.5 }}>
								<PegSanta />
							</Box>
						</Box>
					) : (
						<PersonAvatar
							name={recipientName}
							photo={match.data?.recipient.photo}
							groupId={groupId}
							size={64}
							ring
						/>
					)}
				</Box>
				<Typography variant="h3" component="h1" sx={{ px: 5 }}>
					{withSanta ? t('chat.titleSanta') : t('chat.titleRecipient', { name: recipientName })}
				</Typography>
				<Typography
					variant="body2"
					color="text.secondary"
					sx={{ display: 'flex', justifyContent: 'center', gap: 0.75, mt: 0.75, maxWidth: 420, mx: 'auto' }}
				>
					<Lock size={15} color={color.goldLight} style={{ flexShrink: 0, marginTop: 3 }} />
					{withSanta ? t('chat.subtitleSanta') : t('chat.subtitleRecipient', { name: recipientName })}
				</Typography>
			</Box>

			<Box
				role="log"
				aria-live="polite"
				aria-label={withSanta ? t('chat.titleSanta') : t('chat.titleRecipient', { name: recipientName })}
				sx={{ flex: 1 }}
			>
				{list && list.length > 0 ? (
					<Stack spacing={0.75}>
						{list.map((message, index) => {
							const previous = list[index - 1];
							const newDay = !previous || dayKey(previous.at) !== dayKey(message.at);
							const newRun = newDay || previous.mine !== message.mine;
							return (
								<Fragment key={message.id}>
									{newDay && (
										<Typography
											variant="caption"
											color="text.secondary"
											sx={{ textAlign: 'center', py: 2, display: 'block' }}
										>
											{dayLabel(message.at, locale, {
												today: t('chat.today'),
												yesterday: t('chat.yesterday'),
											})}
										</Typography>
									)}
									<Bubble
										message={message}
										label={newRun ? (message.mine ? myLabel : theirLabel) : null}
										time={formatTime(message.at, locale)}
									/>
								</Fragment>
							);
						})}
					</Stack>
				) : (
					<Typography color="text.secondary" sx={{ textAlign: 'center', maxWidth: 320, mx: 'auto', py: 6 }}>
						{withSanta ? t('chat.emptySanta') : t('chat.emptyRecipient', { name: recipientName })}
					</Typography>
				)}
				<div ref={endRef} />
			</Box>

			<Box
				sx={{
					position: 'sticky',
					bottom: { xs: `calc(${layout.bottomNav + 12}px + env(safe-area-inset-bottom))`, md: 24 },
					pt: 2,
					mt: 2,
					background: `linear-gradient(180deg, rgba(20,38,38,0) 0%, ${color.bg} 30%)`,
				}}
			>
				<MessageInput
					placeholder={t('chat.placeholder')}
					label={t('chat.placeholder')}
					sendLabel={t('chat.send')}
					onSend={(text) => send.mutateAsync({ thread, text })}
					busy={send.isPending}
				/>
				<InlineError error={send.error} />
			</Box>
		</Box>
	);
}

const dayKey = (iso: string) => new Date(iso).toDateString();

function Bubble({ message, label, time }: { message: ChatMessage; label: string | null; time: string }) {
	const mine = message.mine;
	return (
		<Box
			sx={{
				display: 'flex',
				flexDirection: 'column',
				alignItems: mine ? 'flex-end' : 'flex-start',
				pt: label ? 1.5 : 0,
			}}
		>
			<Box
				sx={{
					maxWidth: '82%',
					px: 2,
					py: 1.25,
					borderRadius: `${radius.lg}px`,
					borderBottomRightRadius: mine ? 6 : radius.lg,
					borderBottomLeftRadius: mine ? radius.lg : 6,
					backgroundColor: mine ? color.sage : color.bgRaised,
					border: `1px solid ${mine ? 'rgba(240,220,196,0.1)' : color.line}`,
					animation: 'fadeUp 280ms var(--motion-ease) both',
				}}
			>
				{label && (
					<Typography
						variant="caption"
						component="p"
						sx={{ color: mine ? color.ivory : color.goldLight, fontWeight: 600, mb: 0.25 }}
					>
						{label}
					</Typography>
				)}
				<Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', lineHeight: 1.5 }}>
					{message.text}
				</Typography>
				<Typography
					variant="caption"
					component="p"
					sx={{ textAlign: 'right', color: mine ? color.ivory : color.textSecondary, mt: 0.25, fontSize: 11 }}
				>
					{time}
				</Typography>
			</Box>
		</Box>
	);
}
