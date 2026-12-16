import { Box, Button, ButtonBase, Dialog, DialogContent, IconButton, Stack, Typography } from '@mui/material';
import { ExternalLink, Gift, X } from 'lucide-react';
import type { Currency } from '../../shared/limits';
import { isSafeWebLink, type WishItem } from '../../shared/schemas';
import { imageUrl } from '../api/client';
import { useI18n } from '../i18n';
import { formatMoney } from '../lib/format';
import { color, motion, radius } from '../theme/tokens';

/** Domain shown under a link, e.g. "example.com". */
function linkHost(link: string): string {
	try {
		return new URL(link).hostname.replace(/^www\./, '');
	} catch {
		return '';
	}
}

/** A product photo, or a calm placeholder with a gift outline when there is none. */
export function WishPhoto({ groupId, item, sx }: { groupId: string; item: WishItem; sx?: object }) {
	return (
		<Box
			sx={{
				aspectRatio: '4 / 5',
				width: '100%',
				overflow: 'hidden',
				backgroundColor: color.surfaceHigh,
				display: 'grid',
				placeItems: 'center',
				...sx,
			}}
		>
			{item.imageId ? (
				<Box
					component="img"
					src={imageUrl(groupId, item.imageId)}
					alt=""
					loading="lazy"
					decoding="async"
					sx={{
						width: '100%',
						height: '100%',
						objectFit: 'cover',
						transition: `transform ${motion.slow} ${motion.ease}`,
					}}
				/>
			) : (
				<Box sx={{ color: color.sage, display: 'grid', placeItems: 'center' }}>
					<Gift size={40} strokeWidth={1.1} />
				</Box>
			)}
		</Box>
	);
}

/** A product card: photo, name and price. The whole card opens the details. */
export function WishCard({
	groupId,
	item,
	currency,
	onOpen,
}: {
	groupId: string;
	item: WishItem;
	currency: Currency;
	onOpen: () => void;
}) {
	const { locale } = useI18n();
	return (
		<ButtonBase
			onClick={onOpen}
			sx={{
				display: 'block',
				width: '100%',
				textAlign: 'left',
				borderRadius: `${radius.lg}px`,
				overflow: 'hidden',
				backgroundColor: color.bgRaised,
				border: `1px solid ${color.line}`,
				transition: `border-color ${motion.base} ${motion.ease}, transform ${motion.fast} ${motion.ease}`,
				'&:hover': { borderColor: color.lineStrong, '& img': { transform: 'scale(1.03)' } },
				'&:active': { transform: 'scale(0.99)' },
			}}
		>
			<WishPhoto groupId={groupId} item={item} />
			<Box sx={{ px: 1.75, pt: 1.5, pb: 1.75 }}>
				<Typography
					variant="body2"
					sx={{
						fontWeight: 500,
						color: color.text,
						display: '-webkit-box',
						WebkitLineClamp: 2,
						WebkitBoxOrient: 'vertical',
						overflow: 'hidden',
						minHeight: '3em',
					}}
				>
					{item.title}
				</Typography>
				<Typography
					variant="body2"
					sx={{ color: color.goldLight, mt: 0.5, fontVariantNumeric: 'tabular-nums' }}
				>
					{item.price !== null ? formatMoney(item.price, currency, locale) : ' '}
				</Typography>
			</Box>
		</ButtonBase>
	);
}

/** Read-only details of a wish, with the shop link. */
export function WishDetailDialog({
	groupId,
	item,
	currency,
	onClose,
}: {
	groupId: string;
	item: WishItem | null;
	currency: Currency;
	onClose: () => void;
}) {
	const { t, locale } = useI18n();
	if (!item) return null;
	const safeLink = item.link && isSafeWebLink(item.link) ? item.link : null;
	return (
		<Dialog open onClose={onClose} fullWidth maxWidth="xs" slotProps={{ paper: { sx: { overflow: 'hidden' } } }}>
			<Box sx={{ position: 'relative' }}>
				<WishPhoto groupId={groupId} item={item} sx={{ aspectRatio: '1 / 1' }} />
				<IconButton
					aria-label={t('common.close')}
					onClick={onClose}
					sx={{
						position: 'absolute',
						top: 12,
						right: 12,
						backgroundColor: 'rgba(20,38,38,0.7)',
						'&:hover': { backgroundColor: 'rgba(20,38,38,0.9)' },
					}}
				>
					<X />
				</IconButton>
			</Box>
			<DialogContent sx={{ pt: 3 }}>
				<Typography variant="h3" component="h2" sx={{ fontSize: '1.5rem' }}>
					{item.title}
				</Typography>
				{item.price !== null && (
					<Typography sx={{ color: color.goldLight, mt: 0.5 }}>
						{formatMoney(item.price, currency, locale)}
					</Typography>
				)}
				<Stack spacing={2} sx={{ mt: 2.5 }}>
					{item.variations && <Detail label={t('match.variations')} value={item.variations} />}
					{item.note && <Detail label={t('match.notes')} value={item.note} />}
				</Stack>
				{safeLink && (
					<Button
						component="a"
						href={safeLink}
						target="_blank"
						rel="noopener noreferrer nofollow"
						variant="contained"
						color="secondary"
						fullWidth
						endIcon={<ExternalLink />}
						sx={{ mt: 3, mb: 1 }}
					>
						{t('match.openLink')} · {linkHost(safeLink)}
					</Button>
				)}
			</DialogContent>
		</Dialog>
	);
}

function Detail({ label, value }: { label: string; value: string }) {
	return (
		<Box>
			<Typography variant="overline" component="p" sx={{ color: color.goldLight }}>
				{label}
			</Typography>
			<Typography sx={{ whiteSpace: 'pre-line' }}>{value}</Typography>
		</Box>
	);
}

/** Responsive grid for product cards. */
export function WishGrid({ children }: { children: React.ReactNode }) {
	return (
		<Box
			sx={{
				display: 'grid',
				gridTemplateColumns: {
					xs: 'repeat(2, minmax(0, 1fr))',
					sm: 'repeat(3, minmax(0, 1fr))',
					lg: 'repeat(4, minmax(0, 1fr))',
				},
				gap: { xs: 1.5, sm: 2 },
			}}
		>
			{children}
		</Box>
	);
}
