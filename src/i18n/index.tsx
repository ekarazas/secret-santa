import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { en, type Messages, type Plural } from './en';
import { lt } from './lt';

export const LOCALES = ['lt', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

const dictionaries: Record<Locale, Messages> = { en, lt };
const STORAGE_KEY = 'secret-santa:locale';

type Leaves<T, Prefix extends string = ''> = {
	[K in keyof T & string]: T[K] extends string | Plural ? `${Prefix}${K}` : Leaves<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

/** Every translatable key, e.g. `home.greeting`. */
export type MessageKey = Leaves<Messages>;
export type Vars = Record<string, string | number>;
export type Translate = (key: MessageKey, vars?: Vars) => string;

interface I18nValue {
	locale: Locale;
	setLocale: (locale: Locale) => void;
	t: Translate;
	/** Translates a key that comes from data (API error codes, validation keys), with a fallback. */
	tDynamic: (key: string, fallback: string, vars?: Vars) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

function detectLocale(): Locale {
	try {
		const saved = localStorage.getItem(STORAGE_KEY);
		if (saved === 'en' || saved === 'lt') return saved;
	} catch {
		// Storage can be unavailable (private mode); fall back to the browser language.
	}
	return navigator.languages?.some((language) => language.toLowerCase().startsWith('lt')) ? 'lt' : 'en';
}

function lookup(messages: Messages, key: string): string | Plural | undefined {
	let node: unknown = messages;
	for (const part of key.split('.')) {
		if (node === null || typeof node !== 'object') return undefined;
		node = (node as Record<string, unknown>)[part];
	}
	return typeof node === 'string' || (node !== null && typeof node === 'object' && 'other' in node)
		? (node as string | Plural)
		: undefined;
}

function format(locale: Locale, entry: string | Plural, vars: Vars = {}): string {
	let template: string;
	if (typeof entry === 'string') {
		template = entry;
	} else {
		const category = new Intl.PluralRules(locale).select(Number(vars.count ?? 0)) as keyof Plural;
		template = entry[category] ?? entry.other;
	}
	return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match));
}

export function I18nProvider({ children }: { children: ReactNode }) {
	const [locale, setLocaleState] = useState<Locale>(detectLocale);

	useEffect(() => {
		document.documentElement.lang = locale;
		document.title = dictionaries[locale].common.appName;
	}, [locale]);

	const setLocale = useCallback((next: Locale) => {
		setLocaleState(next);
		try {
			localStorage.setItem(STORAGE_KEY, next);
		} catch {
			// Not saved; the choice still applies until the page reloads.
		}
	}, []);

	const value = useMemo<I18nValue>(() => {
		const messages = dictionaries[locale];
		const translate = (key: string, vars?: Vars) => {
			const entry = lookup(messages, key) ?? lookup(en, key);
			return entry === undefined ? key : format(locale, entry, vars);
		};
		return {
			locale,
			setLocale,
			t: translate,
			tDynamic: (key, fallback, vars) => (lookup(messages, key) ? translate(key, vars) : fallback),
		};
	}, [locale, setLocale]);

	return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
	const value = useContext(I18nContext);
	if (!value) throw new Error('useI18n must be used inside I18nProvider');
	return value;
}

/**
 * The first name in the form used to address someone. Lithuanian uses the vocative case
 * ("Labas, Jonai!"), so common endings are adapted; other languages use the name as is.
 */
export function addressName(name: string, locale: Locale): string {
	const first = name.trim().split(/\s+/)[0] ?? name;
	if (locale !== 'lt' || first.length < 3) return first;
	const rules: [RegExp, string][] = [
		[/ius$/i, 'iau'],
		[/as$/i, 'ai'],
		[/ys$/i, 'y'],
		[/is$/i, 'i'],
		[/us$/i, 'au'],
		[/ė$/i, 'e'],
	];
	for (const [pattern, replacement] of rules) {
		if (pattern.test(first)) return first.replace(pattern, replacement);
	}
	return first;
}
