import {
	Box,
	Button,
	CircularProgress,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	IconButton,
	Stack,
	TextField,
	Typography,
	useMediaQuery,
	useTheme,
} from '@mui/material';
import { ImagePlus, Lock, Plus, Trash2 } from 'lucide-react';
import { useRef, useState, type ChangeEvent, type SubmitEvent } from 'react';
import { LIMITS, type Currency } from '../../shared/limits';
import { wishItemSchema, type WishItem } from '../../shared/schemas';
import { useGroup, useMe, useUpdateProfile, useUploadImage } from '../api/hooks';
import { useToast } from '../components/Toast';
import {
	ConfirmDialog,
	EmptyState,
	ErrorState,
	InlineError,
	LoadingState,
	PageHeader,
	Section,
	useErrorText,
} from '../components/ui';
import { WishCard, WishGrid, WishPhoto } from '../components/WishCard';
import { useI18n } from '../i18n';
import { PegSanta } from '../illustrations/Figurines';
import { IMAGE_SIZES, prepareImage } from '../lib/images';
import { color, radius } from '../theme/tokens';
import { useGroupContext } from './GroupRoot';

export function WishlistPage() {
	const { groupId } = useGroupContext();
	const { t } = useI18n();
	const toast = useToast();
	const me = useMe(groupId);
	const group = useGroup(groupId);
	const update = useUpdateProfile(groupId);
	const [editing, setEditing] = useState<WishItem | 'new' | null>(null);

	if (me.isPending || group.isPending) return <LoadingState />;
	if (me.error || group.error) return <ErrorState error={me.error ?? group.error} onRetry={() => me.refetch()} />;

	const wishlist = me.data.profile.wishlist;
	const items = wishlist.items;
	const currency = group.data.event.currency;
	const full = items.length >= LIMITS.wishlistItems;

	const saveItems = (next: WishItem[]) => update.mutateAsync({ wishlist: { ...wishlist, items: next } });

	return (
		<Box>
			<PageHeader
				title={t('wishlist.title')}
				subtitle={items.length ? t('wishlist.count', { count: items.length }) : undefined}
				action={
					!full && items.length > 0 ? (
						<Button
							variant="contained"
							startIcon={<Plus />}
							onClick={() => setEditing('new')}
							sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
						>
							{t('wishlist.add')}
						</Button>
					) : undefined
				}
			/>
			<Typography
				color="text.secondary"
				sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mt: -1.5, mb: 3, maxWidth: 560 }}
			>
				<Lock size={18} color={color.goldLight} style={{ flexShrink: 0, marginTop: 3 }} />
				{t('wishlist.intro')}
			</Typography>

			{items.length === 0 ? (
				<EmptyState
					illustration={<PegSanta />}
					title={t('wishlist.empty')}
					body={t('wishlist.emptyHint')}
					action={
						<Button variant="contained" startIcon={<Plus />} onClick={() => setEditing('new')}>
							{t('wishlist.add')}
						</Button>
					}
				/>
			) : (
				<Box sx={{ mb: 5 }}>
					<WishGrid>
						{items.map((item) => (
							<WishCard
								key={item.id}
								groupId={groupId}
								item={item}
								currency={currency}
								onOpen={() => setEditing(item)}
							/>
						))}
						{!full && (
							<Button
								variant="outlined"
								onClick={() => setEditing('new')}
								sx={{
									display: { xs: 'flex', sm: 'none' },
									flexDirection: 'column',
									gap: 1,
									height: 'auto',
									minHeight: 200,
									borderRadius: `${radius.lg}px`,
									borderStyle: 'dashed',
									color: color.textSecondary,
								}}
							>
								<Plus />
								{t('wishlist.add')}
							</Button>
						)}
					</WishGrid>
				</Box>
			)}

			<Preferences
				value={wishlist.preferences}
				onSave={(preferences) =>
					update
						.mutateAsync({ wishlist: { ...wishlist, preferences } })
						.then(() => toast(t('wishlist.saved')))
				}
				busy={update.isPending}
			/>

			{editing && (
				<WishDialog
					groupId={groupId}
					currency={currency}
					item={editing === 'new' ? null : editing}
					onClose={() => setEditing(null)}
					onSave={async (item) => {
						const next =
							editing === 'new'
								? [...items, item]
								: items.map((existing) => (existing.id === item.id ? item : existing));
						await saveItems(next);
						toast(t('wishlist.saved'));
						setEditing(null);
					}}
					onDelete={
						editing === 'new'
							? undefined
							: async () => {
									await saveItems(items.filter((existing) => existing.id !== editing.id));
									setEditing(null);
								}
					}
				/>
			)}
		</Box>
	);
}

