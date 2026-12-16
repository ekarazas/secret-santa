import {
	Alert,
	Box,
	Button,
	ButtonBase,
	Checkbox,
	CircularProgress,
	FormControlLabel,
	IconButton,
	ListItemIcon,
	Menu,
	MenuItem,
	Stack,
	Typography,
} from '@mui/material';
import {
	ArrowLeft,
	Camera,
	Copy,
	Mail,
	MoreHorizontal,
	Pencil,
	RotateCcw,
	Share2,
	Sparkles,
	Trash2,
} from 'lucide-react';
import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import type { AdminGroupResponse, AdminParticipant } from '../../shared/types';
import { useAdmin, useAdminActions } from '../api/hooks';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { MusicToggle } from '../components/MusicToggle';
import {
	EventFields,
	eventFormFrom,
	eventInputFrom,
	PeopleEditor,
	peopleProblem,
	RulesEditor,
	setupFrom,
	useDrawPossible,
	validateEvent,
	type EventForm,
	type PersonDraft,
	type RulePair,
} from '../components/setup';
import { useToast } from '../components/Toast';
import {
	ConfirmDialog,
	CopyLink,
	EmptyState,
	ErrorState,
	InlineError,
	LoadingState,
	PersonAvatar,
	Section,
	StatusDot,
	Surface,
	useErrorText,
} from '../components/ui';
import { addressName, useI18n } from '../i18n';
import { OrnamentIllustration, SnowGlobe, WoodenReindeer } from '../illustrations/Figurines';
import { formatShortDate } from '../lib/format';
import { IMAGE_SIZES, prepareImage } from '../lib/images';
import { leaveAndForgetGroup, links } from '../lib/session';
import { color, layout } from '../theme/tokens';
import { useGroupContext } from './GroupRoot';

export function ManagePage() {
	const { groupId, session } = useGroupContext();
	const { t } = useI18n();
	const navigate = useNavigate();
	const admin = useAdmin(groupId);

	return (
		<Box sx={{ minHeight: '100dvh' }}>
			<Box
				component="header"
				sx={{
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					px: { xs: 1.5, sm: 3 },
					pt: 'max(12px, env(safe-area-inset-top))',
				}}
			>
				<IconButton
					aria-label={t('common.back')}
					onClick={() => navigate(session?.participantToken ? `/g/${groupId}` : '/')}
				>
					<ArrowLeft />
				</IconButton>
				<Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
					<MusicToggle />
					<LanguageSwitch />
				</Stack>
			</Box>
			<Box component="main" sx={{ maxWidth: layout.content - 80, mx: 'auto', px: { xs: 2.5, sm: 3 }, pb: 10 }}>
				<Box sx={{ textAlign: 'center', mb: 5 }}>
					<Box sx={{ width: 140, mx: 'auto', mb: -0.5 }}>
						<WoodenReindeer peek />
					</Box>
					<Box sx={{ height: 1, backgroundColor: color.lineGold, mb: 3 }} />
					<Typography variant="h2" component="h1">
						{t('manage.title')}
					</Typography>
					<Typography color="text.secondary" sx={{ mt: 1 }}>
						{admin.data ? `${admin.data.event.title} · ` : ''}
						{t('manage.subtitle')}
					</Typography>
				</Box>

				{!session?.adminToken ? (
					<EmptyState
						illustration={<OrnamentIllustration />}
						title={t('linkInvalid.title')}
						body={t('manage.noAccess')}
					/>
				) : admin.isPending ? (
					<LoadingState />
				) : admin.error ? (
					<ErrorState error={admin.error} onRetry={() => admin.refetch()} />
				) : (
					<ManageContent data={admin.data} />
				)}
			</Box>
		</Box>
	);
}

