import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../lib/hooks';
import { color } from '../theme/tokens';

const CONFETTI = [color.terracottaLight, color.ivory, color.gold, color.sage, '#C97B63'];

/**
 * A short, gentle burst: warm gold specks drifting up from the gift and a little paper confetti
 * falling. Runs once for about four seconds; nothing at all with reduced motion.
 */
export function Celebration({ originY = 0.45 }: { originY?: number }) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const reducedMotion = usePrefersReducedMotion();

	useEffect(() => {
		const canvas = canvasRef.current;
		const context = canvas?.getContext('2d');
		if (!canvas || !context || reducedMotion) return;

		const ratio = Math.min(window.devicePixelRatio || 1, 2);
		const width = canvas.clientWidth;
		const height = canvas.clientHeight;
		canvas.width = width * ratio;
		canvas.height = height * ratio;
		context.setTransform(ratio, 0, 0, ratio, 0, 0);

		const cx = width / 2;
		const cy = height * originY;
		const sparks = Array.from({ length: 70 }, () => {
			const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
			const speed = 1.2 + Math.random() * 3.2;
			return {
				x: cx + (Math.random() - 0.5) * 60,
				y: cy,
				vx: Math.cos(angle) * speed,
				vy: Math.sin(angle) * speed,
				r: 0.8 + Math.random() * 2,
				life: 0,
				max: 90 + Math.random() * 120,
			};
		});
		const paper = Array.from({ length: 46 }, () => ({
			x: cx + (Math.random() - 0.5) * width * 0.5,
			y: cy - 40 - Math.random() * 120,
			vx: (Math.random() - 0.5) * 2.4,
			vy: -2.5 - Math.random() * 3,
			w: 5 + Math.random() * 5,
			h: 3 + Math.random() * 3,
			rotation: Math.random() * Math.PI,
			spin: (Math.random() - 0.5) * 0.2,
			color: CONFETTI[Math.floor(Math.random() * CONFETTI.length)],
		}));

		let frame = 0;
		let tick = 0;
		const draw = () => {
			tick++;
			context.clearRect(0, 0, width, height);

			for (const spark of sparks) {
				spark.life++;
				spark.x += spark.vx;
				spark.y += spark.vy;
				spark.vx *= 0.985;
				spark.vy = spark.vy * 0.985 + 0.012;
				const fade = Math.max(0, 1 - spark.life / spark.max);
				context.globalAlpha = fade * 0.9;
				context.fillStyle = color.goldLight;
				context.beginPath();
				context.arc(spark.x, spark.y, spark.r, 0, Math.PI * 2);
				context.fill();
			}

			for (const piece of paper) {
				piece.vy = Math.min(piece.vy + 0.07, 2.2);
				piece.vx *= 0.99;
				piece.x += piece.vx + Math.sin((tick + piece.w * 10) / 18) * 0.4;
				piece.y += piece.vy;
				piece.rotation += piece.spin;
				context.globalAlpha = Math.max(0, 1 - tick / 260);
				context.save();
				context.translate(piece.x, piece.y);
				context.rotate(piece.rotation);
				context.scale(1, Math.cos(tick / 8 + piece.w));
				context.fillStyle = piece.color;
				context.fillRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
				context.restore();
			}

			if (tick < 260) frame = requestAnimationFrame(draw);
		};
		frame = requestAnimationFrame(draw);
		return () => cancelAnimationFrame(frame);
	}, [originY, reducedMotion]);

	if (reducedMotion) return null;
	return (
		<canvas
			ref={canvasRef}
			aria-hidden="true"
			style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 2 }}
		/>
	);
}
