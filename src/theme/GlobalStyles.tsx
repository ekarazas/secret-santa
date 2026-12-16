import { GlobalStyles as MuiGlobalStyles } from '@mui/material';
import { color, font, layout, material, motion, radius } from './tokens';

/** Every token is also a CSS variable, e.g. `var(--color-terracotta)`, for plain CSS and inline SVG. */
const cssVariables = Object.fromEntries([
	...Object.entries(color).map(([name, value]) => [`--color-${kebab(name)}`, value]),
	...Object.entries(material).map(([name, value]) => [`--material-${kebab(name)}`, value]),
	...Object.entries(radius).map(([name, value]) => [`--radius-${name}`, `${value}px`]),
	...Object.entries(motion).map(([name, value]) => [`--motion-${name}`, value]),
	['--font-display', font.display],
	['--font-body', font.body],
	['--layout-bottom-nav', `${layout.bottomNav}px`],
]);

function kebab(value: string): string {
	return value.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

/** Fine paper grain, tiled over the whole page. */
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.94 0 0 0 0 0.86 0 0 0 0 0.77 0 0 0 0.55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

export function GlobalStyles() {
	return (
		<MuiGlobalStyles
			styles={{
				':root': cssVariables,
				html: {
					WebkitTextSizeAdjust: '100%',
					textRendering: 'optimizeLegibility',
					// A slim, dark scrollbar instead of the bright system one.
					scrollbarWidth: 'thin',
					scrollbarColor: `${color.sage} transparent`,
				},
				body: {
					minHeight: '100dvh',
					backgroundColor: color.bg,
					// A soft pool of light from above, like a lamp over a diorama.
					backgroundImage: `radial-gradient(120% 70% at 50% -10%, rgba(72, 96, 90, 0.45) 0%, rgba(20, 38, 38, 0) 60%)`,
					backgroundAttachment: 'fixed',
					WebkitFontSmoothing: 'antialiased',
					MozOsxFontSmoothing: 'grayscale',
					WebkitTapHighlightColor: 'transparent',
				},
				'body::before': {
					content: '""',
					position: 'fixed',
					inset: 0,
					pointerEvents: 'none',
					backgroundImage: GRAIN,
					opacity: 0.05,
					mixBlendMode: 'soft-light',
					zIndex: 0,
				},
				'#root': { position: 'relative', zIndex: 1, isolation: 'isolate' },
				'img, svg': { display: 'block' },
				'button, input, textarea, select': { font: 'inherit' },
				'.visually-hidden': {
					position: 'absolute',
					width: 1,
					height: 1,
					margin: -1,
					padding: 0,
					overflow: 'hidden',
					clip: 'rect(0 0 0 0)',
					whiteSpace: 'nowrap',
					border: 0,
				},
				'@keyframes float': {
					'0%, 100%': { transform: 'translateY(0)' },
					'50%': { transform: 'translateY(-6px)' },
				},
				'@keyframes fadeUp': {
					from: { opacity: 0, transform: 'translateY(12px)' },
					to: { opacity: 1, transform: 'none' },
				},
				'@keyframes fadeIn': { from: { opacity: 0 }, to: { opacity: 1 } },
				'@keyframes sway': {
					'0%, 100%': { transform: 'rotate(-2deg)' },
					'50%': { transform: 'rotate(2deg)' },
				},
				'@media (prefers-reduced-motion: reduce)': {
					'*, *::before, *::after': {
						animationDuration: '0.01ms !important',
						animationIterationCount: '1 !important',
						transitionDuration: '0.01ms !important',
						scrollBehavior: 'auto !important',
					},
				},
			}}
		/>
	);
}
