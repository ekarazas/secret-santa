import {
	Box,
	Button,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	Stack,
	TextField,
	Typography,
} from '@mui/material';
import { ArrowRight, Link2, Plus } from 'lucide-react';
import { useEffect, useState, type SubmitEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Flourish, Wordmark } from '../components/Brand';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { MusicToggle } from '../components/MusicToggle';
import { useI18n } from '../i18n';
import { Village } from '../illustrations/Village';
import { forgetGroup, groupIdFromLink, useSessions } from '../lib/session';
import { color, layout } from '../theme/tokens';

export function WelcomePage() {
	const { t } = useI18n();
	const navigate = useNavigate();
	const sessions = useSessions();
	const location = useLocation();
	const [joinOpen, setJoinOpen] = useState(false);

	// Arriving from "Forget this group" or a deleted group: forget it now that its screens are gone.
	const forget = (location.state as { forget?: string } | null)?.forget;
	useEffect(() => {
		if (forget) forgetGroup(forget);
	}, [forget]);
	const current = sessions.current ? sessions.groups[sessions.current] : undefined;
	const year =
		new Date().getMonth() === 11 && new Date().getDate() > 26
			? new Date().getFullYear() + 1
			: new Date().getFullYear();

	return (
		<Box sx={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
			<Box
				component="header"
				sx={{
					display: 'flex',
					justifyContent: 'flex-end',
					px: { xs: 2, sm: 4 },
					pt: 'max(16px, env(safe-area-inset-top))',
					position: 'relative',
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
					position: 'relative',
				}}
			>
				<Box sx={{ animation: 'fadeUp 700ms var(--motion-ease) both' }}>
					<Typography variant="overline" component="p" sx={{ color: color.goldLight, mb: 1.5 }}>
						{t('welcome.eyebrow', { year })}
					</Typography>
					<Typography variant="h1" component="h1" sx={{ mb: 2 }}>
						<Wordmark size="large" />
					</Typography>
					<Flourish />
					<Typography variant="subtitle1" sx={{ mt: 2, maxWidth: 340, mx: 'auto' }}>
						{t('welcome.tagline')}
					</Typography>
				</Box>

				<Box
					sx={{
						width: { xs: 'calc(100% + 48px)', sm: '100%' },
						maxWidth: { xs: layout.wide, md: 820 },
						mt: { xs: 3, sm: 4 },
						mb: { xs: 3, sm: 4 },
						animation: 'fadeIn 1100ms 150ms var(--motion-ease) both',
					}}
				>
					<Village />
				</Box>

				<Stack
					spacing={1.5}
					sx={{ width: '100%', maxWidth: 360, animation: 'fadeUp 700ms 300ms var(--motion-ease) both' }}
				>
					{current && sessions.current ? (
						<>
							<Button
								variant="contained"
								size="large"
								endIcon={<ArrowRight />}
								onClick={() => navigate(`/g/${sessions.current}`)}
							>
								{t('welcome.continueTo', { title: current.title || t('common.appName') })}
							</Button>
							<Button variant="outlined" size="large" onClick={() => navigate('/create')}>
								{t('profile.createAnother')}
							</Button>
							<Button variant="text" startIcon={<Link2 />} onClick={() => setJoinOpen(true)}>
								{t('welcome.join')}
							</Button>
						</>
					) : (
						<>
							{/* Most visitors arrive with an invitation; creating a group is the organizer's path. */}
							<Button variant="contained" size="large" onClick={() => setJoinOpen(true)}>
								{t('welcome.cta')}
							</Button>
							<Button variant="text" startIcon={<Plus />} onClick={() => navigate('/create')}>
								{t('welcome.create')}
							</Button>
						</>
					)}
				</Stack>
			</Box>

			<JoinDialog open={joinOpen} onClose={() => setJoinOpen(false)} />
		</Box>
	);
}

function JoinDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
	const { t } = useI18n();
	const navigate = useNavigate();
	const [value, setValue] = useState('');
	const [error, setError] = useState(false);

	const submit = (event: SubmitEvent) => {
		event.preventDefault();
		const groupId = groupIdFromLink(value);
		if (!groupId) {
			setError(true);
			return;
		}
		// Keep any key in the fragment: a pasted personal link signs the person in.
		const hash = value.includes('#') ? value.slice(value.indexOf('#')) : '';
		const path =
			value.includes(`/g/${groupId}/`) || hash
				? new URL(value, window.location.origin).pathname
				: `/g/${groupId}/join`;
		navigate(`${path}${hash}`, { state: { skipIntro: true } });
	};

	return (
		<Dialog
			open={open}
			onClose={onClose}
			fullWidth
			maxWidth="xs"
			slotProps={{ paper: { component: 'form', onSubmit: submit } as object }}
		>
			<DialogTitle>{t('welcome.joinTitle')}</DialogTitle>
			<DialogContent>
				<Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
					{t('welcome.joinBody')}
				</Typography>
				<TextField
					autoFocus
					label={t('welcome.joinLabel')}
					placeholder="https://…/g/…"
					value={value}
					onChange={(event) => {
						setValue(event.target.value);
						setError(false);
					}}
					error={error}
					helperText={error ? t('welcome.joinInvalid') : ' '}
					slotProps={{ htmlInput: { inputMode: 'url', autoComplete: 'off', spellCheck: false } }}
				/>
			</DialogContent>
			<DialogActions>
				<Button onClick={onClose}>{t('common.cancel')}</Button>
				<Button type="submit" variant="contained" disabled={!value.trim()}>
					{t('common.continue')}
				</Button>
			</DialogActions>
		</Dialog>
	);
}
