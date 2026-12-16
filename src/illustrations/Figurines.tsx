import { material as m } from '../theme/tokens';
import { MaterialDefs, useMaterials } from './materials';
import { Cottage, SnowSpecks, Tree } from './parts';

interface IllustrationProps {
	className?: string;
	title?: string;
}

const a11y = (title?: string) =>
	title
		? { role: 'img' as const, 'aria-label': title }
		: { 'aria-hidden': true as const, focusable: 'false' as const };

/** A turned-wood peg-doll Santa with a felt coat and a woolly beard. */
export function PegSanta({ className, title }: IllustrationProps) {
	const mat = useMaterials();
	return (
		<svg viewBox="0 0 120 200" className={className} {...a11y(title)}>
			<MaterialDefs materials={mat} />
			<ellipse cx="60" cy="186" rx="40" ry="7" fill={m.shadow} opacity="0.45" filter={mat.soften} />
			{/* Felt coat on a wooden peg body. */}
			<path
				d="M34 100 Q32 172 40 182 Q60 190 80 182 Q88 172 86 100 Q60 88 34 100 Z"
				fill={mat.felt}
				filter={mat.fibre}
			/>
			<path d="M38 172 Q60 182 82 172 L83 181 Q60 191 37 181 Z" fill={mat.wool} />
			<rect x="56" y="104" width="8" height="70" fill={mat.wool} />
			<rect x="35" y="134" width="50" height="8" rx="2" fill="#3A2A22" />
			<rect x="54" y="132" width="12" height="12" rx="2" fill="none" stroke={mat.gold} strokeWidth="2.4" />
			{/* Arms. */}
			<path d="M36 108 Q26 128 34 146" stroke={m.felt} strokeWidth="11" strokeLinecap="round" fill="none" />
			<path d="M84 108 Q94 128 86 146" stroke={m.felt} strokeWidth="11" strokeLinecap="round" fill="none" />
			<circle cx="34" cy="148" r="6.5" fill={mat.wool} />
			<circle cx="86" cy="148" r="6.5" fill={mat.wool} />
			{/* Wooden head. */}
			<circle cx="60" cy="68" r="25" fill={mat.skin} />
			{/* Woolly beard and moustache. */}
			<path
				d="M37 70 Q36 96 48 106 Q54 112 60 108 Q66 112 72 106 Q84 96 83 70 Q76 82 60 80 Q44 82 37 70 Z"
				fill={mat.wool}
				filter={mat.fibre}
			/>
			<path d="M48 78 Q54 72 60 77 Q66 72 72 78 Q66 84 60 80 Q54 84 48 78 Z" fill="#F7EEE2" />
			<circle cx="60" cy="74" r="3.6" fill="#D98F78" />
			<circle cx="52" cy="66" r="2.1" fill="#2E2320" />
			<circle cx="68" cy="66" r="2.1" fill="#2E2320" />
			<circle cx="47" cy="72" r="3.5" fill="#D98F78" opacity="0.45" />
			<circle cx="73" cy="72" r="3.5" fill="#D98F78" opacity="0.45" />
			{/* Felt hat with a wool pompom. */}
			<path d="M36 56 Q40 22 66 14 Q90 10 96 36 Q88 30 80 34 Q86 46 84 56 Z" fill={mat.felt} filter={mat.fibre} />
			<path d="M34 54 Q60 46 86 54 L86 61 Q60 54 34 61 Z" fill={mat.wool} />
			<circle cx="96" cy="38" r="8" fill={mat.wool} filter={mat.fibre} />
		</svg>
	);
}

