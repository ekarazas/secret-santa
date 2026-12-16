import { Box, Button, ButtonBase, Skeleton, Stack, Typography } from '@mui/material';
import { ChevronRight, Heart, MessageCircle, Users, Wallet } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useGroup, useMatch, useMe } from '../api/hooks';
import { GiftProgressBar } from '../components/GiftProgress';
import { ErrorState, LoadingState, PersonAvatar, Surface } from '../components/ui';
import { addressName, useI18n } from '../i18n';
import { GiftBox, PegSanta } from '../illustrations/Figurines';
import { eventStart, formatEventDate, formatMoney } from '../lib/format';
import { useCountdown } from '../lib/hooks';
import { color, motion, radius } from '../theme/tokens';
import { useGroupContext } from './GroupRoot';

export function HomePage() {
	const { groupId } = useGroupContext();
	const { t, locale } = useI18n();
	const navigate = useNavigate();
	const me = useMe(groupId);
	const group = useGroup(groupId);
	const revealed = !!me.data?.profile.revealedAt;
	const match = useMatch(groupId, !!me.data?.drawn && revealed);

	if (me.isPending || group.isPending) return <LoadingState />;
	if (me.error || group.error)
		return (
			<ErrorState
				error={me.error ?? group.error}
				onRetry={() => {
					void me.refetch();
					void group.refetch();
				}}
			/>
		);

	const { event, participants } = group.data;
	const profile = me.data.profile;
	const unread = me.data.unread;

	return (
		<Stack spacing={{ xs: 3, md: 4 }}>
			<Box sx={{ animation: 'fadeUp 500ms var(--motion-ease) both' }}>
				<Typography variant="h2" component="h1">
					{t('home.greeting', { name: addressName(me.data.name, locale) })}
				</Typography>
				<Typography color="text.secondary" sx={{ mt: 0.5 }}>
					{event.title} · {formatEventDate(event, locale)}
				</Typography>
			</Box>

			<Countdown target={eventStart(event)} />

			{/* The one dominant block: where you are with your Secret Santa. */}
			<Surface sx={{ p: { xs: 3, sm: 4 }, position: 'relative', overflow: 'hidden' }}>
				{!me.data.drawn ? (
					<Stack direction="row" spacing={2.5} sx={{ alignItems: 'center' }}>
						<Box sx={{ width: 64, flexShrink: 0 }}>
							<PegSanta />
						</Box>
						<Box sx={{ flex: 1 }}>
							<Typography variant="h3" component="h2" sx={{ fontSize: '1.375rem' }}>
								{t('home.matchTitle')}
							</Typography>
							<Typography color="text.secondary" sx={{ mt: 0.5 }}>
								{me.data.organizer ? t('home.waitingOrganizer') : t('home.waiting')}
							</Typography>
							{me.data.organizer && (
								<Button
									variant="contained"
									sx={{ mt: 2 }}
									onClick={() => navigate(`/g/${groupId}/manage`)}
								>
									{t('home.goToDraw')}
								</Button>
							)}
						</Box>
					</Stack>
				) : !revealed ? (
					<Stack
						direction={{ xs: 'column', sm: 'row' }}
						spacing={{ xs: 2, sm: 3 }}
						sx={{ alignItems: 'center', textAlign: { xs: 'center', sm: 'left' } }}
					>
						<Box
							sx={{
								width: { xs: 132, sm: 120 },
								flexShrink: 0,
								animation: 'float 6s var(--motion-gentle) infinite',
							}}
						>
							<GiftBox />
						</Box>
						<Box sx={{ flex: 1, width: '100%' }}>
							<Typography variant="overline" component="p" sx={{ color: color.goldLight }}>
								{t('home.matchTitle')}
							</Typography>
							<Typography variant="h3" component="h2" sx={{ mt: 0.5, mb: 2.5 }}>
								{t('home.ready')}
							</Typography>
							<Button
								variant="contained"
								size="large"
								fullWidth
								onClick={() => navigate(`/g/${groupId}/reveal`)}
							>
								{t('home.reveal')}
							</Button>
						</Box>
					</Stack>
				) : (
					<ButtonBase
						onClick={() => navigate(`/g/${groupId}/match`)}
						sx={{ width: '100%', display: 'block', textAlign: 'left', borderRadius: `${radius.md}px` }}
					>
						<Typography variant="overline" component="p" sx={{ color: color.goldLight, mb: 2 }}>
							{t('home.shoppingFor')}
						</Typography>
						<Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
							{match.data ? (
								<PersonAvatar
									name={match.data.recipient.name}
									photo={match.data.recipient.photo}
									groupId={groupId}
									size={64}
									ring
								/>
							) : (
								<Skeleton variant="circular" width={64} height={64} />
							)}
							<Box sx={{ flex: 1, minWidth: 0 }}>
								<Typography variant="h3" component="h2" noWrap>
									{match.data?.recipient.name ?? <Skeleton width={140} />}
								</Typography>
								<Typography variant="body2" color="text.secondary">
									{t(`giftStatus.${profile.giftStatus}`)}
								</Typography>
							</Box>
							<ChevronRight color={color.textSecondary} />
						</Stack>
						<Box sx={{ mt: 2.5 }}>
							<GiftProgressBar status={profile.giftStatus} />
						</Box>
					</ButtonBase>
				)}
			</Surface>

			{/* Budget and family, side by side, without a card each. */}
			<Box
				sx={{
					display: 'grid',
					gridTemplateColumns: '1fr 1px 1fr',
					alignItems: 'stretch',
					py: 0.5,
				}}
			>
				<Fact
					icon={<Wallet size={18} />}
					label={t('home.budget')}
					value={
						event.budget === null
							? t('home.noBudget')
							: t('home.perPerson', { amount: formatMoney(event.budget, event.currency, locale) })
					}
				/>
				<Box sx={{ backgroundColor: color.line }} />
				<Fact
					icon={<Users size={18} />}
					label={t('home.family')}
					value={t('home.participants', { count: participants.length })}
					onClick={() => navigate(`/g/${groupId}/family`)}
					indent
				/>
			</Box>

			<Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, borderTop: `1px solid ${color.line}` }}>
				{(unread.withSanta > 0 || unread.withRecipient > 0) && (
					<LinkRow
						icon={<MessageCircle size={20} />}
						title={
							unread.withSanta > 0
								? t('home.newFromSanta')
								: t('home.newFromRecipient', { name: match.data?.recipient.name ?? '' })
						}
						detail={t('home.unread', { count: unread.withSanta + unread.withRecipient })}
						accent
						onClick={() =>
							navigate(`/g/${groupId}/messages/${unread.withSanta > 0 ? 'santa' : 'recipient'}`)
						}
					/>
				)}
				<LinkRow
					icon={<Heart size={20} />}
					title={t('home.wishlist')}
					detail={
						profile.wishlist.items.length
							? t('home.wishes', { count: profile.wishlist.items.length })
							: t('home.wishlistEmpty')
					}
					onClick={() => navigate(`/g/${groupId}/wishlist`)}
				/>
			</Box>
		</Stack>
	);
}

