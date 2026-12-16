import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { devApi } from './server/vitePlugin.ts';

export default defineConfig({
	plugins: [react(), devApi()],
	build: {
		target: 'es2022',
		sourcemap: false,
		// The main chunk is React, MUI and the app shell (~230 kB gzipped), shared by every screen.
		// Pages load on demand (see App.tsx).
		chunkSizeWarningLimit: 800,
	},
	test: {
		environment: 'node',
		include: ['**/*.test.{ts,tsx}'],
		exclude: ['node_modules', 'dist'],
	},
});
