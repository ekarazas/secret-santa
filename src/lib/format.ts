import type { Currency } from '../../shared/limits';
import type { EventDetails } from '../../shared/schemas';
import type { Locale } from '../i18n';

/*
 * Dates and times always use Lithuanian conventions: year-month-day and the 24-hour clock.
 * The Lithuanian interface writes the month as a word ("2026 m. gruodžio 24 d."); the English
 * one uses the numeric form ("2026-12-24") rather than Lithuanian words inside English text.
 */
const LT = 'lt-LT';

const numericDate = (date: Date) =>
	new Intl.DateTimeFormat(LT, { year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);

export function formatMoney(amount: number, currency: Currency, locale: Locale): string {
	return new Intl.NumberFormat(locale === 'lt' ? LT : 'en-GB', {
		style: 'currency',
		currency,
		minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
		maximumFractionDigits: 2,
	}).format(amount);
}

/** The moment the exchange starts, in the viewer's time zone. */
export function eventStart(event: Pick<EventDetails, 'date' | 'time'>): Date {
	return new Date(`${event.date}T${event.time || '00:00'}:00`);
}

/** "2026 m. gruodžio 24 d." (LT) or "2026-12-24" (EN), optionally followed by "18:00". */
export function formatEventDate(event: Pick<EventDetails, 'date' | 'time'>, locale: Locale, withTime = false): string {
	const start = eventStart(event);
	const date =
		locale === 'lt'
			? new Intl.DateTimeFormat(LT, { year: 'numeric', month: 'long', day: 'numeric' }).format(start)
			: numericDate(start);
	return withTime ? `${date} ${formatTime(start.toISOString(), locale)}` : date;
}

/** "gruodžio 16 d." (LT) or "2026-12-16" (EN). */
export function formatShortDate(iso: string, locale: Locale): string {
	const date = new Date(iso);
	return locale === 'lt'
		? new Intl.DateTimeFormat(LT, { month: 'long', day: 'numeric' }).format(date)
		: numericDate(date);
}

/** "18:05", always on the 24-hour clock. */
export function formatTime(iso: string, _locale?: Locale): string {
	return new Intl.DateTimeFormat(LT, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(iso));
}

/** Calendar-day label for a chat divider: today, yesterday or the date. */
export function dayLabel(iso: string, locale: Locale, labels: { today: string; yesterday: string }): string {
	const date = new Date(iso);
	const today = new Date();
	const startOf = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
	const days = Math.round((startOf(today) - startOf(date)) / 86_400_000);
	if (days === 0) return labels.today;
	if (days === 1) return labels.yesterday;
	return locale === 'lt'
		? new Intl.DateTimeFormat(LT, { weekday: 'long', month: 'long', day: 'numeric' }).format(date)
		: numericDate(date);
}

/** Whole days until the event starts (0 on the day itself). */
export function daysUntil(event: Pick<EventDetails, 'date' | 'time'>, now = new Date()): number {
	const start = new Date(`${event.date}T00:00:00`);
	const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
	return Math.round((start.getTime() - today.getTime()) / 86_400_000);
}

export function initials(name: string): string {
	const parts = name.trim().split(/\s+/).filter(Boolean);
	const letters = parts.length > 1 ? [parts[0][0], parts[parts.length - 1][0]] : [...(parts[0] ?? '?')].slice(0, 1);
	return letters.join('').toLocaleUpperCase();
}

/** The next Christmas Eve, as a default exchange date. */
export function defaultEventDate(now = new Date()): string {
	const year = now.getMonth() === 11 && now.getDate() > 24 ? now.getFullYear() + 1 : now.getFullYear();
	return `${year}-12-24`;
}