function Countdown({ target }: { target: Date }) {
	const { t } = useI18n();
	const { done, over: passed, days, hours, minutes } = useCountdown(target);
	const units = [
		{ value: days, label: t('home.days', { count: days }) },
		{ value: hours, label: t('home.hours', { count: hours }) },
		{ value: minutes, label: t('home.minutes', { count: minutes }) },
	];
	return (
		<Box
			role="timer"
			aria-live="off"
			sx={{
				borderRadius: `${radius.xl}px`,
				border: `1px solid ${color.line}`,
				background: `linear-gradient(180deg, rgba(53,77,71,0.55) 0%, rgba(45,69,65,0.25) 100%)`,
				px: { xs: 2, sm: 4 },
				py: { xs: 2.5, sm: 3 },
				textAlign: 'center',
			}}
		>
			<Typography variant="overline" component="p" sx={{ color: color.goldLight, mb: 1.5 }}>
				{t('home.countdown')}
			</Typography>
			{done ? (
				<Typography variant="h3" component="p">
					{passed ? t('home.passed') : t('home.today')}
				</Typography>
			) : (
				<Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)' }}>
					{units.map((unit, index) => (
						<Box key={index} sx={{ borderLeft: index ? `1px solid ${color.line}` : 'none' }}>
							<Typography
								sx={{
									fontFamily: 'var(--font-display)',
									fontSize: { xs: 40, sm: 48 },
									lineHeight: 1.05,
									fontWeight: 380,
									fontVariantNumeric: 'tabular-nums lining-nums',
									color: color.ivory,
								}}
							>
								{String(unit.value).padStart(2, '0')}
							</Typography>
							<Typography
								variant="caption"
								sx={{ color: color.textSecondary, letterSpacing: '0.08em', textTransform: 'uppercase' }}
							>
								{unit.label}
							</Typography>
						</Box>
					))}
				</Box>
			)}
		</Box>
	);
}

