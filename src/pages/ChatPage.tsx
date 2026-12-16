import { Box, Stack, Typography } from '@mui/material';
import { Lock } from 'lucide-react';
import { Fragment, useEffect, useLayoutEffect, useRef } from 'react';
import { Navigate, useParams } from 'react-router';
import type { Thread } from '../../shared/limits';
import type { ChatMessage } from '../../shared/types';
import { useMarkRead, useMatch, useMe, useMessages, useSendMessage } from '../api/hooks';
import { MessageInput } from '../components/AskField';
import { ErrorState, InlineError, LoadingState, PageHeader } from '../components/ui';
import { useI18n } from '../i18n';
import { dayLabel, formatTime } from '../lib/format';
import { color, layout, radius } from '../theme/tokens';
import { useGroupContext } from './GroupRoot';

const THREADS: Record<string, Thread> = { santa: 'withSanta', recipient: 'withRecipient' };

export function ChatPage() {
	const { groupId } = useGroupContext();
	const { thread: threadParam = '' } = useParams();
	const thread = THREADS[threadParam];
	const { t, locale } = useI18n();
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

	return (
		<Box
			sx={{
				display: 'flex',
				flexDirection: 'column',
				minHeight: { xs: 'calc(100dvh - 220px)', md: 'calc(100dvh - 160px)' },
			}}
		>
			<PageHeader
				title={t('chat.title')}
				subtitle={withSanta ? t('chat.withSanta') : t('chat.withRecipient', { name: recipientName })}
				back={`/g/${groupId}/messages`}
				align="center"
			/>

			<Typography
				variant="caption"
				color="text.secondary"
				sx={{
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					gap: 0.75,
					mb: 3,
					textAlign: 'center',
				}}
			>
				<Lock size={13} color={color.gold} />
				{withSanta ? t('chat.privacySanta') : t('chat.privacyRecipient', { name: recipientName })}
			</Typography>

			<Box role="log" aria-live="polite" aria-label={t('chat.title')} sx={{ flex: 1 }}>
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
										label={newRun ? (message.mine ? t('chat.you') : theirLabel) : null}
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
