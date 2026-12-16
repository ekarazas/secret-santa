import { Box, ButtonBase } from '@mui/material';
import { LOCALES, useI18n } from '../i18n';
import { color, motion, radius } from '../theme/tokens';

/** LT / EN pill toggle. */
export function LanguageSwitch() {
	const { locale, setLocale, t } = useI18n();
	return (
		<Box
			role="group"
			aria-label={t('profile.language')}
			sx={{
				display: 'inline-flex',
				p: '3px',
				borderRadius: `${radius.pill}px`,
				border: `1px solid ${color.line}`,
				backgroundColor: 'rgba(29, 51, 49, 0.6)',
			}}
		>
			{LOCALES.map((option) => {
				const active = option === locale;
				return (
					<ButtonBase
						key={option}
						onClick={() => setLocale(option)}
						aria-pressed={active}
						lang={option}
						title={t(`language.${option}`)}
						sx={{
							minWidth: 44,
							height: 34,
							px: 1.5,
							borderRadius: `${radius.pill}px`,
							fontSize: 13,
							fontWeight: 500,
							letterSpacing: '0.06em',
							color: active ? color.onIvory : color.textSecondary,
							backgroundColor: active ? color.ivory : 'transparent',
							transition: `background-color ${motion.base} ${motion.ease}, color ${motion.base} ${motion.ease}`,
						}}
					>
						{option.toUpperCase()}
					</ButtonBase>
				);
			})}
		</Box>
	);
}
