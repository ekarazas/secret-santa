import { Badge, Box, ButtonBase, Stack, Typography } from '@mui/material';
import { ChevronRight, Lock } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import type { ChatMessage } from '../../shared/types';
import { useMatch, useMe, useMessages } from '../api/hooks';
import { EmptyState, ErrorState, LoadingState, PageHeader, PersonAvatar } from '../components/ui';
import { useI18n } from '../i18n';
import { OrnamentIllustration, PegSanta } from '../illustrations/Figurines';
import { dayLabel, formatTime } from '../lib/format';
import { color, motion } from '../theme/tokens';
import { useGroupContext } from './GroupRoot';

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
	const meData = me.data;

	const revealed = !!meData.profile.revealedAt;
	const preview = (thread: ChatMessage[]) => {
		const last = thread[thread.length - 1];
		if (!last) return { text: t('messages.noMessages'), time: '' };
		const sameDay = dayLabel(last.at, locale, { today: 'today', yesterday: 'yesterday' }) === 'today';
		return {
			text: `${last.mine ? `${t('chat.you')}: ` : ''}${last.text}`,
			time: sameDay
				? formatTime(last.at, locale)
				: dayLabel(last.at, locale, { today: t('chat.today'), yesterday: t('chat.yesterday') }),
		};
	};

	return (
		<Box>
			<PageHeader title={t('messages.title')} />
			<Typography
				variant="body2"
				color="text.secondary"
				sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mb: 3 }}
			>
				<Lock size={16} style={{ flexShrink: 0, marginTop: 2 }} color={color.gold} />
				{t('messages.privacy')}
			</Typography>

			<Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, borderTop: `1px solid ${color.line}` }}>
				<ConversationRow
					avatar={
						<Box
							sx={{
								width: 52,
								height: 52,
								borderRadius: '50%',
								backgroundColor: color.bgRaised,
								display: 'grid',
								placeItems: 'center',
								overflow: 'hidden',
							}}
						>
							<Box sx={{ width: 30, mt: 1.5 }}>
								<PegSanta />
							</Box>
						</Box>
					}
					title={t('messages.yourSanta')}
					subtitle={t('messages.yourSantaHint')}
					preview={preview(messages.data.withSanta)}
					unread={meData.unread.withSanta}
					onClick={() => navigate(`/g/${groupId}/messages/santa`)}
				/>
				{revealed && (
					<ConversationRow
						avatar={
							<PersonAvatar
								name={match.data?.recipient.name ?? '?'}
								photo={match.data?.recipient.photo}
								groupId={groupId}
								size={52}
							/>
						}
						title={match.data?.recipient.name ?? '…'}
						subtitle={t('messages.recipientHint')}
						preview={preview(messages.data.withRecipient)}
						unread={meData.unread.withRecipient}
						onClick={() => navigate(`/g/${groupId}/messages/recipient`)}
					/>
				)}
			</Box>
		</Box>
	);
}

function ConversationRow({
	avatar,
	title,
	subtitle,
	preview,
	unread,
	onClick,
}: {
	avatar: ReactNode;
	title: string;
	subtitle: string;
	preview: { text: string; time: string };
	unread: number;
	onClick: () => void;
}) {
	return (
		<li>
			<ButtonBase
				onClick={onClick}
				sx={{
					width: '100%',
					display: 'flex',
					gap: 2,
					py: 2.25,
					px: 0.5,
					textAlign: 'left',
					borderBottom: `1px solid ${color.line}`,
					transition: `background-color ${motion.base} ${motion.ease}`,
					'&:hover': { backgroundColor: 'rgba(240,220,196,0.03)' },
				}}
			>
				<Badge
					variant="dot"
					invisible={!unread}
					overlap="circular"
					sx={{
						'& .MuiBadge-dot': {
							backgroundColor: color.action,
							width: 12,
							height: 12,
							borderRadius: 6,
							border: `2px solid ${color.bg}`,
						},
					}}
				>
					{avatar}
				</Badge>
				<Box sx={{ flex: 1, minWidth: 0 }}>
					<Stack direction="row" spacing={1} sx={{ alignItems: 'baseline', justifyContent: 'space-between' }}>
						<Typography variant="h5" component="p" noWrap>
							{title}
						</Typography>
						<Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
							{preview.time}
						</Typography>
					</Stack>
					<Typography variant="caption" sx={{ color: color.goldLight, display: 'block' }}>
						{subtitle}
					</Typography>
					<Typography
						variant="body2"
						noWrap
						sx={{
							mt: 0.5,
							color: unread ? color.text : color.textSecondary,
							fontWeight: unread ? 500 : 400,
						}}
					>
						{preview.text}
					</Typography>
				</Box>
				<ChevronRight color={color.textSecondary} style={{ alignSelf: 'center', flexShrink: 0 }} />
			</ButtonBase>
		</li>
	);
}