function ManageContent({ data }: { data: AdminGroupResponse }) {
	const { groupId, session } = useGroupContext();
	const { t, locale } = useI18n();
	const navigate = useNavigate();
	const location = useLocation();
	const toast = useToast();
	const actions = useAdminActions(groupId);
	const [confirm, setConfirm] = useState<'draw' | 'reset' | 'delete' | null>(null);
	const [resetChecked, setResetChecked] = useState(false);
	const [justDrawn, setJustDrawn] = useState(false);

	const participants = data.participants;
	const joined = participants.filter((participant) => participant.joined).length;
	const wishlists = participants.filter((participant) => participant.hasWishlist).length;
	const notJoined = participants.length - joined;
	const created = (location.state as { created?: boolean } | null)?.created;

	return (
		<>
			{created && !data.drawn && (
				<Alert severity="success" icon={<Sparkles size={20} />} sx={{ mb: 4 }}>
					{t('family.inviteHint')}
				</Alert>
			)}

			{data.drawn ? (
				<Surface sx={{ textAlign: 'center', mb: 5, py: 4 }}>
					<Box
						sx={{
							width: 150,
							mx: 'auto',
							mb: 2,
							animation: justDrawn ? 'fadeUp 800ms var(--motion-ease) both' : undefined,
						}}
					>
						<SnowGlobe />
					</Box>
					<Typography variant="h2" component="h2" sx={{ mb: 1 }}>
						{t('manage.drawnTitle')}
					</Typography>
					<Typography color="text.secondary" sx={{ maxWidth: 360, mx: 'auto' }}>
						{t('manage.drawnBody')}
					</Typography>
					{data.drawnAt && (
						<Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
							{t('manage.drawnAt', { date: formatShortDate(data.drawnAt, locale) })}
						</Typography>
					)}
					{session?.participantToken && (
						<Button
							variant="contained"
							size="large"
							sx={{ mt: 3 }}
							onClick={() => navigate(`/g/${groupId}/reveal`)}
						>
							{t('manage.goToMatch')}
						</Button>
					)}
				</Surface>
			) : (
				<Section title={t('manage.ready')}>
					<Stack spacing={1.5} sx={{ mb: 3 }}>
						<Readiness
							label={t('manage.readyJoined', { joined, total: participants.length })}
							value={joined / participants.length}
						/>
						<Readiness
							label={t('manage.readyWishlists', { count: wishlists, total: participants.length })}
							value={wishlists / participants.length}
						/>
					</Stack>
					<Button
						variant="contained"
						size="large"
						fullWidth
						startIcon={<Sparkles />}
						onClick={() => setConfirm('draw')}
					>
						{t('manage.draw')}
					</Button>
				</Section>
			)}

			<Section title={t('family.inviteTitle')} description={t('family.inviteHint')}>
				<CopyLink value={links.invite(groupId)} label={t('family.inviteTitle')} />
			</Section>

			<Section title={t('manage.people')}>
				{data.drawn ? (
					<>
						<Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
							{t('manage.peopleLocked')}
						</Typography>
						<ParticipantList participants={participants} title={data.event.title} />
					</>
				) : (
					<SetupEditor
						// Start over from the saved state whenever it changes on the server.
						key={JSON.stringify([
							participants.map((p) => [p.id, p.name, p.joined]),
							data.exclusions,
							data.previous,
						])}
						data={data}
					/>
				)}
			</Section>

			<DetailsEditor data={data} />

			<Section title={t('manage.organizerLink')} description={t('manage.organizerLinkHint')}>
				{session?.adminToken && (
					<CopyLink value={links.organizer(groupId, session.adminToken)} label={t('manage.organizerLink')} />
				)}
			</Section>

			<Section title={t('manage.danger')} divider>
				<Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
					{data.drawn && (
						<Button variant="outlined" startIcon={<RotateCcw />} onClick={() => setConfirm('reset')}>
							{t('manage.resetDraw')}
						</Button>
					)}
					<Button
						variant="outlined"
						startIcon={<Trash2 />}
						onClick={() => setConfirm('delete')}
						sx={{ color: color.terracottaLight }}
					>
						{t('manage.deleteGroup')}
					</Button>
				</Stack>
			</Section>

			<ConfirmDialog
				open={confirm === 'draw'}
				title={t('manage.drawTitle')}
				body={t('manage.drawBody')}
				confirmLabel={t('manage.draw')}
				busy={actions.draw.isPending}
				error={actions.draw.error}
				onClose={() => {
					setConfirm(null);
					actions.draw.reset();
				}}
				onConfirm={() =>
					actions.draw.mutate(undefined, {
						onSuccess: () => {
							setConfirm(null);
							setJustDrawn(true);
							window.scrollTo({ top: 0, behavior: 'smooth' });
						},
					})
				}
			>
				{notJoined > 0 && (
					<Alert severity="info" sx={{ mt: 2 }}>
						{t('manage.notAllJoined', { count: notJoined })}
					</Alert>
				)}
			</ConfirmDialog>

			<ConfirmDialog
				open={confirm === 'reset'}
				title={t('manage.resetDrawTitle')}
				body={t('manage.resetDrawBody')}
				confirmLabel={t('manage.resetDraw')}
				destructive
				confirmDisabled={!resetChecked}
				busy={actions.resetDraw.isPending}
				error={actions.resetDraw.error}
				onClose={() => {
					setConfirm(null);
					setResetChecked(false);
				}}
				onConfirm={() =>
					actions.resetDraw.mutate(undefined, {
						onSuccess: () => {
							setConfirm(null);
							setResetChecked(false);
							toast(t('manage.resetDrawDone'));
						},
					})
				}
			>
				<FormControlLabel
					sx={{ mt: 2 }}
					control={
						<Checkbox checked={resetChecked} onChange={(event) => setResetChecked(event.target.checked)} />
					}
					label={t('manage.resetDrawConfirm')}
				/>
			</ConfirmDialog>

			<ConfirmDialog
				open={confirm === 'delete'}
				title={t('manage.deleteTitle', { title: data.event.title })}
				body={t('manage.deleteBody')}
				confirmLabel={t('manage.deleteGroup')}
				destructive
				busy={actions.deleteGroup.isPending}
				error={actions.deleteGroup.error}
				onClose={() => setConfirm(null)}
				onConfirm={() =>
					actions.deleteGroup.mutate(undefined, {
						onSuccess: () => {
							leaveAndForgetGroup(groupId, navigate);
						},
					})
				}
			/>
		</>
	);
}

