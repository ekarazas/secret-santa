import { useEffect, useState, useSyncExternalStore } from 'react';

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

/** True when the person asked their system for less motion. */
export function usePrefersReducedMotion(): boolean {
	return useSyncExternalStore(
		(onChange) => {
			const query = window.matchMedia(reducedMotionQuery);
			query.addEventListener('change', onChange);
			return () => query.removeEventListener('change', onChange);
		},
		() => window.matchMedia(reducedMotionQuery).matches,
		() => false,
	);
}

/** Days, hours and minutes until `target`, updated every 15 seconds. */
export function useCountdown(target: Date) {
	const [now, setNow] = useState(() => Date.now());
	useEffect(() => {
		const timer = window.setInterval(() => setNow(Date.now()), 15_000);
		return () => window.clearInterval(timer);
	}, []);
	const remaining = Math.max(0, target.getTime() - now);
	const totalMinutes = Math.floor(remaining / 60_000);
	return {
		done: remaining === 0,
		/** More than a day since it started. */
		over: now - target.getTime() > 24 * 60 * 60 * 1000,
		days: Math.floor(totalMinutes / (60 * 24)),
		hours: Math.floor(totalMinutes / 60) % 24,
		minutes: totalMinutes % 60,
	};
}

/** Copies text and reports success for a moment, for "Copied" feedback. */
export function useCopy(resetAfter = 2000) {
	const [copied, setCopied] = useState(false);
	useEffect(() => {
		if (!copied) return;
		const timer = window.setTimeout(() => setCopied(false), resetAfter);
		return () => window.clearTimeout(timer);
	}, [copied, resetAfter]);
	const copy = async (text: string) => {
		try {
			await navigator.clipboard.writeText(text);
			setCopied(true);
			return true;
		} catch {
			return false;
		}
	};
	return { copied, copy };
}