/** A carved wooden reindeer with a felt saddle blanket, peeking over a ledge when `peek` is set. */
export function WoodenReindeer({ className, title, peek = false }: IllustrationProps & { peek?: boolean }) {
	const mat = useMaterials();
	if (peek) {
		return (
			<svg viewBox="0 0 200 130" className={className} {...a11y(title)}>
				<MaterialDefs materials={mat} />
				{/* Antlers. */}
				<g stroke={mat.woodDark} strokeWidth="6" strokeLinecap="round" fill="none">
					<path d="M78 46 Q66 26 70 8 M70 26 Q58 22 54 12 M74 36 Q62 36 56 30" />
					<path d="M122 46 Q134 26 130 8 M130 26 Q142 22 146 12 M126 36 Q138 36 144 30" />
				</g>
				{/* Ears. */}
				<ellipse cx="66" cy="58" rx="15" ry="7" fill={mat.wood} transform="rotate(-25 66 58)" />
				<ellipse cx="134" cy="58" rx="15" ry="7" fill={mat.wood} transform="rotate(25 134 58)" />
				{/* Head. */}
				<path
					d="M72 50 Q100 30 128 50 Q138 80 122 104 L78 104 Q62 80 72 50 Z"
					fill={mat.wood}
					filter={mat.grain}
				/>
				<ellipse cx="100" cy="92" rx="22" ry="16" fill={mat.woodWarm} />
				<circle cx="100" cy="84" r="8.5" fill={mat.bauble} />
				<circle cx="86" cy="66" r="3.4" fill="#2E2320" />
				<circle cx="114" cy="66" r="3.4" fill="#2E2320" />
				<circle cx="87" cy="65" r="1" fill={m.snow} />
				<circle cx="115" cy="65" r="1" fill={m.snow} />
				{/* Felt scarf. */}
				<path d="M74 102 Q100 112 126 102 L128 112 Q100 122 72 112 Z" fill={mat.felt} />
				{/* Hooves resting on the ledge. */}
				<ellipse cx="62" cy="118" rx="13" ry="8" fill={mat.woodDark} />
				<ellipse cx="138" cy="118" rx="13" ry="8" fill={mat.woodDark} />
			</svg>
		);
	}
	return (
		<svg viewBox="0 0 180 170" className={className} {...a11y(title)}>
			<MaterialDefs materials={mat} />
			<ellipse cx="88" cy="160" rx="62" ry="6" fill={m.shadow} opacity="0.45" filter={mat.soften} />
			{/* Legs. */}
			<g fill={mat.woodDark}>
				<rect x="44" y="108" width="10" height="48" rx="4" />
				<rect x="60" y="108" width="10" height="48" rx="4" />
				<rect x="104" y="108" width="10" height="48" rx="4" />
				<rect x="120" y="108" width="10" height="48" rx="4" />
			</g>
			{/* Body and neck. */}
			<rect x="36" y="80" width="104" height="40" rx="20" fill={mat.wood} filter={mat.grain} />
			<path d="M118 92 Q124 62 132 50 L146 56 Q142 76 138 96 Z" fill={mat.wood} />
			{/* Head. */}
			<ellipse cx="146" cy="50" rx="18" ry="13" fill={mat.wood} transform="rotate(-12 146 50)" />
			<circle cx="162" cy="52" r="5" fill={mat.bauble} />
			<circle cx="146" cy="45" r="2" fill="#2E2320" />
			<ellipse cx="134" cy="40" rx="8" ry="3.5" fill={mat.woodDark} transform="rotate(-30 134 40)" />
			<g stroke={mat.woodDark} strokeWidth="4" strokeLinecap="round" fill="none">
				<path d="M140 38 Q134 20 140 8 M137 24 Q128 20 126 12" />
				<path d="M148 37 Q152 20 162 12 M152 24 Q160 24 166 20" />
			</g>
			{/* Tail. */}
			<circle cx="36" cy="88" r="7" fill={mat.wool} />
			{/* Felt saddle blanket with wool trim and a tiny bell. */}
			<path d="M64 78 L112 78 L116 108 L60 108 Z" fill={mat.felt} filter={mat.fibre} />
			<path d="M60 104 L116 104 L117 110 L59 110 Z" fill={mat.wool} />
			<path d="M122 76 Q130 84 140 78" stroke={m.felt} strokeWidth="6" fill="none" strokeLinecap="round" />
			<circle cx="131" cy="86" r="4" fill={mat.gold} />
		</svg>
	);
}

/**
 * The reveal gift: textured wrapping paper and a linen ribbon. Parts carry class names so the
 * reveal can untie the bow, slide the ribbon away and lift the lid.
 */
