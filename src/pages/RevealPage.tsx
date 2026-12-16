import { Box, Button, ButtonBase, IconButton, Stack, Typography } from '@mui/material';
import { Hand, MessageCircle, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { useMatch, useMe } from '../api/hooks';
import { Flourish } from '../components/Brand';
import { Celebration } from '../components/Celebration';
import { Snowfall } from '../components/Snowfall';
import { ErrorState, LoadingState, PersonAvatar } from '../components/ui';
import { useI18n } from '../i18n';
import { GiftBox } from '../illustrations/Figurines';
import { usePrefersReducedMotion } from '../lib/hooks';
import { color } from '../theme/tokens';
import { useGroupContext } from './GroupRoot';

type Phase = 'closed' | 'opening';

/** How long the unwrapping takes before the person can appear. */
const OPENING_MS = 2300;

export function RevealPage() {
	const { groupId } = useGroupContext();
	const { t } = useI18n();
	const navigate = useNavigate();
	const reducedMotion = usePrefersReducedMotion();
	const me = useMe(groupId);
	const [phase, setPhase] = useState<Phase>('closed');
	const [animationDone, setAnimationDone] = useState(false);
	// The match is fetched only when the gift is opened: nothing is on the device before that.
	const match = useMatch(groupId, phase !== 'closed');
	const resultRef = useRef<HTMLHeadingElement>(null);

	useEffect(() => {
		if (phase !== 'opening') return;
		const timer = window.setTimeout(() => setAnimationDone(true), reducedMotion ? 0 : OPENING_MS);
		return () => window.clearTimeout(timer);
	}, [phase, reducedMotion]);

	const isOpen = phase === 'opening' && animationDone && !!match.data;

	useEffect(() => {
		if (isOpen) resultRef.current?.focus();
	}, [isOpen]);

	if (me.isPending) return <LoadingState minHeight="100dvh" />;
	if (me.data && !me.isFetching && !me.data.drawn) return <Navigate to={`/g/${groupId}`} replace />;
	if (match.error) return <ErrorState error={match.error} onRetry={() => match.refetch()} />;

	const recipient = match.data?.recipient;

	return (
		<Box
			sx={{
				minHeight: '100dvh',
				display: 'flex',
				flexDirection: 'column',
				position: 'relative',
				overflow: 'hidden',
				// A warm pool of light where the gift sits.
				background: `radial-gradient(60% 45% at 50% 52%, rgba(255, 180, 107, ${phase === 'closed' ? 0.1 : 0.2}) 0%, rgba(20, 38, 38, 0) 70%), ${color.bg}`,
				transition: 'background 1.2s ease',
			}}
		>
			<Snowfall density={0.6} />
			{isOpen && <Celebration originY={0.38} />}

			<Box
				sx={{
					display: 'flex',
					justifyContent: 'flex-end',
					px: 1.5,
					pt: 'max(12px, env(safe-area-inset-top))',
					position: 'relative',
					zIndex: 3,
				}}
			>
				<IconButton aria-label={t('common.close')} onClick={() => navigate(`/g/${groupId}`)}>
					<X />
				</IconButton>
			</Box>

			<Box
				component="main"
				sx={{
					flex: 1,
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					justifyContent: 'center',
					textAlign: 'center',
					px: 3,
					pb: 'max(40px, env(safe-area-inset-bottom))',
					position: 'relative',
					zIndex: 3,
				}}
			>
				{!isOpen ? (
					<>
						<Typography
							variant="h2"
							component="h1"
							sx={{
								maxWidth: 320,
								mb: 4,
								transition: 'opacity 600ms ease',
								opacity: phase === 'opening' ? 0.4 : 1,
							}}
						>
							{t('reveal.heading')}
						</Typography>
						<ButtonBase
							onClick={() => phase === 'closed' && setPhase('opening')}
							disabled={phase !== 'closed'}
							aria-label={t('reveal.open')}
							className={phase === 'opening' ? 'is-opening' : undefined}
							sx={giftStyles}
						>
							<GiftBox />
						</ButtonBase>
						<Typography
							color="text.secondary"
							sx={{
								mt: 4,
								display: 'flex',
								alignItems: 'center',
								gap: 1,
								opacity: phase === 'closed' ? 1 : 0,
								transition: 'opacity 300ms ease',
							}}
						>
							<Hand size={18} strokeWidth={1.6} /> {t('reveal.tap')}
						</Typography>
					</>
				) : (
					recipient && (
						<Box sx={{ animation: 'fadeUp 800ms var(--motion-ease) both', width: '100%', maxWidth: 380 }}>
							<Typography
								ref={resultRef}
								tabIndex={-1}
								variant="h3"
								component="h1"
								sx={{
									color: color.goldLight,
									fontStyle: 'italic',
									fontWeight: 360,
									outline: 'none',
									mb: 4,
								}}
							>
								{t('reveal.shoppingFor')}
							</Typography>
							<Box sx={{ position: 'relative', width: 176, mx: 'auto', mb: -3 }}>
								<Box
									sx={{
										position: 'absolute',
										inset: -36,
										borderRadius: '50%',
										background:
											'radial-gradient(circle, rgba(255,180,107,0.28) 0%, rgba(255,180,107,0) 70%)',
									}}
								/>
								<PersonAvatar
									name={recipient.name}
									photo={recipient.photo}
									groupId={groupId}
									size={176}
									ring
									sx={{ position: 'relative', fontSize: 56, fontFamily: 'var(--font-display)' }}
								/>
							</Box>
							<NameBanner name={recipient.name} />
							<Flourish width={110} />
							<Stack spacing={1.5} sx={{ mt: 4 }}>
								<Button
									variant="contained"
									size="large"
									onClick={() => navigate(`/g/${groupId}/match`, { replace: true })}
								>
									{t('reveal.viewWishlist')}
								</Button>
								<Button
									variant="outlined"
									size="large"
									startIcon={<MessageCircle />}
									onClick={() => navigate(`/g/${groupId}/messages/recipient`, { replace: true })}
								>
									{t('reveal.ask')}
								</Button>
							</Stack>
						</Box>
					)
				)}
				{phase === 'opening' && animationDone && !match.data && !match.error && <LoadingState minHeight={40} />}
			</Box>
		</Box>
	);
}

/** The name on a linen ribbon banner, with notched ends. */
function NameBanner({ name }: { name: string }) {
	return (
		<Box sx={{ position: 'relative', display: 'inline-block', mb: 3, maxWidth: '100%' }}>
			<Box
				aria-hidden="true"
				sx={{
					position: 'absolute',
					inset: '10px -22px -6px',
					background: '#BFA88C',
					clipPath: 'polygon(0 0, 100% 0, 92% 50%, 100% 100%, 0 100%, 8% 50%)',
				}}
			/>
			<Typography
				component="p"
				sx={{
					position: 'relative',
					px: 4,
					py: 1,
					fontFamily: 'var(--font-display)',
					fontSize: { xs: 30, sm: 34 },
					fontWeight: 460,
					lineHeight: 1.2,
					color: color.onIvory,
					background: `linear-gradient(180deg, #F4E8D8 0%, ${color.ivory} 55%, #DCC7AC 100%)`,
					boxShadow: '0 10px 24px rgba(5,14,14,0.45)',
					overflowWrap: 'anywhere',
				}}
			>
				{name}
			</Typography>
		</Box>
	);
}

/** The unwrapping: the bow unties, the ribbon slips off, the lid lifts and warm light escapes. */
const giftStyles = {
	width: { xs: 260, sm: 300 },
	borderRadius: '24px',
	animation: 'float 5s var(--motion-gentle) infinite',
	// Origins in the gift's own coordinates (viewBox 320×320), so every part moves about its centre.
	'& .gift-bow': { transformBox: 'view-box', transformOrigin: '168px 112px' },
	'& .gift-lid': { transformBox: 'view-box', transformOrigin: '168px 138px' },
	'& .gift-body': { transformBox: 'view-box', transformOrigin: '168px 282px' },
	'& .gift-ribbon': { transformBox: 'fill-box', transformOrigin: 'center top' },
	'&:hover:not(.is-opening) .gift-bow': { animation: 'sway 1.4s ease-in-out infinite' },
	'&.is-opening': { animation: 'none' },
	'&.is-opening .gift-bow': { animation: 'untie 700ms cubic-bezier(0.5,0,0.3,1) forwards' },
	'&.is-opening .gift-ribbon': { animation: 'slipOff 500ms 450ms ease-in forwards' },
	'&.is-opening .gift-lid': { animation: 'liftLid 900ms 850ms cubic-bezier(0.3,0,0.2,1) forwards' },
	'&.is-opening .gift-glow': { animation: 'glowUp 900ms 1050ms ease-out forwards' },
	'&.is-opening .gift-body': { animation: 'sinkAway 600ms 1750ms ease-in forwards' },
	'&.is-opening .gift-shadow': { animation: 'fadeOut 600ms 1750ms ease-in forwards' },
	'@keyframes untie': {
		'0%': { transform: 'none' },
		'35%': { transform: 'scale(1.08) rotate(-5deg)' },
		'100%': { transform: 'translateY(-50px) scale(0.5) rotate(24deg)', opacity: 0 },
	},
	'@keyframes slipOff': { to: { transform: 'scaleY(0)', opacity: 0 } },
	'@keyframes liftLid': {
		'0%': { transform: 'none' },
		'30%': { transform: 'translateY(-14px) rotate(-2deg)' },
		'100%': { transform: 'translate(40px, -150px) rotate(18deg)', opacity: 0 },
	},
	'@keyframes glowUp': { from: { opacity: 0 }, to: { opacity: 1 } },
	'@keyframes sinkAway': { to: { transform: 'translateY(30px) scale(0.92)', opacity: 0 } },
	'@keyframes fadeOut': { to: { opacity: 0 } },
} as const;