function Preferences({
	value,
	onSave,
	busy,
}: {
	value: string;
	onSave: (value: string) => Promise<unknown>;
	busy: boolean;
}) {
	const { t } = useI18n();
	const [draft, setDraft] = useState(value);
	const [error, setError] = useState<unknown>(null);
	const changed = draft.trim() !== value.trim();
	return (
		<Section title={t('wishlist.preferences')} description={t('wishlist.preferencesHint')} divider>
			<TextField
				multiline
				minRows={3}
				value={draft}
				onChange={(event) => setDraft(event.target.value)}
				placeholder={t('wishlist.preferencesPlaceholder')}
				slotProps={{
					htmlInput: { maxLength: LIMITS.preferencesLength, 'aria-label': t('wishlist.preferences') },
				}}
			/>
			<InlineError error={error} />
			{changed && (
				<Button
					variant="contained"
					color="secondary"
					disabled={busy}
					sx={{ mt: 2 }}
					onClick={() => onSave(draft).then(() => setError(null), setError)}
				>
					{busy ? <CircularProgress size={20} /> : t('common.save')}
				</Button>
			)}
		</Section>
	);
}

interface WishDialogProps {
	groupId: string;
	currency: Currency;
	item: WishItem | null;
	onClose: () => void;
	onSave: (item: WishItem) => Promise<void>;
	onDelete?: () => Promise<void>;
}

