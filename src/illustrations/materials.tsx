import { useId } from 'react';
import { material as m } from '../theme/tokens';

/**
 * Shared SVG materials for the handcrafted miniature look: wood, felt, snow, pine and warm
 * window light. Light falls from the upper left in every scene, like a photographed diorama.
 */
export type Materials = ReturnType<typeof useMaterials>;

export function useMaterials() {
	const id = useId().replace(/[^a-zA-Z0-9]/g, '');
	const ref = (name: string) => `${id}-${name}`;
	const url = (name: string) => `url(#${ref(name)})`;
	return {
		ref,
		wood: url('wood'),
		woodDark: url('woodDark'),
		woodWarm: url('woodWarm'),
		roof: url('roof'),
		snow: url('snow'),
		snowSide: url('snowSide'),
		pine: url('pine'),
		pineDeep: url('pineDeep'),
		felt: url('felt'),
		feltDark: url('feltDark'),
		wool: url('wool'),
		skin: url('skin'),
		glow: url('glow'),
		windowLight: url('windowLight'),
		bauble: url('bauble'),
		gold: url('gold'),
		grain: url('grain'),
		fibre: url('fibre'),
		soften: url('soften'),
	};
}

export function MaterialDefs({ materials }: { materials: Materials }) {
	const { ref } = materials;
	return (
		<defs>
			<linearGradient id={ref('wood')} x1="0" y1="0" x2="1" y2="1">
				<stop offset="0" stopColor={m.woodLight} />
				<stop offset="0.55" stopColor={m.wood} />
				<stop offset="1" stopColor={m.woodDark} />
			</linearGradient>
			<linearGradient id={ref('woodDark')} x1="0" y1="0" x2="1" y2="1">
				<stop offset="0" stopColor={m.wood} />
				<stop offset="1" stopColor="#4F3424" />
			</linearGradient>
			<linearGradient id={ref('woodWarm')} x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stopColor="#C49470" />
				<stop offset="1" stopColor="#93623F" />
			</linearGradient>
			<linearGradient id={ref('roof')} x1="0" y1="0" x2="1" y2="1">
				<stop offset="0" stopColor="#C7745A" />
				<stop offset="1" stopColor={m.terracottaDark} />
			</linearGradient>
			<linearGradient id={ref('snow')} x1="0.2" y1="0" x2="0.6" y2="1">
				<stop offset="0" stopColor="#FBF3E8" />
				<stop offset="0.6" stopColor={m.snow} />
				<stop offset="1" stopColor={m.snowShade} />
			</linearGradient>
			<linearGradient id={ref('snowSide')} x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stopColor={m.snow} />
				<stop offset="1" stopColor={m.snowDeep} />
			</linearGradient>
			<linearGradient id={ref('pine')} x1="0" y1="0" x2="1" y2="0.4">
				<stop offset="0" stopColor={m.pineLight} />
				<stop offset="0.5" stopColor={m.pine} />
				<stop offset="1" stopColor={m.pineDark} />
			</linearGradient>
			<linearGradient id={ref('pineDeep')} x1="0" y1="0" x2="1" y2="0.4">
				<stop offset="0" stopColor="#456A59" />
				<stop offset="1" stopColor="#223B31" />
			</linearGradient>
			<radialGradient id={ref('felt')} cx="0.35" cy="0.3" r="0.85">
				<stop offset="0" stopColor="#C56A52" />
				<stop offset="0.6" stopColor={m.felt} />
				<stop offset="1" stopColor={m.terracottaDark} />
			</radialGradient>
			<linearGradient id={ref('feltDark')} x1="0" y1="0" x2="1" y2="1">
				<stop offset="0" stopColor={m.felt} />
				<stop offset="1" stopColor="#6E3326" />
			</linearGradient>
			<radialGradient id={ref('wool')} cx="0.35" cy="0.3" r="0.9">
				<stop offset="0" stopColor="#FBF4EA" />
				<stop offset="1" stopColor="#D7C8B5" />
			</radialGradient>
			<radialGradient id={ref('skin')} cx="0.38" cy="0.32" r="0.8">
				<stop offset="0" stopColor="#E9C4A2" />
				<stop offset="1" stopColor="#B98A68" />
			</radialGradient>
			<radialGradient id={ref('windowLight')} cx="0.5" cy="0.6" r="0.7">
				<stop offset="0" stopColor="#FFD9A0" />
				<stop offset="0.55" stopColor={m.windowGlow} />
				<stop offset="1" stopColor={m.windowWarm} />
			</radialGradient>
			<radialGradient id={ref('glow')}>
				<stop offset="0" stopColor={m.windowGlow} stopOpacity="0.55" />
				<stop offset="1" stopColor={m.windowGlow} stopOpacity="0" />
			</radialGradient>
			<radialGradient id={ref('bauble')} cx="0.34" cy="0.3" r="0.75">
				<stop offset="0" stopColor="#E3A07F" />
				<stop offset="0.45" stopColor={m.terracotta} />
				<stop offset="1" stopColor="#6A2F23" />
			</radialGradient>
			<linearGradient id={ref('gold')} x1="0" y1="0" x2="1" y2="1">
				<stop offset="0" stopColor="#E1C29F" />
				<stop offset="0.5" stopColor={m.gold} />
				<stop offset="1" stopColor="#8F6E4E" />
			</linearGradient>

			{/* Wood grain: long, stretched noise, multiplied over wooden parts. */}
			<filter id={ref('grain')} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
				<feTurbulence type="fractalNoise" baseFrequency="0.006 0.22" numOctaves="2" seed="7" result="noise" />
				<feColorMatrix
					in="noise"
					type="matrix"
					values="0 0 0 0 0.3  0 0 0 0 0.19  0 0 0 0 0.11  0 0 0 -0.55 0.4"
					result="tint"
				/>
				<feComposite in="tint" in2="SourceGraphic" operator="in" result="lines" />
				<feBlend in="lines" in2="SourceGraphic" mode="multiply" />
			</filter>

			{/* Felt and paper fibre: fine, even noise. */}
			<filter id={ref('fibre')} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
				<feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="1" seed="3" result="noise" />
				<feColorMatrix
					in="noise"
					type="matrix"
					values="0 0 0 0 0.1  0 0 0 0 0.06  0 0 0 0 0.04  0 0 0 -0.32 0.22"
					result="tint"
				/>
				<feComposite in="tint" in2="SourceGraphic" operator="in" result="speckle" />
				<feBlend in="speckle" in2="SourceGraphic" mode="multiply" />
			</filter>

			{/* Soft contact shadows. */}
			<filter id={ref('soften')} x="-50%" y="-50%" width="200%" height="200%">
				<feGaussianBlur stdDeviation="6" />
			</filter>
		</defs>
	);
}