function Fact({
	icon,
	label,
	value,
	onClick,
	indent,
}: {
	icon: ReactNode;
	label: string;
	value: string;
	onClick?: () => void;
	indent?: boolean;
}) {
	const content = (
		<Box sx={{ pl: indent ? { xs: 2.5, sm: 3 } : 0, pr: 1, textAlign: 'left', width: '100%' }}>
			<Typography
				variant="body2"
				color="text.secondary"
				sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}
			>
				<Box component="span" sx={{ color: color.goldLight, display: 'inline-flex' }}>
					{icon}
				</Box>
				{label}
			</Typography>
			<Typography variant="h5" component="p">
				{value}
			</Typography>
		</Box>
	);
	if (!onClick) return content;
	return (
		<ButtonBase onClick={onClick} sx={{ borderRadius: `${radius.md}px`, justifyContent: 'flex-start' }}>
			{content}
		</ButtonBase>
	);
}

function LinkRow({
	icon,
	title,
	detail,
	onClick,
	accent,
}: {
	icon: ReactNode;
	title: string;
	detail: string;
	onClick: () => void;
	accent?: boolean;
}) {
	return (
		<li>
			<ButtonBase
				onClick={onClick}
				sx={{
					width: '100%',
					display: 'flex',
					gap: 2,
					py: 2,
					px: 0.5,
					textAlign: 'left',
					borderBottom: `1px solid ${color.line}`,
					transition: `background-color ${motion.base} ${motion.ease}`,
					'&:hover': { backgroundColor: 'rgba(240,220,196,0.03)' },
				}}
			>
				<Box
					sx={{
						width: 44,
						height: 44,
						borderRadius: '50%',
						display: 'grid',
						placeItems: 'center',
						flexShrink: 0,
						position: 'relative',
						backgroundColor: color.bgRaised,
						color: accent ? color.terracottaLight : color.gold,
					}}
				>
					{icon}
					{accent && (
						<Box
							sx={{
								position: 'absolute',
								top: 2,
								right: 2,
								width: 9,
								height: 9,
								borderRadius: '50%',
								backgroundColor: color.action,
								border: `2px solid ${color.bg}`,
							}}
						/>
					)}
				</Box>
				<Box sx={{ flex: 1, minWidth: 0 }}>
					<Typography variant="h5" component="p" noWrap>
						{title}
					</Typography>
					<Typography variant="body2" color="text.secondary">
						{detail}
					</Typography>
				</Box>
				<ChevronRight color={color.textSecondary} />
			</ButtonBase>
		</li>
	);
}
