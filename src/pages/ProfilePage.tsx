import { Box, Button, ButtonBase, CircularProgress, Stack, Typography } from '@mui/material';
import { Camera, Check, LogOut, Plus, Settings2, Trash2 } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router';
import { RETENTION_DAYS_AFTER_EVENT } from '../../shared/limits';
import { useMe, useUpdateProfile, useUploadImage } from '../api/hooks';
import { LanguageSwitch } from '../components/LanguageSwitch';
import {
	ConfirmDialog,
	CopyLink,
	ErrorState,
	InlineError,
	LoadingState,
	PageHeader,
	PersonAvatar,
	Section,
	useErrorText,
} from '../components/ui';
import { useI18n } from '../i18n';
import { IMAGE_SIZES, prepareImage } from '../lib/images';
import { forgetGroup, links, saveGroupSession, useSessions } from '../lib/session';
import { color, radius } from '../theme/tokens';
import { useGroupContext } from './GroupRoot';

export function ProfilePage() {
	const { groupId, session } = useGroupContext();
	const { t } = useI18n();
	const navigate = useNavigate();
	const describe = useErrorText();
	const sessions = useSessions();
	const me = useMe(groupId);
	const update = useUpdateProfile(groupId);
	const upload = useUploadImage(groupId);
	const fileRef = useRef<HTMLInputElement>(null);
	const [photoError, setPhotoError] = useState<string | null>(null);
	const [forgetOpen, setForgetOpen] = useState(false);

	if (me.isPending) return <LoadingState />;
	if (me.error) return <ErrorState error={me.error} onRetry={() => me.refetch()} />;

	const photo = me.data.profile.photo;
	const busy = upload.isPending || update.isPending;

	const pickPhoto = async (event: ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		event.target.value = '';
		if (!file) return;
		setPhotoError(null);
		try {
			const blob = await prepareImage(file, IMAGE_SIZES.avatar);
			const { imageId } = await upload.mutateAsync(blob);
			await update.mutateAsync({ photo: imageId });
		} catch (error) {
			setPhotoError(error instanceof Error && !('status' in error) ? t('errors.imageRead') : describe(error));
		}
	};

	const otherGroups = Object.entries(sessions.groups).sort(([, a], [, b]) => b.updatedAt - a.updatedAt);

	return (
		<Box>
			<PageHeader title={t('profile.title')} back={`/g/${groupId}`} align="center" />

			<Stack sx={{ alignItems: 'center', mb: 5 }}>
				<ButtonBase
					onClick={() => fileRef.current?.click()}
					disabled={busy}
					aria-label={photo ? t('profile.changePhoto') : t('profile.uploadPhoto')}
					sx={{ borderRadius: '50%', position: 'relative' }}
				>
					<PersonAvatar
						name={me.data.name}
						photo={photo}
						groupId={groupId}
						size={112}
						ring
						sx={{ fontFamily: 'var(--font-display)', fontSize: 40 }}
					/>
					<Box
						sx={{
							position: 'absolute',
							right: 2,
							bottom: 2,
							width: 36,
							height: 36,
							borderRadius: '50%',
							display: 'grid',
							placeItems: 'center',
							backgroundColor: color.terracotta,
							color: color.ivory,
							border: `3px solid ${color.bg}`,
						}}
					>
						{busy ? <CircularProgress size={16} /> : <Camera size={16} />}
					</Box>
				</ButtonBase>
				<input ref={fileRef} type="file" accept="image/*" hidden onChange={pickPhoto} />
				<Typography variant="h3" component="p" sx={{ mt: 2 }}>
					{me.data.name}
				</Typography>
				{photo && (
					<Button
						size="small"
						startIcon={<Trash2 />}
						onClick={() => update.mutate({ photo: null })}
						disabled={busy}
						sx={{ mt: 1, color: color.textSecondary }}
					>
						{t('profile.removePhoto')}
					</Button>
				)}
				{photoError && (
					<Typography variant="body2" sx={{ color: color.terracottaLight, mt: 1 }}>
						{photoError}
					</Typography>
				)}
				<InlineError error={update.error} />
			</Stack>

			<Section title={t('profile.language')}>
				<LanguageSwitch />
			</Section>

			{session?.participantToken && (
				<Section title={t('profile.personalLink')} description={t('profile.personalLinkHint')}>
					<CopyLink
						value={links.personal(groupId, session.participantToken)}
						label={t('profile.personalLink')}
					/>
				</Section>
			)}

			{session?.adminToken && (
				<Section title={t('common.organizer')}>
					<Button
						variant="outlined"
						startIcon={<Settings2 />}
						onClick={() => navigate(`/g/${groupId}/manage`)}
					>
						{t('family.manage')}
					</Button>
				</Section>
			)}

			<Section title={t('profile.groups')}>
				<Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, mb: 2 }}>
					{otherGroups.map(([id, group]) => (
						<li key={id}>
							<ButtonBase
								onClick={() => {
									saveGroupSession(id, {});
									navigate(`/g/${id}`);
								}}
								sx={{
									width: '100%',
									justifyContent: 'space-between',
									py: 1.75,
									px: 0.5,
									borderBottom: `1px solid ${color.line}`,
									borderRadius: `${radius.sm}px`,
									textAlign: 'left',
								}}
							>
								<Typography sx={{ fontWeight: id === groupId ? 500 : 400 }}>
									{group.title || t('common.appName')}
								</Typography>
								{id === groupId && (
									<Typography
										variant="caption"
										sx={{ color: color.gold, display: 'flex', alignItems: 'center', gap: 0.5 }}
									>
										<Check size={14} /> {t('profile.current')}
									</Typography>
								)}
							</ButtonBase>
						</li>
					))}
				</Box>
				<Button variant="text" startIcon={<Plus />} onClick={() => navigate('/create')}>
					{t('profile.createAnother')}
				</Button>
			</Section>

			<Section divider>
				<Button startIcon={<LogOut />} onClick={() => setForgetOpen(true)} sx={{ color: color.textSecondary }}>
					{t('profile.forget')}
				</Button>
				<Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 3 }}>
					{t('profile.about', { days: RETENTION_DAYS_AFTER_EVENT })}
				</Typography>
			</Section>

			<ConfirmDialog
				open={forgetOpen}
				title={t('profile.forgetTitle')}
				body={t('profile.forgetBody')}
				confirmLabel={t('profile.forget')}
				onClose={() => setForgetOpen(false)}
				onConfirm={() => {
					forgetGroup(groupId);
					navigate('/', { replace: true });
				}}
			/>
		</Box>
	);
}
