import {
	Box,
	Button,
	ButtonBase,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	Stack,
	Typography,
} from '@mui/material';
import { Check, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router';
import { ApiError } from '../api/client';
import { useClaim, useGroup } from '../api/hooks';
import { Flourish } from '../components/Brand';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { MusicToggle } from '../components/MusicToggle';
import { ConfirmDialog, ErrorState, LoadingState, PersonAvatar } from '../components/ui';
import { useI18n } from '../i18n';
import { PegSanta } from '../illustrations/Figurines';
import { Village } from '../illustrations/Village';
import { formatEventDate } from '../lib/format';
import { clearParticipantToken, saveGroupSession } from '../lib/session';
import { color, layout, motion, radius } from '../theme/tokens';
import { useGroupContext } from './GroupRoot';

export function JoinPage() {
	const { groupId, session } = useGroupContext();
	const { t, locale } = useI18n();
	const navigate = useNavigate();
	const [params] = useSearchParams();
	const group = useGroup(groupId);
	const claim = useClaim(groupId);
	const location = useLocation();
	const [selected, setSelected] = useState<string | null>(params.get('p'));
	// A name someone already picked: explain how to get back in instead of doing nothing.
	const [takenId, setTakenId] = useState<string | null>(null);
	// Someone opening an invite link first sees a welcome with the village and a Start button.
	// Coming from inside the app (pasted link, "Pick my name") goes straight to the names.
	const state = location.state as { skipIntro?: boolean; dropKey?: boolean } | null;
	const [started, setStarted] = useState(() => !!state?.skipIntro);
	// Arriving from "This link no longer works": forget the old key, then pick the name again.
	const dropKey = !!state?.dropKey;
	useEffect(() => {
		if (dropKey) clearParticipantToken(groupId);
	}, [dropKey, groupId]);

	if (session?.participantToken && !dropKey) return <Navigate to={`/g/${groupId}`} replace />;
	if (group.isPending) return <LoadingState minHeight="100dvh" />;
	if (group.error) return <ErrorState error={group.error} onRetry={() => group.refetch()} />;

	const { event, participants } = group.data;
	const person = participants.find((participant) => participant.id === selected);
	// Someone else picked this name while the question was open: say so instead of closing silently.
	const takenMeanwhile = !!person?.joined && !claim.isPending;
	const takenError = takenMeanwhile ? new ApiError(409, 'already_claimed', '') : null;
	const allJoined = participants.every((participant) => participant.joined);
	const taken = participants.find((participant) => participant.id === takenId);
	const organizer = participants.find((participant) => participant.organizer);

	if (!started) {
		return (
			<Box sx={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
				<Box
					sx={{
						display: 'flex',
						justifyContent: 'flex-end',
						px: { xs: 2, sm: 4 },
						pt: 'max(16px, env(safe-area-inset-top))',
					}}
				>
					<Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
						<MusicToggle />
						<LanguageSwitch />
					</Stack>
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
						px: { xs: 3, sm: 4 },
						pb: 'max(32px, env(safe-area-inset-bottom))',
					}}
				>
					<Box sx={{ animation: 'fadeUp 700ms var(--motion-ease) both' }}>
						<Typography variant="overline" component="p" sx={{ color: color.goldLight, mb: 1.5 }}>
							{formatEventDate(event, locale)}
						</Typography>
						<Typography variant="h1" component="h1" sx={{ mb: 2 }}>
							{t('join.invited')}
						</Typography>
						<Flourish />
						<Typography variant="subtitle1" sx={{ mt: 2, maxWidth: 380, mx: 'auto' }}>
							{t('join.invitedBody', { title: event.title })}
						</Typography>
					</Box>
					<Box
						sx={{
							width: { xs: 'calc(100% + 48px)', sm: '100%' },
							maxWidth: { xs: layout.wide, md: 820 },
							my: { xs: 3, sm: 4 },
							animation: 'fadeIn 1100ms 150ms var(--motion-ease) both',
						}}
					>
						<Village />
					</Box>
					<Button
						variant="contained"
						size="large"
						onClick={() => setStarted(true)}
						sx={{ width: '100%', maxWidth: 360, animation: 'fadeUp 700ms 300ms var(--motion-ease) both' }}
					>
						{t('join.start')}
					</Button>
				</Box>
			</Box>
		);
	}

	const confirm = () => {
		if (!person) return;
		claim.mutate(person.id, {
			onSuccess: ({ token }) => {
				saveGroupSession(groupId, { title: event.title, participantToken: token });
				navigate(`/g/${groupId}`, { replace: true });
			},
			onError: () => void group.refetch(),
		});
	};

	return (
		<Box sx={{ minHeight: '100dvh', pb: 6 }}>
			<Box
				sx={{
					display: 'flex',
					justifyContent: 'flex-end',
					px: { xs: 2, sm: 3 },
					pt: 'max(16px, env(safe-area-inset-top))',
				}}
			>
				<Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
					<MusicToggle />
					<LanguageSwitch />
				</Stack>
			</Box>
			<Box component="main" sx={{ maxWidth: layout.content - 160, mx: 'auto', px: { xs: 2.5, sm: 3 } }}>
				<Box sx={{ textAlign: 'center', mb: 4, animation: 'fadeUp 600ms var(--motion-ease) both' }}>
					<Box sx={{ width: 84, mx: 'auto', mb: 2, animation: 'float 6s var(--motion-gentle) infinite' }}>
						<PegSanta />
					</Box>
					<Typography variant="overline" component="p" sx={{ color: color.goldLight }}>
						{formatEventDate(event, locale)}
					</Typography>
					<Typography variant="h2" component="h1" sx={{ my: 1 }}>
						{event.title}
					</Typography>
					<Flourish width={110} />
					<Typography variant="h3" component="h2" sx={{ mt: 4, fontSize: '1.5rem' }}>
						{t('join.title')}
					</Typography>
					<Typography color="text.secondary" sx={{ mt: 0.5 }}>
						{t('join.subtitle', { title: event.title })}
					</Typography>
				</Box>

				<Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
					{participants.map((participant) => (
						<li key={participant.id}>
							<ButtonBase
								onClick={() =>
									participant.joined ? setTakenId(participant.id) : setSelected(participant.id)
								}
								sx={{
									width: '100%',
									display: 'flex',
									alignItems: 'center',
									gap: 2,
									px: 2,
									py: 1.5,
									mb: 1,
									borderRadius: `${radius.lg}px`,
									border: `1px solid ${color.line}`,
									backgroundColor: color.bgRaised,
									textAlign: 'left',
									transition: `background-color ${motion.base} ${motion.ease}, transform ${motion.fast} ${motion.ease}`,
									'&:hover': { backgroundColor: color.surfaceHigh },
									'&:active': { transform: 'scale(0.99)' },
									...(participant.joined && {
										opacity: 0.6,
										backgroundColor: 'transparent',
										'&:hover': { opacity: 0.8 },
									}),
								}}
							>
								<PersonAvatar
									name={participant.name}
									photo={participant.photo}
									groupId={groupId}
									size={44}
								/>
								<Typography sx={{ flex: 1, fontWeight: 500 }}>{participant.name}</Typography>
								{participant.joined ? (
									<Typography
										variant="caption"
										color="text.secondary"
										sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}
									>
										<Check size={14} /> {t('join.joined')}
									</Typography>
								) : (
									<ChevronRight size={20} color={color.textSecondary} />
								)}
							</ButtonBase>
						</li>
					))}
				</Box>

				{allJoined && (
					<Typography variant="body2" color="text.secondary" sx={{ mt: 3, textAlign: 'center' }}>
						{t('join.allJoined')}
					</Typography>
				)}
				{session?.adminToken && (
					<Box sx={{ textAlign: 'center', mt: 4 }}>
						<Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
							{t('join.organizerOnly')}
						</Typography>
						<Button variant="outlined" onClick={() => navigate(`/g/${groupId}/manage`)}>
							{t('join.manage')}
						</Button>
					</Box>
				)}
			</Box>

			<ConfirmDialog
				open={!!person}
				title={person ? t('join.confirmTitle', { name: person.name }) : ''}
				body={t('join.confirmBody')}
				confirmLabel={t('join.confirm')}
				onConfirm={confirm}
				onClose={() => {
					setSelected(null);
					claim.reset();
				}}
				busy={claim.isPending}
				error={claim.error ?? takenError}
				confirmDisabled={takenMeanwhile}
			/>

			<Dialog open={!!taken} onClose={() => setTakenId(null)} fullWidth maxWidth="xs">
				<DialogTitle>{taken ? t('join.takenTitle', { name: taken.name }) : ''}</DialogTitle>
				<DialogContent>
					<Typography color="text.secondary">{t('join.takenBody')}</Typography>
					{organizer && (
						<Typography sx={{ mt: 2, fontWeight: 500 }}>
							{t('join.takenOrganizer', { name: organizer.name })}
						</Typography>
					)}
				</DialogContent>
				<DialogActions>
					<Button variant="contained" onClick={() => setTakenId(null)}>
						{t('join.gotIt')}
					</Button>
				</DialogActions>
			</Dialog>
		</Box>
	);
}
