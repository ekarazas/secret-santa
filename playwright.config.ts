import { defineConfig } from '@playwright/test';

const PORT = 5190;

/**
 * End-to-end tests: real browsers against the dev server (app + in-memory API).
 * Uses the installed Google Chrome by default; set PW_CHANNEL=chromium to use Playwright's own
 * browser instead (after `yarn playwright install chromium`).
 */
export default defineConfig({
	testDir: 'e2e',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 1 : 0,
	timeout: 60_000,
	expect: { timeout: 10_000 },
	reporter: process.env.CI ? 'github' : [['list'], ['html', { open: 'never' }]],
	use: {
		baseURL: `http://localhost:${PORT}`,
		channel: process.env.PW_CHANNEL === 'chromium' ? undefined : (process.env.PW_CHANNEL ?? 'chrome'),
		// The reveal animation is skipped with reduced motion, which keeps tests fast and stable.
		reducedMotion: 'reduce',
		locale: 'en-GB',
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure',
	},
	projects: [
		{ name: 'desktop', use: { viewport: { width: 1280, height: 860 } } },
		{ name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
	],
	webServer: {
		command: `yarn vite --port ${PORT} --strictPort --bypass-lock`,
		url: `http://localhost:${PORT}`,
		reuseExistingServer: false,
		timeout: 60_000,
	},
});
