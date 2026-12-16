import { useSyncExternalStore } from 'react';

/**
 * Quiet background music: a royalty-free Christmas track (public/music/christmas.mp3, from
 * Pixabay) looping softly.
 *
 * Browsers only allow sound after the person has interacted with the page, so the music starts
 * on the first tap or key press. The music button switches it off, and the choice is remembered.
 * The file is only downloaded once the music actually starts.
 */

const SOURCE = '/music/christmas.mp3';
const STORAGE_KEY = 'secret-santa:music';
const VOLUME = 0.25;
const FADE_MS = 1200;

type Listener = () => void;
const listeners = new Set<Listener>();
const notify = () => listeners.forEach((listener) => listener());

let enabled = readEnabled();
let playing = false;
let audio: HTMLAudioElement | null = null;
let fadeTimer: number | undefined;

function readEnabled(): boolean {
	try {
		return localStorage.getItem(STORAGE_KEY) !== 'off';
	} catch {
		return true;
	}
}

function element(): HTMLAudioElement {
	if (!audio) {
		audio = new Audio(SOURCE);
		audio.loop = true;
		audio.preload = 'none';
		audio.volume = 0;
	}
	return audio;
}

/** Moves the volume smoothly to `target`, then calls `done`. */
function fadeTo(target: number, done?: () => void) {
	const player = element();
	window.clearInterval(fadeTimer);
	const start = player.volume;
	const steps = 24;
	let step = 0;
	fadeTimer = window.setInterval(() => {
		step++;
		player.volume = Math.min(1, Math.max(0, start + ((target - start) * step) / steps));
		if (step >= steps) {
			window.clearInterval(fadeTimer);
			done?.();
		}
	}, FADE_MS / steps);
}

function play() {
	if (playing || !enabled || document.hidden) return;
	const player = element();
	playing = true;
	notify();
	player
		.play()
		// Switched off while it was starting: stop instead of fading in.
		.then(() => (playing ? fadeTo(VOLUME) : player.pause()))
		.catch(() => {
			// Blocked (no interaction yet) or the file could not load: try again on the next tap.
			playing = false;
			notify();
		});
}

function pause() {
	if (!playing || !audio) return;
	playing = false;
	notify();
	const player = audio;
	fadeTo(0, () => !playing && player.pause());
}

export function setMusicEnabled(next: boolean) {
	enabled = next;
	try {
		localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
	} catch {
		// Not remembered; the choice still applies for this visit.
	}
	if (next) play();
	else pause();
	notify();
}

if (typeof window !== 'undefined') {
	// Sound may only start after the person interacts with the page.
	const unlock = () => enabled && play();
	window.addEventListener('pointerdown', unlock, { capture: true });
	window.addEventListener('keydown', unlock, { capture: true });
	// Quiet while the app is in the background; back on when it returns.
	document.addEventListener('visibilitychange', () => (document.hidden ? pause() : enabled && audio && play()));
}

export function useMusic() {
	const subscribe = (listener: Listener) => {
		listeners.add(listener);
		return () => listeners.delete(listener);
	};
	const isEnabled = useSyncExternalStore(
		subscribe,
		() => enabled,
		() => enabled,
	);
	const isPlaying = useSyncExternalStore(
		subscribe,
		() => playing,
		() => false,
	);
	return { enabled: isEnabled, playing: isPlaying, setEnabled: setMusicEnabled };
}
