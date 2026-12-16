/**
 * Design tokens: the single source for colour, type, spacing, shape and motion.
 * Components read them through the MUI theme, or directly for SVG and canvas work.
 *
 * Art direction: a handcrafted miniature Christmas village at dusk. Deep pine, muted forest
 * surfaces, warm ivory type, terracotta for action, antique gold used sparingly as a detail.
 */
export const color = {
	/** Page background: deep pine. */
	bg: '#142626',
	/** Quiet surfaces: inputs, list rows, the navigation bar. */
	surface: '#1D3331',
	/** Secondary background: sections and cards. */
	bgRaised: '#2D4541',
	/** Elevated surfaces: menus, dialogs, chat bubbles from others. */
	surfaceHigh: '#354D47',
	/** Dusty sage: selected states, secondary accents. */
	sage: '#48605A',

	terracotta: '#A34F3D',
	/** Terracotta behind ivory text (buttons, badges): a touch deeper, for at least 4.5:1 contrast. */
	action: '#954637',
	actionHover: '#8A4134',
	actionPressed: '#7D3A2F',
	/** Terracotta that reads on dark backgrounds (text, icons, errors). */
	terracottaLight: '#D98B72',

	ivory: '#F0DCC4',
	ivoryHover: '#F6E7D4',
	/** Text placed on ivory. */
	onIvory: '#1B2E2C',

	gold: '#C5A080',
	goldLight: '#D9BC9C',

	text: '#F0DCC4',
	textSecondary: '#A8B5AA',
	textMuted: '#7F918A',

	success: '#9DBF9E',

	line: 'rgba(240, 220, 196, 0.09)',
	lineStrong: 'rgba(240, 220, 196, 0.16)',
	lineGold: 'rgba(197, 160, 128, 0.38)',
	focus: 'rgba(240, 220, 196, 0.7)',
} as const;

/** Materials for the illustrations, so every scene shares one palette and light. */
export const material = {
	snow: '#F1E6D8',
	snowShade: '#D9CBB9',
	snowDeep: '#BFAF9C',
	pine: '#3E6152',
	pineLight: '#5A7F6B',
	pineDark: '#2A4639',
	wood: '#9A6B4B',
	woodLight: '#B98B66',
	woodDark: '#6E4A33',
	brick: '#A86A50',
	roof: '#B5634C',
	terracotta: '#B4573F',
	terracottaDark: '#83402F',
	windowGlow: '#FFB46B',
	windowWarm: '#F3924F',
	felt: '#A34F3D',
	wool: '#E9DCCB',
	ceramic: '#EFE4D6',
	gold: '#C9A27A',
	shadow: '#0B1A19',
} as const;

export const font = {
	display: '"Fraunces Variable", Fraunces, Georgia, "Times New Roman", serif',
	body: '"DM Sans Variable", "DM Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
} as const;

/** Type scale (px). Hero and display sizes are for storybook moments; functional screens use headline and below. */
export const type = {
	hero: { size: 46, line: 1.05, weight: 420 },
	display: { size: 34, line: 1.12, weight: 420 },
	headline: { size: 26, line: 1.2, weight: 440 },
	title: { size: 18, line: 1.4, weight: 500 },
	body: { size: 16, line: 1.6, weight: 400 },
	small: { size: 14, line: 1.5, weight: 400 },
	caption: { size: 12, line: 1.4, weight: 500 },
} as const;

/** 8px grid. */
export const space = (steps: number) => steps * 8;

export const radius = {
	sm: 10,
	md: 14,
	lg: 20,
	xl: 28,
	pill: 999,
} as const;

export const shadow = {
	/** Barely-there lift. */
	soft: '0 1px 0 rgba(240, 220, 196, 0.04) inset, 0 6px 18px rgba(5, 14, 14, 0.25)',
	/** Floating elements: dialogs, menus. */
	float: '0 1px 0 rgba(240, 220, 196, 0.05) inset, 0 18px 44px rgba(5, 14, 14, 0.5)',
	/** Under illustrations: a soft contact shadow, like an object on a shelf. */
	contact: '0 18px 30px rgba(5, 14, 14, 0.45)',
} as const;

export const motion = {
	fast: '140ms',
	base: '240ms',
	slow: '480ms',
	ease: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
	gentle: 'cubic-bezier(0.45, 0, 0.25, 1)',
} as const;

export const layout = {
	/** Reading column. */
	content: 680,
	/** Wider column for grids (wishlists, the welcome scene). */
	wide: 1040,
	sidebar: 248,
	bottomNav: 68,
} as const;
