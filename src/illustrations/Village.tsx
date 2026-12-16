import { material as m } from '../theme/tokens';
import { MaterialDefs, useMaterials } from './materials';
import { Cottage, Ornament, Present, SnowSpecks, Tower, Tree } from './parts';

const SHELF = 318;

/**
 * The welcome scene: a miniature Christmas village on a snowy shelf at dusk, with warm windows,
 * flocked pines and vintage ornaments hanging from above.
 */
export function Village({ className }: { className?: string }) {
	const mat = useMaterials();

	// Scalloped front edge of the snow blanket, like icing on a shelf.
	const scallops = (() => {
		const left = 24;
		const right = 776;
		const count = 26;
		const step = (right - left) / count;
		let d = `M ${left} ${SHELF + 4} L ${left} ${SHELF + 30}`;
		for (let i = 0; i < count; i++) {
			const x0 = left + i * step;
			d += ` Q ${x0 + step / 2} ${SHELF + 30 + step * 0.62} ${x0 + step} ${SHELF + 30}`;
		}
		return `${d} L ${right} ${SHELF + 4} Z`;
	})();

	return (
		<svg viewBox="0 0 800 400" className={className} role="img" aria-hidden="true" focusable="false">
			<MaterialDefs materials={mat} />

			{/* Contact shadow under the shelf. */}
			<ellipse cx={400} cy={SHELF + 62} rx={360} ry={18} fill={m.shadow} opacity={0.55} filter={mat.soften} />

			{/* Hanging ornaments. */}
			<Ornament x={112} y={64} r={13} mat={mat} />
			<Ornament x={572} y={34} r={10} mat={mat} />
			<Ornament x={690} y={96} r={15} mat={mat} />
			<Ornament x={300} y={22} r={8} mat={mat} />

			<SnowSpecks width={800} height={300} count={46} />

			{/* Back row of trees. */}
			<g opacity={0.92}>
				<Tree x={58} base={SHELF} height={170} width={70} mat={mat} tone="deep" seed={2} />
				<Tree x={196} base={SHELF - 6} height={150} width={62} mat={mat} tone="deep" seed={4} />
				<Tree x={318} base={SHELF} height={176} width={66} mat={mat} tone="deep" seed={6} />
				<Tree x={444} base={SHELF - 4} height={140} width={58} mat={mat} tone="deep" seed={8} />
				<Tree x={742} base={SHELF} height={160} width={66} mat={mat} tone="deep" seed={10} />
			</g>

			{/* Cottages. */}
			<Cottage x={96} base={SHELF} width={150} height={74} roofHeight={58} mat={mat} windows={2} seed={3} />
			<Cottage
				x={352}
				base={SHELF}
				width={86}
				height={58}
				roofHeight={44}
				mat={mat}
				windows={2}
				wall="warm"
				chimney={false}
				seed={5}
			/>
			<Tower x={612} base={SHELF - 70} width={64} height={86} mat={mat} />
			<Cottage
				x={480}
				base={SHELF}
				width={220}
				height={86}
				roofHeight={64}
				mat={mat}
				windows={4}
				wall="warm"
				seed={9}
			/>

			{/* Front trees. */}
			<Tree x={30} base={SHELF + 6} height={120} width={52} mat={mat} topper="bead" seed={12} />
			<Tree x={276} base={SHELF + 8} height={96} width={44} mat={mat} seed={14} />
			<Tree x={458} base={SHELF + 8} height={84} width={40} mat={mat} topper="star" seed={16} />
			<Tree x={760} base={SHELF + 8} height={110} width={48} mat={mat} seed={18} />

			{/* Lamp post with a warm halo. */}
			<g>
				<circle cx={318} cy={SHELF - 58} r={22} fill={mat.glow} />
				<rect x={316.5} y={SHELF - 52} width={3} height={52} fill={m.woodDark} />
				<rect
					x={311}
					y={SHELF - 66}
					width={14}
					height={14}
					rx={2}
					fill={mat.windowLight}
					stroke={m.woodDark}
					strokeWidth={2}
				/>
				<path d={`M 309 ${SHELF - 66} L 318 ${SHELF - 74} L 327 ${SHELF - 66} Z`} fill={mat.snow} />
			</g>

			{/* Ground snow, burying the bases a little. */}
			<path
				d={`M 24 ${SHELF + 6} Q 90 ${SHELF - 8} 170 ${SHELF + 2} Q 260 ${SHELF - 10} 350 ${SHELF + 1} Q 450 ${SHELF - 9} 540 ${SHELF + 2} Q 640 ${SHELF - 10} 776 ${SHELF + 4} L 776 ${SHELF + 10} L 24 ${SHELF + 10} Z`}
				fill={mat.snow}
			/>

			{/* A sled of presents in front of the big house. */}
			<g>
				<path
					d={`M 536 ${SHELF + 6} Q 532 ${SHELF - 2} 540 ${SHELF - 2} L 604 ${SHELF - 2} Q 614 ${SHELF - 2} 614 ${SHELF - 10}`}
					stroke={m.woodDark}
					strokeWidth={3}
					fill="none"
					strokeLinecap="round"
				/>
				<rect x={542} y={SHELF - 18} width={64} height={14} rx={3} fill={mat.felt} />
				<Present x={548} base={SHELF - 18} size={18} mat={mat} />
				<Present x={570} base={SHELF - 18} size={24} mat={mat} ribbon={m.gold} />
				<Present x={596} base={SHELF - 18} size={14} mat={mat} />
			</g>

			{/* Snow blanket with a scalloped front. */}
			<path d={scallops} fill={mat.snowSide} />
			<rect x={24} y={SHELF + 4} width={752} height={6} fill={mat.snow} />
		</svg>
	);
}
