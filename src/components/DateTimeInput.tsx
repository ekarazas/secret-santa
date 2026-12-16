import { IconButton, InputAdornment, Popover, TextField, type SxProps, type Theme } from '@mui/material';
import { DateCalendar, MultiSectionDigitalClock } from '@mui/x-date-pickers';
import dayjs from 'dayjs';
import { CalendarDays, Clock } from 'lucide-react';
import { useId, useState } from 'react';
import { useI18n } from '../i18n';
import { color, radius, shadow } from '../theme/tokens';

type Kind = 'date' | 'time';

const SPEC: Record<
	Kind,
	{ pattern: RegExp; placeholder: string; digits: number; groups: number[]; separator: string }
> = {
	date: { pattern: /^\d{4}-\d{2}-\d{2}$/, placeholder: 'YYYY-MM-DD', digits: 8, groups: [4, 2, 2], separator: '-' },
	time: { pattern: /^\d{2}:\d{2}$/, placeholder: 'HH:MM', digits: 4, groups: [2, 2], separator: ':' },
};

/**
 * Formats typed digits as the user goes: "20261224" → "2026-12-24", "1830" → "18:30".
 * A separator only appears once a digit follows it, so Backspace never gets stuck on a "-" or ":".
 */
export function formatTyped(kind: Kind, text: string): string {
	const { digits, groups, separator } = SPEC[kind];
	const typed = text.replace(/\D/g, '').slice(0, digits);
	const parts: string[] = [];
	let offset = 0;
	for (const size of groups) {
		if (offset >= typed.length) break;
		parts.push(typed.slice(offset, offset + size));
		offset += size;
	}
	return parts.join(separator);
}

/** True for a complete, real date (no 30 February) or time (00:00–23:59). */
export function isComplete(kind: Kind, text: string): boolean {
	if (!SPEC[kind].pattern.test(text)) return false;
	if (kind === 'time') {
		const [hours, minutes] = text.split(':').map(Number);
		return hours < 24 && minutes < 60;
	}
	const parsed = dayjs(text);
	return parsed.isValid() && parsed.format('YYYY-MM-DD') === text;
}

interface DateTimeInputProps {
	kind: Kind;
	label: string;
	/** "YYYY-MM-DD" for dates, "HH:mm" for times. */
	value: string;
	onChange: (value: string) => void;
	error?: boolean;
	helperText?: string;
	sx?: SxProps<Theme>;
}

/**
 * A plain text field in Lithuanian format (2026-12-24, 18:00) that is typed and edited like any
 * other text, with a button that opens a calendar or a time list. Same idea as the date pickers
 * in mmabis-next, rebuilt for MUI X 9 (whose own fields edit in segments, not as text).
 */
export function DateTimeInput({ kind, label, value, onChange, error, helperText, sx }: DateTimeInputProps) {
	const { t } = useI18n();
	const id = useId();
	const [draft, setDraft] = useState(value);
	const [lastValue, setLastValue] = useState(value);
	// The whole field anchors the popup, so it lines up with the input rather than the icon.
	const [anchor, setAnchor] = useState<HTMLElement | null>(null);
	const open = anchor !== null;
	const close = () => setAnchor(null);

	// A new value from outside (the calendar, a reset) replaces whatever was being typed.
	if (value !== lastValue) {
		setLastValue(value);
		setDraft(value);
	}

	const commit = (next: string) => {
		setDraft(next);
		if (isComplete(kind, next) && next !== value) onChange(next);
	};

	const asDayjs = kind === 'date' ? dayjs(value) : dayjs(`2000-01-01T${value}`);
	const pickerLabel = kind === 'date' ? t('pickers.openDate') : t('pickers.openTime');

	return (
		<>
			<TextField
				id={id}
				label={label}
				value={draft}
				onChange={(event) => commit(formatTyped(kind, event.target.value))}
				// Leaving the field with an unfinished or impossible value puts the last good one back.
				onBlur={() => !isComplete(kind, draft) && setDraft(value)}
				error={error}
				helperText={helperText}
				placeholder={SPEC[kind].placeholder}
				sx={sx}
				slotProps={{
					inputLabel: { shrink: true },
					htmlInput: {
						inputMode: 'numeric',
						autoComplete: 'off',
						maxLength: SPEC[kind].placeholder.length,
						spellCheck: false,
					},
					input: {
						endAdornment: (
							<InputAdornment position="end">
								<IconButton
									edge="end"
									aria-label={pickerLabel}
									aria-haspopup="dialog"
									aria-expanded={open}
									onClick={(event) =>
										setAnchor(event.currentTarget.closest<HTMLElement>('.MuiFormControl-root'))
									}
									sx={{ color: color.textSecondary }}
								>
									{kind === 'date' ? <CalendarDays /> : <Clock />}
								</IconButton>
							</InputAdornment>
						),
					},
				}}
			/>
			<Popover
				open={open}
				anchorEl={anchor}
				onClose={close}
				anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
				transformOrigin={{ vertical: 'top', horizontal: 'left' }}
				slotProps={{
					paper: {
						role: 'dialog',
						'aria-label': kind === 'date' ? t('pickers.dateTitle') : t('pickers.timeTitle'),
						sx: {
							mt: 1,
							backgroundColor: color.surfaceHigh,
							border: `1px solid ${color.line}`,
							borderRadius: `${radius.lg}px`,
							boxShadow: shadow.float,
						},
					},
				}}
			>
				{kind === 'date' ? (
					<DateCalendar
						value={asDayjs.isValid() ? asDayjs : null}
						onChange={(date, state) => {
							if (!date?.isValid()) return;
							onChange(date.format('YYYY-MM-DD'));
							if (state === 'finish') close();
						}}
					/>
				) : (
					<MultiSectionDigitalClock
						value={asDayjs.isValid() ? asDayjs : null}
						ampm={false}
						timeSteps={{ minutes: 5 }}
						onChange={(time, state) => {
							if (!time?.isValid()) return;
							onChange(time.format('HH:mm'));
							if (state === 'finish') close();
						}}
						sx={{
							px: 1,
							'& .MuiMultiSectionDigitalClockSection-root': {
								maxHeight: 260,
								width: 64,
								// The list shows its scrollbar only on hover; reserving its space keeps
								// it from covering the numbers and stops them shifting.
								scrollbarGutter: 'stable',
								scrollbarWidth: 'thin',
							},
						}}
					/>
				)}
			</Popover>
		</>
	);
}