function WishDialog({ groupId, currency, item, onClose, onSave, onDelete }: WishDialogProps) {
	const { t, tDynamic } = useI18n();
	const describe = useErrorText();
	const theme = useTheme();
	const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
	const upload = useUploadImage(groupId);
	const fileRef = useRef<HTMLInputElement>(null);

	const [title, setTitle] = useState(item?.title ?? '');
	const [link, setLink] = useState(item?.link ?? '');
	const [price, setPrice] = useState(item?.price != null ? String(item.price).replace('.', ',') : '');
	const [variations, setVariations] = useState(item?.variations ?? '');
	const [note, setNote] = useState(item?.note ?? '');
	const [imageId, setImageId] = useState<string | null>(item?.imageId ?? null);
	const [errors, setErrors] = useState<Record<string, string>>({});
	const [saving, setSaving] = useState(false);
	const [saveError, setSaveError] = useState<unknown>(null);
	const [confirmDelete, setConfirmDelete] = useState(false);
	const [imageError, setImageError] = useState<string | null>(null);

	const pickImage = async (event: ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		event.target.value = '';
		if (!file) return;
		setImageError(null);
		try {
			const blob = await prepareImage(file, IMAGE_SIZES.product);
			const { imageId: uploaded } = await upload.mutateAsync(blob);
			setImageId(uploaded);
		} catch (error) {
			setImageError(error instanceof Error && !('status' in error) ? t('errors.imageRead') : describe(error));
		}
	};

	const submit = async (event: SubmitEvent) => {
		event.preventDefault();
		const priceValue = price.trim() === '' ? null : Number(price.replace(',', '.'));
		const nextErrors: Record<string, string> = {};
		if (
			price.trim() &&
			(!/^\d{1,7}([.,]\d{1,2})?$/.test(price.trim()) || priceValue === null || Number.isNaN(priceValue))
		) {
			nextErrors.price = 'validation.price';
		}
		const parsed = wishItemSchema.safeParse({
			id: item?.id ?? crypto.randomUUID().replace(/-/g, '').slice(0, 16),
			title,
			link: link.trim() && !/^https?:\/\//i.test(link.trim()) ? `https://${link.trim()}` : link,
			price: nextErrors.price ? null : priceValue,
			imageId,
			variations,
			note,
		});
		if (!parsed.success) {
			for (const issue of parsed.error.issues) nextErrors[String(issue.path[0])] ??= issue.message;
		}
		setErrors(nextErrors);
		if (Object.keys(nextErrors).length || !parsed.success) return;
		setSaving(true);
		setSaveError(null);
		try {
			await onSave(parsed.data);
		} catch (error) {
			setSaveError(error);
		} finally {
			setSaving(false);
		}
	};

	const fieldError = (name: string) => (errors[name] ? tDynamic(errors[name], t('validation.invalid')) : undefined);

	return (
		<Dialog
			open
			onClose={saving ? undefined : onClose}
			fullScreen={fullScreen}
			fullWidth
			maxWidth="sm"
			slotProps={{
				paper: {
					component: 'form',
					onSubmit: submit,
					noValidate: true,
					sx: fullScreen ? { borderRadius: 0, border: 0 } : undefined,
				} as object,
			}}
		>
			<DialogTitle>{item ? t('wishlist.editWish') : t('wishlist.newWish')}</DialogTitle>
			<DialogContent>
				<Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} sx={{ pt: 1 }}>
					<Box sx={{ width: { xs: '100%', sm: 180 }, flexShrink: 0 }}>
						<Box
							sx={{
								position: 'relative',
								borderRadius: `${radius.lg}px`,
								overflow: 'hidden',
								border: `1px solid ${color.line}`,
								maxWidth: { xs: 220, sm: 'none' },
								mx: 'auto',
							}}
						>
							<WishPhoto groupId={groupId} item={{ ...(item ?? ({} as WishItem)), imageId }} />
							{upload.isPending && (
								<Box
									sx={{
										position: 'absolute',
										inset: 0,
										display: 'grid',
										placeItems: 'center',
										backgroundColor: 'rgba(20,38,38,0.6)',
										color: color.goldLight,
									}}
								>
									<CircularProgress size={28} />
								</Box>
							)}
						</Box>
						<input ref={fileRef} type="file" accept="image/*" hidden onChange={pickImage} />
						<Stack direction="row" spacing={1} sx={{ justifyContent: 'center', mt: 1.5 }}>
							<Button
								size="small"
								variant="outlined"
								startIcon={<ImagePlus />}
								onClick={() => fileRef.current?.click()}
								disabled={upload.isPending}
							>
								{imageId ? t('wishlist.changePhoto') : t('wishlist.addPhoto')}
							</Button>
							{imageId && (
								<IconButton
									aria-label={t('wishlist.removePhoto')}
									onClick={() => setImageId(null)}
									sx={{ color: color.textSecondary }}
								>
									<Trash2 />
								</IconButton>
							)}
						</Stack>
						{imageError && (
							<Typography
								variant="body2"
								sx={{ color: color.terracottaLight, mt: 1, textAlign: 'center' }}
							>
								{imageError}
							</Typography>
						)}
					</Box>
					<Stack spacing={2.25} sx={{ flex: 1 }}>
						<TextField
							label={t('wishlist.name')}
							value={title}
							onChange={(event) => setTitle(event.target.value)}
							error={!!errors.title}
							helperText={fieldError('title')}
							autoFocus={!item}
							slotProps={{ htmlInput: { maxLength: LIMITS.wishTitleLength } }}
						/>
						<TextField
							label={t('wishlist.link')}
							placeholder={t('wishlist.linkPlaceholder')}
							value={link}
							onChange={(event) => setLink(event.target.value)}
							error={!!errors.link}
							helperText={fieldError('link')}
							slotProps={{
								htmlInput: {
									inputMode: 'url',
									maxLength: LIMITS.wishLinkLength,
									spellCheck: false,
									autoCapitalize: 'off',
								},
							}}
						/>
						<TextField
							label={`${t('wishlist.price')} (${currency})`}
							value={price}
							onChange={(event) => setPrice(event.target.value.replace(/[^\d.,]/g, ''))}
							error={!!errors.price}
							helperText={fieldError('price')}
							slotProps={{ htmlInput: { inputMode: 'decimal', maxLength: 10 } }}
						/>
						<TextField
							label={t('wishlist.variations')}
							placeholder={t('wishlist.variationsPlaceholder')}
							value={variations}
							onChange={(event) => setVariations(event.target.value)}
							slotProps={{ htmlInput: { maxLength: LIMITS.wishVariationsLength } }}
						/>
						<TextField
							label={t('wishlist.note')}
							value={note}
							onChange={(event) => setNote(event.target.value)}
							multiline
							minRows={2}
							slotProps={{ htmlInput: { maxLength: LIMITS.wishNoteLength } }}
						/>
					</Stack>
				</Stack>
				<InlineError error={saveError} />
			</DialogContent>
			<DialogActions sx={{ justifyContent: onDelete ? 'space-between' : 'flex-end' }}>
				{onDelete && (
					<Button
						startIcon={<Trash2 />}
						onClick={() => setConfirmDelete(true)}
						sx={{ color: color.terracottaLight }}
					>
						{t('common.remove')}
					</Button>
				)}
				<Stack direction="row" spacing={1}>
					<Button onClick={onClose} disabled={saving}>
						{t('common.cancel')}
					</Button>
					<Button type="submit" variant="contained" disabled={saving || upload.isPending}>
						{saving ? <CircularProgress size={20} /> : t('common.save')}
					</Button>
				</Stack>
			</DialogActions>

			{onDelete && (
				<ConfirmDialog
					open={confirmDelete}
					title={t('wishlist.deleteTitle')}
					body={t('wishlist.deleteBody', { title: item?.title ?? '' })}
					confirmLabel={t('common.remove')}
					destructive
					busy={saving}
					onClose={() => setConfirmDelete(false)}
					onConfirm={async () => {
						setSaving(true);
						try {
							await onDelete();
						} catch (error) {
							setSaveError(error);
							setConfirmDelete(false);
						} finally {
							setSaving(false);
						}
					}}
				/>
			)}
		</Dialog>
	);
}