export function GiftBox({ className, title }: IllustrationProps) {
	const mat = useMaterials();
	const paper = mat.ref('paper');
	return (
		<svg viewBox="0 0 320 320" className={className} {...a11y(title)} overflow="visible">
			<MaterialDefs materials={mat} />
			<defs>
				{/* Wrapping paper: terracotta with a printed pattern of tiny stars and dots. */}
				<pattern id={paper} width="26" height="26" patternUnits="userSpaceOnUse">
					<rect width="26" height="26" fill={m.felt} />
					<path
						d="M6 4 L7.1 6.4 L9.6 7.5 L7.1 8.6 L6 11 L4.9 8.6 L2.4 7.5 L4.9 6.4 Z"
						fill={m.wool}
						opacity="0.5"
					/>
					<circle cx="19" cy="18" r="1.4" fill={m.wool} opacity="0.45" />
				</pattern>
				<linearGradient id={mat.ref('paperShade')} x1="0" y1="0" x2="1" y2="1">
					<stop offset="0" stopColor="#fff" stopOpacity="0.12" />
					<stop offset="0.6" stopColor="#000" stopOpacity="0" />
					<stop offset="1" stopColor="#000" stopOpacity="0.28" />
				</linearGradient>
				<linearGradient id={mat.ref('linen')} x1="0" y1="0" x2="1" y2="0">
					<stop offset="0" stopColor="#E3D2BC" />
					<stop offset="0.5" stopColor="#F2E6D6" />
					<stop offset="1" stopColor="#CDB9A0" />
				</linearGradient>
			</defs>

			<ellipse
				className="gift-shadow"
				cx="166"
				cy="290"
				rx="118"
				ry="14"
				fill={m.shadow}
				opacity="0.5"
				filter={mat.soften}
			/>
			<circle className="gift-glow" cx="164" cy="150" r="120" fill={mat.glow} opacity="0" />

			<g className="gift-body">
				{/* Box: front and right side. */}
				<rect x="64" y="160" width="176" height="122" fill={`url(#${paper})`} filter={mat.fibre} />
				<rect x="64" y="160" width="176" height="122" fill={`url(#${mat.ref('paperShade')})`} />
				<path d="M240 160 L270 144 L270 262 L240 282 Z" fill={m.terracottaDark} />
				<path d="M240 160 L270 144 L270 262 L240 282 Z" fill={`url(#${paper})`} opacity="0.35" />
				{/* Inside of the box, seen once the lid is gone. */}
				<path d="M64 160 L94 144 L270 144 L240 160 Z" fill="#5A2A20" />
				<g className="gift-ribbon">
					<rect x="140" y="160" width="26" height="122" fill={`url(#${mat.ref('linen')})`} />
					<path d="M246 157 L262 148 L262 266 L246 277 Z" fill="#CDB9A0" />
				</g>
			</g>

			<g className="gift-lid">
				<path d="M56 128 L88 110 L280 110 L248 128 Z" fill={`url(#${paper})`} />
				<path d="M56 128 L88 110 L280 110 L248 128 Z" fill="#fff" opacity="0.1" />
				<rect x="56" y="128" width="192" height="38" fill={`url(#${paper})`} filter={mat.fibre} />
				<rect x="56" y="128" width="192" height="38" fill={`url(#${mat.ref('paperShade')})`} />
				<path d="M248 128 L280 110 L280 146 L248 166 Z" fill={m.terracottaDark} />
				<rect x="56" y="164" width="192" height="5" fill={m.shadow} opacity="0.25" />
				<g className="gift-ribbon">
					<rect x="139" y="128" width="28" height="38" fill={`url(#${mat.ref('linen')})`} />
					<path d="M139 128 L167 128 L199 110 L171 110 Z" fill="#EADBC7" />
					<path d="M64 124 L248 124 L262 116 L78 116 Z" fill="#EADBC7" opacity="0.95" />
					<path d="M248 136 L280 118 L280 128 L248 146 Z" fill="#CDB9A0" />
				</g>
			</g>

			<g className="gift-bow">
				<g transform="translate(168 116) scale(1.75) translate(-168 -116)">
					{/* Linen bow: two soft loops, a knot and trailing tails. */}
					<path
						d="M168 116 Q142 128 134 112 Q122 88 150 88 Q164 92 168 116 Z"
						fill={`url(#${mat.ref('linen')})`}
					/>
					<path
						d="M168 116 Q196 128 206 110 Q216 86 188 88 Q172 92 168 116 Z"
						fill={`url(#${mat.ref('linen')})`}
					/>
					<path d="M150 96 Q156 104 166 112" stroke="#BFA88C" strokeWidth="1.5" fill="none" />
					<path d="M188 96 Q180 104 170 112" stroke="#BFA88C" strokeWidth="1.5" fill="none" />
					<path d="M164 118 Q150 136 140 146 L148 150 Q158 138 168 122 Z" fill="#DCC8AF" />
					<path d="M172 118 Q186 134 198 142 L192 148 Q180 136 168 122 Z" fill="#DCC8AF" />
					<ellipse cx="168" cy="114" rx="10" ry="8" fill="#E6D6C1" />
				</g>
			</g>
		</svg>
	);
}

