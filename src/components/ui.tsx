import {
	Alert,
	Box,
	Button,
	CircularProgress,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	IconButton,
	Stack,
	Tooltip,
	Typography,
	type SxProps,
	type Theme,
} from '@mui/material';
import { ArrowLeft, Check, Copy } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { ApiError, imageUrl } from '../api/client';
import { useI18n, type Translate } from '../i18n';
import { initials } from '../lib/format';
import { useCopy } from '../lib/hooks';
import { color, radius } from '../theme/tokens';

// ---------- Avatar ----------

const AVATAR_TONES = [color.sage, '#5C6F55', '#6D5A4A', '#7A4B3E', '#4F6662', '#66705A'];

function toneFor(name: string) {
	let hash = 0;
	for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) | 0;
	return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

interface PersonAvatarProps {
	name: string;
	photo?: string | null;
	groupId?: string;
	size?: number;
	ring?: boolean;
	sx?: SxProps<Theme>;
}

/** A person's photo, or their initials on a muted tone picked from their name. */
export function PersonAvatar({ name, photo, groupId, size = 44, ring = false, sx }: PersonAvatarProps) {
	return (
		<Box
			sx={{
				width: size,
				height: size,
				flexShrink: 0,
				borderRadius: '50%',
				overflow: 'hidden',
				display: 'grid',
				placeItems: 'center',
				backgroundColor: toneFor(name),
				color: color.ivory,
				fontWeight: 500,
				fontSize: size * 0.36,
				letterSpacing: '0.02em',
				boxShadow: ring ? `0 0 0 2px ${color.bg}, 0 0 0 3.5px ${color.gold}` : `inset 0 0 0 1px ${color.line}`,
				...sx,
			}}
			aria-hidden="true"
		>
			{photo && groupId ? (
				<Box
					component="img"
					src={imageUrl(groupId, photo)}
					alt=""
					loading="lazy"
					decoding="async"
					sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
				/>
			) : (
				initials(name)
			)}
		</Box>
	);
}

// ---------- Page header ----------

interface PageHeaderProps {
	title: string;
	subtitle?: ReactNode;
	back?: string | boolean;
	action?: ReactNode;
	align?: 'left' | 'center';
}

/** Title row for functional screens: modest serif title, optional back button and action. */
export function PageHeader({ title, subtitle, back, action, align = 'left' }: PageHeaderProps) {
	const navigate = useNavigate();
	const { t } = useI18n();
	return (
		<Box
			component="header"
			sx={{
				display: 'grid',
				gridTemplateColumns: back || align === 'center' ? '44px 1fr 44px' : '1fr auto',
				alignItems: 'center',
				gap: 1,
				mb: { xs: 3, md: 4 },
			}}
		>
			{(back || align === 'center') && (
				<Box>
					{back && (
						<IconButton
							aria-label={t('common.back')}
							onClick={() => (typeof back === 'string' ? navigate(back) : navigate(-1))}
							sx={{ ml: -1 }}
						>
							<ArrowLeft />
						</IconButton>
					)}
				</Box>
			)}
			<Box sx={{ textAlign: back || align === 'center' ? 'center' : 'left', minWidth: 0 }}>
				<Typography variant="h3" component="h1">
					{title}
				</Typography>
				{subtitle && (
					<Typography variant="subtitle2" component="div" sx={{ mt: 0.5 }}>
						{subtitle}
					</Typography>
				)}
			</Box>
			<Box sx={{ justifySelf: 'end' }}>{action}</Box>
		</Box>
	);
}

// ---------- Sections ----------

/** A titled group of content. Separated by space and a hairline rather than another card. */
export function Section({
	title,
	description,
	action,
	children,
	divider = false,
	sx,
}: {
	title?: ReactNode;
	description?: ReactNode;
	action?: ReactNode;
	children: ReactNode;
	divider?: boolean;
	sx?: SxProps<Theme>;
}) {
	return (
		<Box component="section" sx={{ ...(divider && { borderTop: `1px solid ${color.line}`, pt: 3 }), mb: 4, ...sx }}>
			{(title || action) && (
				<Stack
					direction="row"
					spacing={2}
					sx={{ alignItems: 'baseline', justifyContent: 'space-between', mb: description ? 0.5 : 2 }}
				>
					{title && (
						<Typography variant="overline" component="h2" sx={{ color: color.goldLight }}>
							{title}
						</Typography>
					)}
					{action}
				</Stack>
			)}
			{description && (
				<Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
					{description}
				</Typography>
			)}
			{children}
		</Box>
	);
}

/** A quiet surface for content that needs to be grouped. */
export function Surface({
	children,
	sx,
	tone = 'raised',
}: {
	children: ReactNode;
	sx?: SxProps<Theme>;
	tone?: 'raised' | 'quiet';
}) {
	return (
		<Box
			sx={{
				backgroundColor: tone === 'raised' ? color.bgRaised : color.surface,
				border: `1px solid ${color.line}`,
				borderRadius: `${radius.lg}px`,
				p: { xs: 2.5, sm: 3 },
				...sx,
			}}
		>
			{children}
		</Box>
	);
}

// ---------- States ----------

export function LoadingState({ label, minHeight = '50vh' }: { label?: string; minHeight?: number | string }) {
	const { t } = useI18n();
	return (
		<Box role="status" sx={{ minHeight, display: 'grid', placeItems: 'center', color: color.goldLight }}>
			<Stack spacing={2} sx={{ alignItems: 'center' }}>
				<CircularProgress size={28} thickness={3} />
				<Typography variant="body2" color="text.secondary">
					{label ?? t('common.loading')}
				</Typography>
			</Stack>
		</Box>
	);
}

