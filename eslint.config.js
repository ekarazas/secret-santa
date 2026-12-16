import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
	{ ignores: ['dist', '.netlify', 'node_modules'] },
	{
		extends: [js.configs.recommended, ...tseslint.configs.recommended],
		files: ['**/*.{ts,tsx}'],
		languageOptions: { ecmaVersion: 2022, globals: { ...globals.browser, ...globals.node } },
		rules: {
			'@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
		},
	},
	{
		files: ['src/**/*.{ts,tsx}'],
		extends: [reactHooks.configs.flat.recommended],
		plugins: { 'react-refresh': reactRefresh },
		rules: {
			// Several modules export hooks or helpers next to components on purpose; those only
			// fall back to a full reload during development, which is fine here.
			'react-refresh/only-export-components': 'off',
		},
	},
);
