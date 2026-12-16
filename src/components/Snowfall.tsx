import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../lib/hooks';
import { color } from '../theme/tokens';

/**
 * Slow, sparse snow drifting behind every screen (it sits under the content, so it never covers
 * text or buttons). Drawn on one canvas, paused when the tab is hidden,
 * and switched off entirely when the person prefers reduced motion.
 */
export function Snowfall({ density = 1 }: { density?: number }) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const reducedMotion = usePrefersReducedMotion();

	useEffect(() => {
		const canvas = canvasRef.current;
		const context = canvas?.getContext('2d');
		if (!canvas || !context || reducedMotion) return;

		let width = 0;
		let height = 0;
		const ratio = Math.min(window.devicePixelRatio || 1, 2);
		const resize = () => {
			width = canvas.clientWidth;
			height = canvas.clientHeight;
			canvas.width = width * ratio;
			canvas.height = height * ratio;
			context.setTransform(ratio, 0, 0, ratio, 0, 0);
		};
		resize();

		const count = Math.round(Math.min(70, (width * height) / 16000) * density);
		const flakes = Array.from({ length: count }, () => ({
			x: Math.random() * width,
			y: Math.random() * height,
			r: 0.6 + Math.random() * 1.9,
			speed: 0.12 + Math.random() * 0.35,
			drift: Math.random() * Math.PI * 2,
			alpha: 0.18 + Math.random() * 0.45,
		}));

		let frame = 0;
		let last = performance.now();
		const tick = (time: number) => {
			const delta = Math.min(50, time - last) / 16.7;
			last = time;
			context.clearRect(0, 0, width, height);
			context.fillStyle = color.ivory;
			for (const flake of flakes) {
				flake.y += flake.speed * delta;
				flake.drift += 0.008 * delta;
				flake.x += Math.sin(flake.drift) * 0.18 * delta;
				if (flake.y > height + 4) {
					flake.y = -4;
					flake.x = Math.random() * width;
				}
				context.globalAlpha = flake.alpha;
				context.beginPath();
				context.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
				context.fill();
			}
			frame = requestAnimationFrame(tick);
		};

		const start = () => {
			cancelAnimationFrame(frame);
			last = performance.now();
			frame = requestAnimationFrame(tick);
		};
		const onVisibility = () => (document.hidden ? cancelAnimationFrame(frame) : start());
		start();
		window.addEventListener('resize', resize);
		document.addEventListener('visibilitychange', onVisibility);
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener('resize', resize);
			document.removeEventListener('visibilitychange', onVisibility);
		};
	}, [density, reducedMotion]);

	if (reducedMotion) return null;
	return (
		<canvas
			ref={canvasRef}
			aria-hidden="true"
			style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: -1 }}
		/>
	);
}
