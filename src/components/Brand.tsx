import { Box, Typography } from '@mui/material';
import { useI18n } from '../i18n';
import { color } from '../theme/tokens';

/** A thin rule with a small star at its centre, the app's signature divider. */
export function Flourish({ width = 140 }: { width?: number }) {
	return (
		<Box component="svg" viewBox="0 0 140 12" sx={{ width, height: 12, mx: 'auto' }} aria-hidden="true">
			<line x1="0" y1="6" x2="58" y2="6" stroke={color.gold} strokeOpacity="0.55" strokeWidth="1" />
			<line x1="82" y1="6" x2="140" y2="6" stroke={color.gold} strokeOpacity="0.55" strokeWidth="1" />
			<path d="M70 1 L71.6 4.4 L75 6 L71.6 7.6 L70 11 L68.4 7.6 L65 6 L68.4 4.4 Z" fill={color.gold} />
		</Box>
	);
}

/** The app's name in the current language, last word in italic gold: "Secret Santa" / "Slaptasis Santa". */
export function Wordmark({ size = 'small' }: { size?: 'small' | 'large' }) {
	const { t } = useI18n();
	const name = t('welcome.title');
	const split = name.lastIndexOf(' ');
	return (
		<Typography
			component="span"
			sx={{
				fontFamily: 'var(--font-display)',
				fontVariationSettings: '"SOFT" 60',
				fontWeight: 440,
				// Long names (LT: "Slaptasis Kalėdų Senelis") wrap onto a balanced second line.
				display: 'inline-block',
				fontSize: size === 'large' ? { xs: 40, sm: 56 } : 19,
				lineHeight: size === 'large' ? 1.05 : 1.15,
				letterSpacing: '-0.01em',
				color: color.ivory,
				textWrap: 'balance',
			}}
		>
			{name.slice(0, split + 1)}
			<Box component="em" sx={{ fontStyle: 'italic', fontWeight: 360, color: color.goldLight }}>
				{name.slice(split + 1)}
			</Box>
		</Typography>
	);
}
