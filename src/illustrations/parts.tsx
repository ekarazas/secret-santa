import { material as m } from '../theme/tokens';
import type { Materials } from './materials';

/** Deterministic pseudo-random numbers, so illustrations look hand-placed but never change. */
export function seeded(seed: number) {
	let value = seed % 2147483647;
	if (value <= 0) value += 2147483646;
	return () => {
		value = (value * 16807) % 2147483647;
		return (value - 1) / 2147483646;
	};
}

type Point = [number, number];

/** A soft edge between two points with snow drips hanging below it. */
function dripPath(from: Point, to: Point, drips: number, depth: number, seed: number): string {
	const random = seeded(seed);
	let d = '';
	for (let i = 0; i < drips; i++) {
		const t0 = i / drips;
		const t1 = (i + 1) / drips;
		const x1 = from[0] + (to[0] - from[0]) * t1;
		const y1 = from[1] + (to[1] - from[1]) * t1;
		const xm = from[0] + (to[0] - from[0]) * ((t0 + t1) / 2);
		const ym = from[1] + (to[1] - from[1]) * ((t0 + t1) / 2);
		const sag = depth * (0.35 + random() * 0.9);
		d += ` Q ${xm.toFixed(1)} ${(ym + sag * 2).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
	}
	return d;
}

interface TreeProps {
	x: number;
	base: number;
	height: number;
	width: number;
	mat: Materials;
	tone?: 'light' | 'deep';
	topper?: 'star' | 'bead';
	seed?: number;
}

/** A flocked miniature pine: stacked felt tiers dusted with snow. */
export function Tree({ x, base, height, width, mat, tone = 'light', topper, seed = 1 }: TreeProps) {
	const tiers = 4;
	const top = base - height;
	const coneBottom = base - height * 0.07;
	const random = seeded(seed);
	const layers = Array.from({ length: tiers }, (_, i) => {
		const yTop = top + (coneBottom - top) * i * 0.2;
		const yBottom = top + (coneBottom - top) * (0.32 + i * 0.227);
		const half = (width / 2) * (0.38 + (0.62 * (i + 1)) / tiers);
		return { yTop, yBottom, half };
	});
	return (
		<g>
			<rect
				x={x - width * 0.05}
				y={coneBottom - 2}
				width={width * 0.1}
				height={height * 0.09}
				fill={mat.woodDark}
			/>
			{layers.map(({ yTop, yBottom, half }, i) => (
				<g key={i}>
					<path
						d={`M ${x} ${yTop} L ${x - half} ${yBottom} Q ${x} ${yBottom + height * 0.05} ${x + half} ${yBottom} Z`}
						fill={tone === 'deep' ? mat.pineDeep : mat.pine}
					/>
					{/* Snow resting on the tier's edge, heavier on the lit side. */}
					<path
						d={`M ${x - half - 0.5} ${yBottom + 0.5} Q ${x - half * 0.45} ${yBottom + height * 0.04} ${x - half * (0.05 - random() * 0.25)} ${yBottom + height * 0.022} Q ${x - half * 0.5} ${yBottom - height * 0.004} ${x - half - 0.5} ${yBottom + 0.5} Z`}
						fill={m.snow}
						opacity={0.85}
					/>
				</g>
			))}
			{topper === 'star' && (
				<path
					d={`M ${x} ${top - 9} l 2.6 5.4 5.9 0.8 -4.3 4.1 1 5.9 -5.2 -2.8 -5.2 2.8 1 -5.9 -4.3 -4.1 5.9 -0.8 Z`}
					fill={mat.gold}
				/>
			)}
			{topper === 'bead' && <circle cx={x} cy={top - 3} r={4.5} fill={mat.bauble} />}
		</g>
	);
}

interface CottageProps {
	x: number;
	base: number;
	width: number;
	height: number;
	roofHeight: number;
	mat: Materials;
	windows?: number;
	wall?: 'wood' | 'warm';
	chimney?: boolean;
	wreath?: boolean;
	seed?: number;
}

/** A snow-covered wooden cottage with warmly lit windows and a front gable. */
export function Cottage({
	x,
	base,
	width,
	height,
	roofHeight,
	mat,
	windows = 2,
	wall = 'wood',
	chimney = true,
	wreath = true,
	seed = 3,
}: CottageProps) {
	const eave = base - height;
	const cx = x + width / 2;
	const apex = eave - roofHeight;
	const wallFill = wall === 'wood' ? mat.wood : mat.woodWarm;
	const windowWidth = Math.min(26, width / (windows * 2 + 1.4));
	const windowHeight = windowWidth * 1.15;
	const doorWidth = width * 0.17;
	const gap = (width - windows * windowWidth - doorWidth) / (windows + 2);
	const windowY = eave + height * 0.24;

	const windowXs: number[] = [];
	let cursor = x + gap;
	for (let i = 0; i < windows; i++) {
		if (i === Math.floor(windows / 2)) cursor += doorWidth + gap;
		windowXs.push(cursor);
		cursor += windowWidth + gap;
	}
	const doorX = cx - doorWidth / 2;

	return (
		<g>
			{/* Light from the windows pooling on the snow. */}
			<ellipse cx={cx} cy={base + 6} rx={width * 0.62} ry={14} fill={mat.glow} opacity={0.7} />

			{chimney && (
				<g>
					<rect
						x={cx + width * 0.2}
						y={apex + roofHeight * 0.18}
						width={width * 0.12}
						height={roofHeight * 0.75}
						fill={m.brick}
					/>
					<rect
						x={cx + width * 0.2 - 3}
						y={apex + roofHeight * 0.18 - 6}
						width={width * 0.12 + 6}
						height={9}
						rx={4.5}
						fill={mat.snow}
					/>
				</g>
			)}

			{/* Walls with plank lines. */}
			<g filter={mat.grain}>
				<rect x={x} y={eave} width={width} height={height} fill={wallFill} />
				<path d={`M ${x} ${eave} L ${x + width} ${eave} L ${cx} ${apex + 10} Z`} fill={mat.woodDark} />
			</g>
			{Array.from({ length: Math.floor(height / 9) }, (_, i) => (
				<line
					key={i}
					x1={x}
					x2={x + width}
					y1={eave + 9 * (i + 1)}
					y2={eave + 9 * (i + 1)}
					stroke={m.woodDark}
					strokeOpacity={0.28}
					strokeWidth={1}
				/>
			))}
			{/* Shade where the roof overhangs. */}
			<rect x={x} y={eave} width={width} height={10} fill={m.shadow} opacity={0.28} />

			{/* Round gable window. */}
			<circle cx={cx} cy={eave - roofHeight * 0.32} r={Math.max(5, roofHeight * 0.13)} fill={mat.windowLight} />
			<circle
				cx={cx}
				cy={eave - roofHeight * 0.32}
				r={Math.max(5, roofHeight * 0.13)}
				fill="none"
				stroke={m.woodDark}
				strokeWidth={2.5}
			/>

			{windowXs.map((wx, i) => (
				<g key={i}>
					<rect x={wx} y={windowY} width={windowWidth} height={windowHeight} rx={2} fill={mat.windowLight} />
					<g stroke={m.woodDark} strokeWidth={2.4} fill="none">
						<rect x={wx} y={windowY} width={windowWidth} height={windowHeight} rx={2} />
						<line
							x1={wx + windowWidth / 2}
							x2={wx + windowWidth / 2}
							y1={windowY}
							y2={windowY + windowHeight}
						/>
						<line
							x1={wx}
							x2={wx + windowWidth}
							y1={windowY + windowHeight / 2}
							y2={windowY + windowHeight / 2}
						/>
					</g>
					<rect
						x={wx - 3}
						y={windowY + windowHeight - 1}
						width={windowWidth + 6}
						height={5}
						rx={2.5}
						fill={mat.snow}
					/>
				</g>
			))}

			{/* Door with a small wreath. */}
			<path
				d={`M ${doorX} ${base} L ${doorX} ${base - height * 0.5} Q ${cx} ${base - height * 0.66} ${doorX + doorWidth} ${base - height * 0.5} L ${doorX + doorWidth} ${base} Z`}
				fill="#5A3A28"
			/>
			<circle cx={doorX + doorWidth * 0.78} cy={base - height * 0.24} r={1.6} fill={mat.gold} />
			{wreath && (
				<g>
					<circle
						cx={cx}
						cy={base - height * 0.42}
						r={doorWidth * 0.26}
						fill="none"
						stroke={m.pine}
						strokeWidth={3.4}
					/>
					<circle cx={cx} cy={base - height * 0.42 + doorWidth * 0.26} r={2} fill={m.terracotta} />
				</g>
			)}

			{/* Roof edge and a thick, softly dripping snow cap. */}
			<path
				d={`M ${x - 14} ${eave + 5} L ${cx} ${apex} L ${x + width + 14} ${eave + 5} L ${x + width + 8} ${eave + 10} L ${cx} ${apex + 12} L ${x - 8} ${eave + 10} Z`}
				fill={mat.roof}
			/>
			<path
				d={`M ${x - 24} ${eave + 9} Q ${x - 26} ${eave + 1} ${x - 18} ${eave - 2} L ${cx - 6} ${apex - 13} Q ${cx} ${apex - 17} ${cx + 6} ${apex - 13} L ${x + width + 18} ${eave - 2} Q ${x + width + 26} ${eave + 1} ${x + width + 24} ${eave + 9}${dripPath(
					[x + width + 24, eave + 9],
					[cx, apex + 9],
					6,
					4,
					seed,
				)}${dripPath([cx, apex + 9], [x - 24, eave + 9], 6, 4, seed + 7)} Z`}
				fill={mat.snow}
			/>
			{/* Shaded underside of the snow, for thickness. */}
			<path
				d={`M ${x + width + 24} ${eave + 9}${dripPath([x + width + 24, eave + 9], [cx, apex + 9], 6, 4, seed)}${dripPath([cx, apex + 9], [x - 24, eave + 9], 6, 4, seed + 7)}`}
				fill="none"
				stroke={m.snowShade}
				strokeWidth={2}
				strokeOpacity={0.8}
			/>
		</g>
	);
}

/** A tall tower with a terracotta spire, like a village chapel. */
export function Tower({
	x,
	base,
	width,
	height,
	mat,
}: {
	x: number;
	base: number;
	width: number;
	height: number;
	mat: Materials;
}) {
	const top = base - height;
	const cx = x + width / 2;
	const spire = height * 0.55;
	return (
		<g>
			<rect x={x} y={top} width={width} height={height} fill={mat.woodWarm} filter={mat.grain} />
			<rect x={x} y={top} width={width} height={8} fill={m.shadow} opacity={0.25} />
			<path
				d={`M ${cx - width * 0.18} ${top + height * 0.35} L ${cx - width * 0.18} ${top + height * 0.18} Q ${cx} ${top + height * 0.06} ${cx + width * 0.18} ${top + height * 0.18} L ${cx + width * 0.18} ${top + height * 0.35} Z`}
				fill={mat.windowLight}
				stroke={m.woodDark}
				strokeWidth={2.4}
			/>
			<path
				d={`M ${x - 10} ${top + 4} L ${cx} ${top - spire} L ${x + width + 10} ${top + 4} Z`}
				fill={mat.roof}
			/>
			{Array.from({ length: 5 }, (_, i) => (
				<line
					key={i}
					x1={cx}
					y1={top - spire}
					x2={x - 10 + ((width + 20) * (i + 0.5)) / 5}
					y2={top + 4}
					stroke={m.terracottaDark}
					strokeOpacity={0.35}
					strokeWidth={1}
				/>
			))}
			<path
				d={`M ${x - 16} ${top + 7} Q ${cx} ${top - 12} ${x + width + 16} ${top + 7}${dripPath([x + width + 16, top + 7], [x - 16, top + 7], 6, 3.5, 11)} Z`}
				fill={mat.snow}
			/>
			<circle cx={cx} cy={top - spire - 4} r={5} fill={mat.bauble} />
		</g>
	);
}

/** A hanging bauble on a thread. */
export function Ornament({
	x,
	y,
	r,
	mat,
	thread = true,
}: {
	x: number;
	y: number;
	r: number;
	mat: Materials;
	thread?: boolean;
}) {
	return (
		<g>
			{thread && (
				<line x1={x} x2={x} y1={0} y2={y - r - 4} stroke={m.gold} strokeOpacity={0.55} strokeWidth={1} />
			)}
			<rect x={x - r * 0.28} y={y - r - 5} width={r * 0.56} height={6} rx={1.5} fill={mat.gold} />
			<circle cx={x} cy={y} r={r} fill={mat.bauble} />
			{/* Painted band, like a vintage glass ornament. */}
			<path
				d={`M ${x - r * 0.96} ${y + r * 0.1} Q ${x} ${y + r * 0.42} ${x + r * 0.96} ${y + r * 0.1}`}
				stroke={m.ceramic}
				strokeOpacity={0.55}
				strokeWidth={r * 0.12}
				fill="none"
			/>
			<ellipse
				cx={x - r * 0.38}
				cy={y - r * 0.4}
				rx={r * 0.22}
				ry={r * 0.13}
				fill="#FBE9DA"
				opacity={0.55}
				transform={`rotate(-35 ${x - r * 0.38} ${y - r * 0.4})`}
			/>
		</g>
	);
}

/** A little wrapped present with a fabric ribbon. */
export function Present({
	x,
	base,
	size,
	mat,
	ribbon = m.wool,
}: {
	x: number;
	base: number;
	size: number;
	mat: Materials;
	ribbon?: string;
}) {
	const top = base - size;
	return (
		<g>
			<rect x={x} y={top} width={size} height={size} rx={2} fill={mat.felt} filter={mat.fibre} />
			<rect x={x + size * 0.42} y={top} width={size * 0.16} height={size} fill={ribbon} />
			<rect x={x} y={top + size * 0.42} width={size} height={size * 0.16} fill={ribbon} opacity={0.92} />
			<ellipse
				cx={x + size * 0.36}
				cy={top - 2}
				rx={size * 0.18}
				ry={size * 0.1}
				fill={ribbon}
				transform={`rotate(-20 ${x + size * 0.36} ${top - 2})`}
			/>
			<ellipse
				cx={x + size * 0.64}
				cy={top - 2}
				rx={size * 0.18}
				ry={size * 0.1}
				fill={ribbon}
				transform={`rotate(20 ${x + size * 0.64} ${top - 2})`}
			/>
		</g>
	);
}

/** Static snow specks scattered over a scene. */
export function SnowSpecks({
	width,
	height,
	count,
	seed = 5,
}: {
	width: number;
	height: number;
	count: number;
	seed?: number;
}) {
	const random = seeded(seed);
	return (
		<g fill={m.snow}>
			{Array.from({ length: count }, (_, i) => (
				<circle
					key={i}
					cx={random() * width}
					cy={random() * height}
					r={0.8 + random() * 1.8}
					opacity={0.25 + random() * 0.55}
				/>
			))}
		</g>
	);
}