/** A snow globe with a tiny cottage inside, on a turned-wood base. */
export function SnowGlobe({ className, title }: IllustrationProps) {
	const mat = useMaterials();
	const clip = mat.ref('globeClip');
	return (
		<svg viewBox="0 0 240 270" className={className} {...a11y(title)}>
			<MaterialDefs materials={mat} />
			<defs>
				<clipPath id={clip}>
					<circle cx="120" cy="116" r="96" />
				</clipPath>
				<radialGradient id={mat.ref('glass')} cx="0.4" cy="0.35" r="0.75">
					<stop offset="0" stopColor="#3C5A52" stopOpacity="0.55" />
					<stop offset="1" stopColor="#142626" stopOpacity="0.85" />
				</radialGradient>
			</defs>
			<ellipse cx="120" cy="258" rx="92" ry="8" fill={m.shadow} opacity="0.5" filter={mat.soften} />
			<circle cx="120" cy="116" r="96" fill={`url(#${mat.ref('glass')})`} />
			<g clipPath={`url(#${clip})`}>
				<circle cx="120" cy="150" r="80" fill={mat.glow} opacity="0.8" />
				<Tree x={56} base={186} height={92} width={44} mat={mat} seed={21} />
				<Tree x={186} base={188} height={78} width={38} mat={mat} topper="bead" seed={23} />
				<Cottage
					x={84}
					base={190}
					width={74}
					height={44}
					roofHeight={34}
					mat={mat}
					windows={2}
					wall="warm"
					seed={4}
				/>
				<path d="M20 190 Q70 176 120 186 Q170 176 220 190 L220 240 L20 240 Z" fill={mat.snow} />
				<SnowSpecks width={240} height={200} count={36} seed={9} />
			</g>
			{/* Glass highlights. */}
			<path
				d="M58 66 Q80 34 122 26"
				stroke={m.snow}
				strokeOpacity="0.4"
				strokeWidth="6"
				strokeLinecap="round"
				fill="none"
			/>
			<circle cx="196" cy="90" r="5" fill={m.snow} opacity="0.25" />
			<circle cx="120" cy="116" r="96" fill="none" stroke={m.snow} strokeOpacity="0.18" strokeWidth="2" />
			{/* Turned wooden base with a gold band. */}
			<path d="M40 206 Q120 222 200 206 L214 250 Q120 266 26 250 Z" fill={mat.wood} filter={mat.grain} />
			<path d="M36 222 Q120 238 204 222 L206 230 Q120 246 34 230 Z" fill={mat.gold} />
		</svg>
	);
}

/** A single vintage ornament, for small empty states. */
export function OrnamentIllustration({ className, title }: IllustrationProps) {
	const mat = useMaterials();
	return (
		<svg viewBox="0 0 80 110" className={className} {...a11y(title)}>
			<MaterialDefs materials={mat} />
			<line x1="40" y1="0" x2="40" y2="28" stroke={m.gold} strokeOpacity="0.6" />
			<rect x="32" y="26" width="16" height="10" rx="2" fill={mat.gold} />
			<circle cx="40" cy="68" r="32" fill={mat.bauble} />
			<path d="M9 72 Q40 88 71 72" stroke={m.ceramic} strokeOpacity="0.55" strokeWidth="4" fill="none" />
			<path d="M14 58 Q40 70 66 58" stroke={m.ceramic} strokeOpacity="0.3" strokeWidth="2" fill="none" />
			<ellipse cx="28" cy="52" rx="7" ry="4" fill="#FBE9DA" opacity="0.5" transform="rotate(-35 28 52)" />
		</svg>
	);
}