/** Turns an API or network error into a sentence in the person's language. */
export function errorText(error: unknown, t: Translate, tDynamic: (key: string, fallback: string) => string): string {
	if (error instanceof ApiError) {
		if (error.code === 'validation_failed' && error.issues[0]) {
			return tDynamic(error.issues[0].message, t('validation.invalid'));
		}
		return tDynamic(`errors.${error.code}`, t('errors.generic'));
	}
	return t('errors.generic');
}

export function useErrorText() {
	const { t, tDynamic } = useI18n();
	return (error: unknown) => errorText(error, t, tDynamic);
}

export function ErrorState({ error, onRetry, title }: { error: unknown; onRetry?: () => void; title?: string }) {
	const { t } = useI18n();
	const describe = useErrorText();
	return (
		<Box role="alert" sx={{ py: 8, px: 2, textAlign: 'center', maxWidth: 420, mx: 'auto' }}>
			<Typography variant="h3" component="h2" sx={{ mb: 1 }}>
				{title ?? t('errors.loadFailed')}
			</Typography>
			<Typography color="text.secondary" sx={{ mb: 3 }}>
				{describe(error)}
			</Typography>
			{onRetry && (
				<Button variant="outlined" onClick={onRetry}>
					{t('common.retry')}
				</Button>
			)}
		</Box>
	);
}

export function EmptyState({
	illustration,
	title,
	body,
	action,
}: {
	illustration?: ReactNode;
	title: string;
	body?: string;
	action?: ReactNode;
}) {
	return (
		<Box sx={{ py: { xs: 5, md: 7 }, px: 2, textAlign: 'center', maxWidth: 400, mx: 'auto' }}>
			{illustration && <Box sx={{ width: 120, mx: 'auto', mb: 3 }}>{illustration}</Box>}
			<Typography variant="h3" component="h2" sx={{ fontSize: '1.375rem', mb: 1 }}>
				{title}
			</Typography>
			{body && (
				<Typography color="text.secondary" sx={{ mb: action ? 3 : 0 }}>
					{body}
				</Typography>
			)}
			{action}
		</Box>
	);
}

export function InlineError({ error }: { error: unknown }) {
	const describe = useErrorText();
	if (!error) return null;
	return (
		<Alert severity="error" sx={{ mt: 2 }}>
			{describe(error)}
		</Alert>
	);
}

// ---------- Dialogs ----------

interface ConfirmDialogProps {
	open: boolean;
	title: string;
	body: ReactNode;
	confirmLabel: string;
	onConfirm: () => void;
	onClose: () => void;
	busy?: boolean;
	destructive?: boolean;
	error?: unknown;
	children?: ReactNode;
	confirmDisabled?: boolean;
}

export function ConfirmDialog({
	open,
	title,
	body,
	confirmLabel,
	onConfirm,
	onClose,
	busy,
	destructive,
	error,
	children,
	confirmDisabled,
}: ConfirmDialogProps) {
	const { t } = useI18n();
	return (
		<Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="xs">
			<DialogTitle>{title}</DialogTitle>
			<DialogContent>
				<Typography color="text.secondary">{body}</Typography>
				{children}
				<InlineError error={error} />
			</DialogContent>
			<DialogActions>
				<Button onClick={onClose} disabled={busy}>
					{t('common.cancel')}
				</Button>
				<Button
					variant="contained"
					onClick={onConfirm}
					disabled={busy || confirmDisabled}
					sx={destructive ? { backgroundColor: color.actionPressed } : undefined}
				>
					{busy ? <CircularProgress size={20} /> : confirmLabel}
				</Button>
			</DialogActions>
		</Dialog>
	);
}

// ---------- Links ----------

/** A read-only link with a copy button. */
export function CopyLink({ value, label }: { value: string; label: string }) {
	const { t } = useI18n();
	const { copied, copy } = useCopy();
	return (
		<Box
			sx={{
				display: 'flex',
				alignItems: 'center',
				gap: 1,
				pl: 2,
				pr: 0.5,
				py: 0.5,
				borderRadius: `${radius.pill}px`,
				border: `1px solid ${color.lineStrong}`,
				backgroundColor: color.surface,
			}}
		>
			<Typography
				variant="body2"
				aria-label={label}
				sx={{
					flex: 1,
					minWidth: 0,
					overflow: 'hidden',
					textOverflow: 'ellipsis',
					whiteSpace: 'nowrap',
					color: color.textSecondary,
				}}
			>
				{value.replace(/^https?:\/\//, '')}
			</Typography>
			<Tooltip title={copied ? t('common.copied') : t('common.copyLink')}>
				<IconButton onClick={() => copy(value)} aria-label={`${t('common.copyLink')}: ${label}`}>
					{copied ? <Check color={color.success} /> : <Copy />}
				</IconButton>
			</Tooltip>
			<span className="visually-hidden" aria-live="polite">
				{copied ? t('common.copied') : ''}
			</span>
		</Box>
	);
}

/** A small status label with a dot: understated, not a badge. */
export function StatusDot({ tone, children }: { tone: 'done' | 'waiting' | 'accent'; children: ReactNode }) {
	const dot = tone === 'done' ? color.success : tone === 'accent' ? color.terracottaLight : color.textMuted;
	return (
		<Box
			component="span"
			sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, fontSize: 13, color: color.textSecondary }}
		>
			<Box
				component="span"
				sx={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: dot, flexShrink: 0 }}
			/>
			{children}
		</Box>
	);
}
