import { Box, Button, ButtonBase, Typography } from '@mui/material';
import { Check, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { useClaim, useGroup } from '../api/hooks';
import { Flourish } from '../components/Brand';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { ConfirmDialog, ErrorState, LoadingState, PersonAvatar } from '../components/ui';
import { useI18n } from '../i18n';
import { PegSanta } from '../illustrations/Figurines';
import { formatEventDate } from '../lib/format';
import { saveGroupSession } from '../lib/session';
import { color, layout, motion, radius } from '../theme/tokens';
import { useGroupContext } from './GroupRoot';

export function JoinPage() {
	const { groupId, session } = useGroupContext();
	const { t, locale } = useI18n();
	const navigate = useNavigate();
	const [params] = useSearchParams();
	const group = useGroup(groupId);
	const claim = useClaim(groupId);
	const [selected, setSelected] = useState<string | null>(params.get('p'));

	if (session?.participantToken) return <Navigate to={`/g/${groupId}`} replace />;
	if (group.isPending) return <LoadingState minHeight="100dvh" />;
	if (group.error) return <ErrorState error={group.error} onRetry={() => group.refetch()} />;

	const { event, participants } = group.data;
	const person = participants.find((participant) => participant.id === selected && !participant.joined);
	const allJoined = participants.every((participant) => participant.joined);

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
				<LanguageSwitch />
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
								disabled={participant.joined}
								onClick={() => setSelected(participant.id)}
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
									'&.Mui-disabled': { opacity: 0.55, backgroundColor: 'transparent' },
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
				error={claim.error}
			/>
		</Box>
	);
}