function Readiness({ label, value }: { label: string; value: number }) {
	return (
		<Box>
			<Typography variant="body2" sx={{ mb: 0.75 }}>
				{label}
			</Typography>
			<Box sx={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(240,220,196,0.1)', overflow: 'hidden' }}>
				<Box
					sx={{
						height: '100%',
						width: `${Math.round(value * 100)}%`,
						backgroundColor: color.terracottaLight,
						borderRadius: 2,
						transition: 'width 600ms ease',
					}}
				/>
			</Box>
		</Box>
	);
}

/** People and rules, editable until names are drawn. */
function SetupEditor({ data }: { data: AdminGroupResponse }) {
	const { groupId } = useGroupContext();
	const { t, tDynamic } = useI18n();
	const toast = useToast();
	const { updateSetup } = useAdminActions(groupId);

	const initial = useMemo(() => {
		const people: PersonDraft[] = data.participants.map((participant) => ({
			key: participant.id,
			id: participant.id,
			name: participant.name,
			photo: participant.photo,
			tag: participant.joined ? t('family.joined') : undefined,
		}));
		return { people, exclusions: data.exclusions as RulePair[], previous: data.previous as RulePair[] };
	}, [data, t]);

	const [people, setPeople] = useState(initial.people);
	const [rules, setRules] = useState({ exclusions: initial.exclusions, previous: initial.previous });
	const [editing, setEditing] = useState(false);

	const setup = useMemo(() => setupFrom(people, rules.exclusions, rules.previous), [people, rules]);
	const possible = useDrawPossible(setup);
	const problem = peopleProblem(people);
	const changed =
		JSON.stringify(setup) !== JSON.stringify(setupFrom(initial.people, initial.exclusions, initial.previous));

	return (
		<Box>
			<ParticipantList participants={data.participants} title={data.event.title} />
			{!editing ? (
				<Button variant="text" startIcon={<Pencil />} onClick={() => setEditing(true)} sx={{ mt: 2 }}>
					{t('manage.editSetup')}
				</Button>
			) : (
				<Box sx={{ mt: 4 }}>
					<Typography
						variant="overline"
						component="h3"
						sx={{ color: color.goldLight, display: 'block', mb: 1 }}
					>
						{t('manage.editSetup')}
					</Typography>
					<PeopleEditor people={people} onChange={setPeople} groupId={groupId} />
					<Box sx={{ mt: 3 }}>
						<RulesEditor
							people={people}
							exclusions={rules.exclusions}
							previous={rules.previous}
							onChange={setRules}
						/>
					</Box>
					{!possible && (
						<Alert severity="warning" sx={{ mt: 2 }}>
							{t('create.impossible')}
						</Alert>
					)}
					{changed && problem && (
						<Typography role="alert" variant="body2" sx={{ color: color.terracottaLight, mt: 2 }}>
							{tDynamic(problem, '')}
						</Typography>
					)}
					<InlineError error={updateSetup.error} />
					{changed && (
						<Button
							variant="contained"
							color="secondary"
							sx={{ mt: 2 }}
							disabled={!!problem || !possible || updateSetup.isPending}
							onClick={() => updateSetup.mutate(setup, { onSuccess: () => toast(t('common.saved')) })}
						>
							{updateSetup.isPending ? <CircularProgress size={20} /> : t('manage.saveSetup')}
						</Button>
					)}
				</Box>
			)}
		</Box>
	);
}

/** Per-person invitations and link resets. */
function ParticipantList({ participants, title }: { participants: AdminParticipant[]; title: string }) {
	const { groupId } = useGroupContext();
	const { t, locale } = useI18n();
	const toast = useToast();
	const { resetLink, setPhoto, removePhoto } = useAdminActions(groupId);
	const describe = useErrorText();
	const [menu, setMenu] = useState<{ anchor: HTMLElement; person: AdminParticipant } | null>(null);
	// The organizer can add photos for anyone, e.g. grandparents who won't upload their own.
	const fileRef = useRef<HTMLInputElement>(null);
	const [photoFor, setPhotoFor] = useState<AdminParticipant | null>(null);
	const pickPhoto = (person: AdminParticipant) => {
		setPhotoFor(person);
		fileRef.current?.click();
	};
	const onPhotoChosen = async (event: ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		event.target.value = '';
		if (!file || !photoFor) return;
		try {
			const image = await prepareImage(file, IMAGE_SIZES.avatar);
			await setPhoto.mutateAsync({ participantId: photoFor.id, image });
			toast(t('manage.photoSaved'));
		} catch (error) {
			toast(error instanceof Error && !('status' in error) ? t('errors.imageRead') : describe(error));
		}
	};
	const [resetting, setResetting] = useState<AdminParticipant | null>(null);
	const canShare = typeof navigator !== 'undefined' && 'share' in navigator;

	const inviteText = (person: AdminParticipant) =>
		t('manage.inviteBody', {
			name: addressName(person.name, locale),
			title,
			link: links.invite(groupId, person.id),
		});

	return (
		<>
			<Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
				{participants.map((person) => (
					<Box
						component="li"
						key={person.id}
						sx={{
							display: 'flex',
							alignItems: 'center',
							gap: 2,
							py: 1.25,
							borderBottom: `1px solid ${color.line}`,
						}}
					>
						<ButtonBase
							onClick={() => pickPhoto(person)}
							disabled={setPhoto.isPending}
							aria-label={`${person.photo ? t('manage.changePhoto') : t('manage.addPhoto')}: ${person.name}`}
							sx={{ borderRadius: '50%', position: 'relative', flexShrink: 0 }}
						>
							<PersonAvatar name={person.name} photo={person.photo} groupId={groupId} size={44} />
							<Box
								component="span"
								aria-hidden="true"
								sx={{
									position: 'absolute',
									right: -4,
									bottom: -4,
									width: 20,
									height: 20,
									borderRadius: '50%',
									display: 'grid',
									placeItems: 'center',
									backgroundColor: color.action,
									color: color.ivory,
									border: `2px solid ${color.bg}`,
								}}
							>
								{setPhoto.isPending && photoFor?.id === person.id ? (
									<CircularProgress size={10} />
								) : (
									<Camera size={11} />
								)}
							</Box>
						</ButtonBase>
						<Box sx={{ flex: 1, minWidth: 0 }}>
							<Typography sx={{ fontWeight: 500 }} noWrap>
								{person.name}
							</Typography>
							<Stack direction="row" spacing={2}>
								<StatusDot tone={person.joined ? 'done' : 'waiting'}>
									{person.joined ? t('family.joined') : t('family.invited')}
								</StatusDot>
								{person.joined && (
									<StatusDot tone={person.hasWishlist ? 'done' : 'waiting'}>
										{person.hasWishlist ? t('family.wishlistReady') : t('family.wishlistMissing')}
									</StatusDot>
								)}
							</Stack>
						</Box>
						<IconButton
							aria-label={`${t('manage.invite')}: ${person.name}`}
							onClick={(event) => setMenu({ anchor: event.currentTarget, person })}
						>
							<MoreHorizontal />
						</IconButton>
					</Box>
				))}
			</Box>

			<input ref={fileRef} type="file" accept="image/*" hidden onChange={onPhotoChosen} />
			<Menu
				anchorEl={menu?.anchor}
				open={!!menu}
				onClose={() => setMenu(null)}
				anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
				transformOrigin={{ vertical: 'top', horizontal: 'right' }}
			>
				{menu && [
					<MenuItem
						key="copy"
						onClick={async () => {
							await navigator.clipboard
								.writeText(links.invite(groupId, menu.person.id))
								.catch(() => undefined);
							toast(t('common.copied'));
							setMenu(null);
						}}
					>
						<ListItemIcon>
							<Copy />
						</ListItemIcon>
						{t('manage.inviteCopy')}
					</MenuItem>,
					<MenuItem
						key="email"
						component="a"
						href={`mailto:?subject=${encodeURIComponent(t('manage.inviteSubject', { title }))}&body=${encodeURIComponent(inviteText(menu.person))}`}
						onClick={() => setMenu(null)}
					>
						<ListItemIcon>
							<Mail />
						</ListItemIcon>
						{t('manage.inviteEmail')}
					</MenuItem>,
					canShare && (
						<MenuItem
							key="share"
							onClick={() => {
								navigator.share({ title, text: inviteText(menu.person) }).catch(() => undefined);
								setMenu(null);
							}}
						>
							<ListItemIcon>
								<Share2 />
							</ListItemIcon>
							{t('manage.inviteShare')}
						</MenuItem>
					),
					<MenuItem
						key="photo"
						onClick={() => {
							pickPhoto(menu.person);
							setMenu(null);
						}}
					>
						<ListItemIcon>
							<Camera />
						</ListItemIcon>
						{menu.person.photo ? t('manage.changePhoto') : t('manage.addPhoto')}
					</MenuItem>,
					menu.person.photo && (
						<MenuItem
							key="removePhoto"
							onClick={() => {
								removePhoto.mutate(menu.person.id);
								setMenu(null);
							}}
						>
							<ListItemIcon>
								<Trash2 />
							</ListItemIcon>
							{t('manage.removePhoto')}
						</MenuItem>
					),
					menu.person.joined && (
						<MenuItem
							key="reset"
							onClick={() => {
								setResetting(menu.person);
								setMenu(null);
							}}
						>
							<ListItemIcon>
								<RotateCcw />
							</ListItemIcon>
							{t('manage.resetLink', { name: menu.person.name })}
						</MenuItem>
					),
				]}
			</Menu>

			<ConfirmDialog
				open={!!resetting}
				title={resetting ? t('manage.resetLinkTitle', { name: resetting.name }) : ''}
				body={t('manage.resetLinkBody')}
				confirmLabel={t('manage.resetLinkConfirm')}
				busy={resetLink.isPending}
				error={resetLink.error}
				onClose={() => setResetting(null)}
				onConfirm={() =>
					resetting &&
					resetLink.mutate(resetting.id, {
						onSuccess: () => {
							toast(t('manage.resetLinkDone', { name: resetting.name }));
							setResetting(null);
						},
					})
				}
			/>
		</>
	);
}

/** Name, date, budget and currency: editable at any time. */
function DetailsEditor({ data }: { data: AdminGroupResponse }) {
	const { groupId } = useGroupContext();
	const { t } = useI18n();
	const toast = useToast();
	const { updateEvent } = useAdminActions(groupId);
	const [form, setForm] = useState<EventForm>(() => eventFormFrom(data.event));
	const [submitted, setSubmitted] = useState(false);
	const changed = JSON.stringify(eventInputFrom(form)) !== JSON.stringify(eventInputFrom(eventFormFrom(data.event)));
	const errors = submitted ? validateEvent(form) : {};

	return (
		<Section title={t('manage.details')} divider>
			<EventFields value={form} onChange={setForm} errors={errors} />
			<InlineError error={updateEvent.error} />
			{changed && (
				<Button
					variant="contained"
					color="secondary"
					sx={{ mt: 2 }}
					disabled={updateEvent.isPending}
					onClick={() => {
						setSubmitted(true);
						if (Object.keys(validateEvent(form)).length) return;
						updateEvent.mutate(eventInputFrom(form), { onSuccess: () => toast(t('common.saved')) });
					}}
				>
					{updateEvent.isPending ? <CircularProgress size={20} /> : t('manage.saveDetails')}
				</Button>
			)}
		</Section>
	);
}
