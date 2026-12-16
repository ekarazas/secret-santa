import { IconButton, Tooltip } from '@mui/material';
import { Music, VolumeX } from 'lucide-react';
import { useI18n } from '../i18n';
import { useMusic } from '../lib/music';
import { color } from '../theme/tokens';

/** Switches the quiet background music on and off; the choice is remembered on this device. */
export function MusicToggle() {
	const { t } = useI18n();
	const { enabled, setEnabled } = useMusic();
	const label = enabled ? t('music.turnOff') : t('music.turnOn');
	return (
		<Tooltip title={label}>
			<IconButton
				aria-label={t('music.label')}
				aria-pressed={enabled}
				onClick={() => setEnabled(!enabled)}
				sx={{ color: enabled ? color.goldLight : color.textMuted }}
			>
				{enabled ? <Music /> : <VolumeX />}
			</IconButton>
		</Tooltip>
	);
}
