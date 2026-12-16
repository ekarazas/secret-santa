import { Box, Button, Stack, Typography } from '@mui/material';
import { CalendarDays, Crown, Settings2, Share2, Wallet } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useGroup, useMe } from '../api/hooks';
import { CopyLink, ErrorState, LoadingState, PageHeader, PersonAvatar, Section, StatusDot } from '../components/ui';
import { useI18n } from '../i18n';
import { formatEventDate, formatMoney } from '../lib/format';
import { links } from '../lib/session';
import { color } from '../theme/tokens';
import { useGroupContext } from './GroupRoot';

export function FamilyPage() {
	const { groupId, session } = useGroupContext();
	const { t, locale } = useI18n();
	const navigate = useNavigate();
	const group = useGroup(groupId);
	const me = useMe(groupId);

	if (group.isPending) return <LoadingState />;
	if (group.error) return <ErrorState error={group.error} onRetry={() => group.refetch()} />;

	const { event, participants, drawn } = group.data;
	const joined = participants.filter((participant) => participant.joined).length;
	const invite = links.invite(groupId);
	const canShare = typeof navigator !== 'undefined' && 'share' in navigator;

	return (
		<Box>
			<PageHeader
				title={t('family.title')}
				subtitle={event.title}
				action={
					session?.adminToken ? (
						<Button
							variant="outlined"
							size="small"
							startIcon={<Settings2 />}
							onClick={() => navigate(`/g/${groupId}/manage`)}
						>
							{t('family.manage')}
						</Button>
					) : undefined
				}
			/>

			<Box
				sx={{
					display: 'grid',
					gridTemplateColumns: 'repeat(2, 1fr)',
					gap: 2,
					pb: 3,
					mb: 3,
					borderBottom: `1px solid ${color.line}`,
				}}
			>
				<Fact
					icon={<CalendarDays size={16} />}
					label={t('family.date')}
					value={formatEventDate(event, locale, true)}
				/>
				<Fact
					icon={<Wallet size={16} />}
					label={t('family.budget')}
					value={
						event.budget === null
							? t('home.noBudget')
							: t('home.perPerson', { amount: formatMoney(event.budget, event.currency, locale) })
					}
				/>
				<Box sx={{ gridColumn: '1 / -1' }}>
					<StatusDot tone={drawn ? 'done' : 'accent'}>
						{drawn ? t('family.drawn') : t('family.notDrawn')}
					</StatusDot>
					<Typography variant="body2" component="span" color="text.secondary" sx={{ ml: 2 }}>
						{t('family.joinedCount', { joined, total: participants.length })}
					</Typography>
				</Box>
			</Box>

			{event.note && (
				<Typography
					sx={{
						whiteSpace: 'pre-line',
						mb: 4,
						color: color.textSecondary,
						fontStyle: 'italic',
						fontFamily: 'var(--font-display)',
						fontSize: 18,
					}}
				>
					“{event.note}”
				</Typography>
			)}

			<Section title={t('family.people')}>
				<Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
					{participants.map((participant) => {
						const isMe = participant.id === me.data?.id;
						return (
							<Box
								component="li"
								key={participant.id}
								sx={{
									display: 'flex',
									alignItems: 'center',
									gap: 2,
									py: 1.5,
									borderBottom: `1px solid ${color.line}`,
								}}
							>
								<PersonAvatar
									name={participant.name}
									photo={participant.photo}
									groupId={groupId}
									size={44}
								/>
								<Box sx={{ flex: 1, minWidth: 0 }}>
									<Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
										<Typography sx={{ fontWeight: 500 }} noWrap>
											{participant.name}
											{isMe && (
												<Box
													component="span"
													sx={{ color: color.textSecondary, fontWeight: 400 }}
												>
													{' '}
													({t('common.you')})
												</Box>
											)}
										</Typography>
										{participant.organizer && (
											<Box
												component="span"
												title={t('common.organizer')}
												sx={{ color: color.goldLight, display: 'inline-flex' }}
											>
												<Crown size={15} aria-label={t('common.organizer')} />
											</Box>
										)}
									</Stack>
									<Stack direction="row" spacing={2} sx={{ mt: 0.25 }}>
										<StatusDot tone={participant.joined ? 'done' : 'waiting'}>
											{participant.joined ? t('family.joined') : t('family.invited')}
										</StatusDot>
										{participant.joined && (
											<StatusDot tone={participant.hasWishlist ? 'done' : 'waiting'}>
												{participant.hasWishlist
													? t('family.wishlistReady')
													: t('family.wishlistMissing')}
											</StatusDot>
										)}
									</Stack>
								</Box>
							</Box>
						);
					})}
				</Box>
			</Section>

			<Section title={t('family.inviteTitle')} description={t('family.inviteHint')}>
				<Stack spacing={1.5}>
					<CopyLink value={invite} label={t('family.inviteTitle')} />
					{canShare && (
						<Button
							variant="outlined"
							startIcon={<Share2 />}
							sx={{ alignSelf: 'flex-start' }}
							onClick={() =>
								navigator
									.share({
										title: event.title,
										text: t('manage.inviteBodyGeneric', { title: event.title, link: '' }).trim(),
										url: invite,
									})
									.catch(() => undefined)
							}
						>
							{t('common.share')}
						</Button>
					)}
				</Stack>
			</Section>
		</Box>
	);
}

function Fact({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
	return (
		<Box>
			<Typography
				variant="body2"
				color="text.secondary"
				sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}
			>
				<Box component="span" sx={{ color: color.goldLight, display: 'inline-flex' }}>
					{icon}
				</Box>
				{label}
			</Typography>
			<Typography sx={{ fontWeight: 500, mt: 0.25 }}>{value}</Typography>
		</Box>
	);
}
