import { alpha, createTheme } from '@mui/material/styles';
import type {} from '@mui/x-date-pickers/themeAugmentation';
import { color, font, motion, radius, shadow, type } from './tokens';

const typeStyle = (token: { size: number; line: number; weight: number }) => ({
	fontSize: `${token.size / 16}rem`,
	lineHeight: token.line,
	fontWeight: token.weight,
});

/** Fraunces optical size and softness make large headings feel warm rather than sharp. */
const displayFont = {
	fontFamily: font.display,
	fontVariationSettings: '"SOFT" 50, "WONK" 0',
	letterSpacing: '-0.012em',
};

export const theme = createTheme({
	palette: {
		mode: 'dark',
		primary: {
			main: color.action,
			light: color.terracottaLight,
			dark: color.actionPressed,
			contrastText: color.ivory,
		},
		secondary: { main: color.ivory, dark: color.ivoryHover, contrastText: color.onIvory },
		error: { main: color.terracottaLight },
		success: { main: color.success },
		warning: { main: color.gold },
		info: { main: color.textSecondary },
		background: { default: color.bg, paper: color.bgRaised },
		text: { primary: color.text, secondary: color.textSecondary, disabled: alpha(color.text, 0.38) },
		divider: color.line,
		action: { hover: alpha(color.ivory, 0.05), selected: alpha(color.ivory, 0.08) },
	},
	shape: { borderRadius: radius.md },
	spacing: 8,
	typography: {
		fontFamily: font.body,
		htmlFontSize: 16,
		h1: { ...typeStyle(type.hero), ...displayFont },
		h2: { ...typeStyle(type.display), ...displayFont },
		h3: { ...typeStyle(type.headline), ...displayFont },
		h4: { ...typeStyle(type.title) },
		h5: { ...typeStyle(type.body), fontWeight: 500 },
		h6: { ...typeStyle(type.small), fontWeight: 500 },
		subtitle1: { ...typeStyle(type.body), color: color.textSecondary },
		subtitle2: { ...typeStyle(type.small), color: color.textSecondary },
		body1: typeStyle(type.body),
		body2: typeStyle(type.small),
		caption: { ...typeStyle(type.caption), letterSpacing: '0.01em' },
		overline: { ...typeStyle(type.caption), letterSpacing: '0.16em', textTransform: 'uppercase', fontWeight: 500 },
		button: { fontWeight: 500, textTransform: 'none', letterSpacing: '0.01em' },
	},
	transitions: {
		easing: { easeOut: motion.ease, easeInOut: motion.gentle, easeIn: motion.ease, sharp: motion.ease },
	},
	components: {
		MuiCssBaseline: {
			styleOverrides: { '::selection': { background: alpha(color.terracotta, 0.45), color: color.ivory } },
		},
		MuiButtonBase: {
			styleOverrides: {
				root: { '&.Mui-focusVisible': { outline: `2px solid ${color.focus}`, outlineOffset: 3 } },
			},
		},
		MuiButton: {
			defaultProps: { disableElevation: true },
			styleOverrides: {
				root: {
					borderRadius: radius.pill,
					minHeight: 48,
					paddingInline: 24,
					fontSize: '1rem',
					transition: `transform ${motion.fast} ${motion.ease}, background-color ${motion.base} ${motion.ease}, border-color ${motion.base} ${motion.ease}, color ${motion.base} ${motion.ease}`,
					'&:active:not(.Mui-disabled)': { transform: 'scale(0.98)' },
					'& .MuiButton-startIcon > svg, & .MuiButton-endIcon > svg': { width: 18, height: 18 },
				},
				sizeLarge: { minHeight: 56, fontSize: '1.0625rem', paddingInline: 32 },
				sizeSmall: { minHeight: 40, fontSize: '0.875rem', paddingInline: 16 },
				outlined: {
					borderColor: color.lineStrong,
					color: color.text,
					'&:hover': { borderColor: alpha(color.ivory, 0.45), backgroundColor: alpha(color.ivory, 0.04) },
				},
				text: {
					color: color.text,
					'&:hover': { backgroundColor: alpha(color.ivory, 0.06) },
				},
			},
			variants: [
				{
					props: { variant: 'contained', color: 'primary' },
					style: {
						backgroundColor: color.action,
						color: color.ivory,
						boxShadow: `0 1px 0 ${alpha(color.ivory, 0.14)} inset`,
						'&:hover': { backgroundColor: color.actionHover },
						'&:active': { backgroundColor: color.actionPressed },
						'&.Mui-disabled': {
							backgroundColor: alpha(color.terracotta, 0.35),
							color: alpha(color.ivory, 0.55),
						},
					},
				},
				{
					props: { variant: 'contained', color: 'secondary' },
					style: {
						backgroundColor: color.ivory,
						color: color.onIvory,
						'&:hover': { backgroundColor: color.ivoryHover },
						'&.Mui-disabled': {
							backgroundColor: alpha(color.ivory, 0.3),
							color: alpha(color.onIvory, 0.6),
						},
					},
				},
			],
		},
		MuiIconButton: {
			styleOverrides: {
				root: {
					width: 44,
					height: 44,
					color: color.text,
					'&:hover': { backgroundColor: alpha(color.ivory, 0.06) },
					'& svg': { width: 20, height: 20 },
				},
			},
		},
		MuiOutlinedInput: {
			styleOverrides: {
				root: {
					borderRadius: radius.md,
					backgroundColor: alpha(color.surface, 0.7),
					transition: `background-color ${motion.base} ${motion.ease}`,
					'& .MuiOutlinedInput-notchedOutline': {
						borderColor: color.lineStrong,
						transition: `border-color ${motion.base} ${motion.ease}`,
					},
					'&:hover .MuiOutlinedInput-notchedOutline': { borderColor: alpha(color.ivory, 0.32) },
					'&.Mui-focused': { backgroundColor: color.surface },
					'&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: color.gold, borderWidth: 1 },
					'&.Mui-error .MuiOutlinedInput-notchedOutline': { borderColor: color.terracottaLight },
					// Text areas: the same 14px inner spacing as one-line fields, on the box rather than the text.
					'&.MuiInputBase-multiline': { paddingBlock: 14, paddingInline: 14 },
				},
				input: {
					minHeight: 24,
					paddingBlock: 14,
					'&.MuiInputBase-inputMultiline': { paddingBlock: 0, paddingInline: 0 },
					'&::placeholder': { color: color.textMuted, opacity: 1 },
					// Native date and time pickers: light icons on the dark field.
					'&::-webkit-calendar-picker-indicator': { filter: 'invert(0.85) sepia(0.3)', cursor: 'pointer' },
				},
			},
		},
		// Date and time pickers draw their own field: give it the same look as the other inputs.
		MuiPickersOutlinedInput: {
			styleOverrides: {
				root: {
					borderRadius: radius.md,
					backgroundColor: alpha(color.surface, 0.7),
					'& .MuiPickersOutlinedInput-notchedOutline': { borderColor: color.lineStrong },
					'&:hover .MuiPickersOutlinedInput-notchedOutline': { borderColor: alpha(color.ivory, 0.32) },
					'&.Mui-focused': { backgroundColor: color.surface },
					'&.Mui-focused .MuiPickersOutlinedInput-notchedOutline': {
						borderColor: color.gold,
						borderWidth: 1,
					},
					'&.Mui-error .MuiPickersOutlinedInput-notchedOutline': { borderColor: color.terracottaLight },
				},
				sectionsContainer: { paddingBlock: 14 },
			},
		},
		// Calendar days, years and the time list: a clear ivory hover on the green popup
		// (the default terracotta tint is almost invisible here).
		MuiPickerDay: {
			styleOverrides: {
				root: {
					'&:hover:not(.Mui-selected)': { backgroundColor: alpha(color.ivory, 0.12) },
					'&:focus-visible:not(.Mui-selected)': { backgroundColor: alpha(color.ivory, 0.16) },
				},
			},
		},
		MuiYearCalendar: {
			styleOverrides: {
				button: { '&:hover:not(.Mui-selected)': { backgroundColor: alpha(color.ivory, 0.12) } },
			},
		},
		MuiMultiSectionDigitalClockSection: {
			styleOverrides: {
				item: {
					'&:hover:not(.Mui-selected)': { backgroundColor: alpha(color.ivory, 0.12) },
					'&:focus-visible:not(.Mui-selected)': { backgroundColor: alpha(color.ivory, 0.16) },
				},
			},
		},
		MuiPickerPopper: {
			styleOverrides: {
				paper: {
					backgroundColor: color.surfaceHigh,
					border: `1px solid ${color.line}`,
					borderRadius: radius.lg,
					boxShadow: shadow.float,
				},
			},
		},
		MuiInputLabel: {
			styleOverrides: { root: { color: color.textSecondary, '&.Mui-focused': { color: color.goldLight } } },
		},
		MuiFormHelperText: { styleOverrides: { root: { marginInline: 4, fontSize: '0.8125rem' } } },
		MuiTextField: { defaultProps: { fullWidth: true } },
		MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
		MuiMenu: {
			styleOverrides: {
				paper: {
					backgroundColor: color.surfaceHigh,
					border: `1px solid ${color.line}`,
					borderRadius: radius.md,
					boxShadow: shadow.float,
					marginTop: 6,
				},
			},
		},
		MuiMenuItem: {
			styleOverrides: {
				root: {
					minHeight: 44,
					gap: 12,
					'& svg': { width: 18, height: 18, color: color.textSecondary },
					'&.Mui-selected': { backgroundColor: alpha(color.ivory, 0.08) },
				},
			},
		},
		MuiDialog: {
			styleOverrides: {
				paper: {
					backgroundColor: color.bgRaised,
					border: `1px solid ${color.line}`,
					borderRadius: radius.xl,
					boxShadow: shadow.float,
				},
			},
		},
		MuiDialogTitle: {
			styleOverrides: {
				root: { ...displayFont, fontSize: '1.5rem', fontWeight: 440, paddingTop: 28, paddingInline: 28 },
			},
		},
		MuiDialogContent: { styleOverrides: { root: { paddingInline: 28 } } },
		MuiDialogActions: { styleOverrides: { root: { padding: 28, paddingTop: 12, gap: 8 } } },
		MuiBackdrop: {
			// Dialogs dim the page; menus and popups (whose backdrop is invisible) must not.
			styleOverrides: { root: { '&:not(.MuiBackdrop-invisible)': { backgroundColor: 'rgba(8, 18, 18, 0.72)' } } },
		},
		MuiSwitch: {
			styleOverrides: {
				root: { width: 50, height: 30, padding: 0 },
				switchBase: {
					padding: 4,
					color: color.textSecondary,
					'&.Mui-checked': {
						transform: 'translateX(20px)',
						color: color.ivory,
						'& + .MuiSwitch-track': { backgroundColor: color.terracotta, opacity: 1 },
					},
				},
				thumb: { width: 22, height: 22, boxShadow: 'none' },
				track: { borderRadius: 15, backgroundColor: color.sage, opacity: 1 },
			},
		},
		MuiTooltip: {
			styleOverrides: {
				tooltip: {
					backgroundColor: color.surfaceHigh,
					color: color.text,
					fontSize: '0.8125rem',
					borderRadius: 8,
				},
			},
		},
		MuiSnackbarContent: {
			styleOverrides: {
				root: {
					backgroundColor: color.ivory,
					color: color.onIvory,
					borderRadius: radius.pill,
					paddingInline: 20,
					boxShadow: shadow.float,
					fontWeight: 500,
				},
			},
		},
		MuiAlert: {
			styleOverrides: {
				root: { borderRadius: radius.md, alignItems: 'center', fontSize: '0.9375rem' },
				icon: { opacity: 0.9 },
			},
			variants: [
				{
					props: { variant: 'standard', severity: 'error' },
					style: { backgroundColor: alpha(color.terracotta, 0.2), color: color.ivory },
				},
				{
					props: { variant: 'standard', severity: 'info' },
					style: { backgroundColor: alpha(color.sage, 0.35), color: color.text },
				},
				{
					props: { variant: 'standard', severity: 'success' },
					style: { backgroundColor: alpha(color.success, 0.14), color: color.text },
				},
				{
					props: { variant: 'standard', severity: 'warning' },
					style: { backgroundColor: alpha(color.gold, 0.14), color: color.text },
				},
			],
		},
		MuiSkeleton: { styleOverrides: { root: { backgroundColor: alpha(color.ivory, 0.07) } } },
		MuiLink: { styleOverrides: { root: { color: color.goldLight, textUnderlineOffset: 3 } } },
		MuiDivider: { styleOverrides: { root: { borderColor: color.line } } },
		MuiCircularProgress: { defaultProps: { color: 'inherit' } },
	},
});
