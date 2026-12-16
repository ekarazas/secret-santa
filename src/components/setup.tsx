import { Box, Button, IconButton, MenuItem, Stack, Switch, TextField, Typography } from '@mui/material';
import { Plus, X } from 'lucide-react';
import { useMemo, useState, type KeyboardEvent } from 'react';
import { drawAssignments, mathRandomInt } from '../../shared/draw';
import { CURRENCIES, LIMITS, type Currency } from '../../shared/limits';
import type { EventDetails, EventInput, SetupInput } from '../../shared/schemas';
import { useI18n } from '../i18n';
import { defaultEventDate } from '../lib/format';
import { color, radius } from '../theme/tokens';
import { PersonAvatar } from './ui';

// ---------- Event details ----------

export interface EventForm {
	title: string;
	date: string;
	time: string;
	budget: string;
	currency: Currency;
	note: string;
}

export const emptyEventForm = (): EventForm => ({
	title: '',
	date: defaultEventDate(),
	time: '18:00',
	budget: '30',
	currency: 'EUR',
	note: '',
});

export const eventFormFrom = (event: EventDetails): EventForm => ({
	title: event.title,
	date: event.date,
	time: event.time,
	budget: event.budget === null ? '' : String(event.budget),
	currency: event.currency,
	note: event.note,
});

export function eventInputFrom(form: EventForm): EventInput {
	const budget = form.budget.trim() === '' ? null : Number(form.budget.replace(',', '.'));
	return { ...form, budget: budget !== null && Number.isFinite(budget) ? Math.round(budget) : null };
}

export function validateEvent(form: EventForm): Partial<Record<keyof EventForm, string>> {
	const errors: Partial<Record<keyof EventForm, string>> = {};
	if (!form.title.trim()) errors.title = 'validation.groupNameRequired';
	if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) errors.date = 'validation.date';
	if (form.budget.trim() && !/^\d{1,6}$/.test(form.budget.trim())) errors.budget = 'validation.wholeNumber';
	return errors;
}

export function EventFields({
	value,
	onChange,
	errors = {},
	placeholderTitle,
}: {
	value: EventForm;
	onChange: (next: EventForm) => void;
	errors?: Partial<Record<keyof EventForm, string>>;
	placeholderTitle?: string;
}) {
	const { t, tDynamic } = useI18n();
	const set = <K extends keyof EventForm>(key: K, next: EventForm[K]) => onChange({ ...value, [key]: next });
	const error = (key: keyof EventForm) => (errors[key] ? tDynamic(errors[key]!, t('validation.invalid')) : undefined);

	return (
		<Stack spacing={2.5}>
			<TextField
				label={t('create.groupName')}
				placeholder={placeholderTitle ?? t('create.groupNamePlaceholder')}
				value={value.title}
				onChange={(event) => set('title', event.target.value)}
				error={!!errors.title}
				helperText={error('title')}
				slotProps={{ htmlInput: { maxLength: LIMITS.titleLength } }}
			/>
			<Stack direction="row" spacing={1.5}>
				<TextField
					type="date"
					label={t('create.date')}
					value={value.date}
					onChange={(event) => set('date', event.target.value)}
					error={!!errors.date}
					helperText={error('date')}
					sx={{ flex: 1.3 }}
					slotProps={{ inputLabel: { shrink: true } }}
				/>
				<TextField
					type="time"
					label={t('create.time')}
					value={value.time}
					onChange={(event) => set('time', event.target.value)}
					sx={{ flex: 1, minWidth: 128 }}
					slotProps={{ inputLabel: { shrink: true } }}
				/>
			</Stack>
			<Stack direction="row" spacing={1.5}>
				<TextField
					label={t('create.budget')}
					value={value.budget}
					onChange={(event) => set('budget', event.target.value.replace(/[^\d]/g, ''))}
					error={!!errors.budget}
					helperText={error('budget') ?? t('create.budgetHint')}
					sx={{ flex: 1.6 }}
					slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 6 } }}
				/>
				<TextField
					select
					label={t('create.currency')}
					value={value.currency}
					onChange={(event) => set('currency', event.target.value as Currency)}
					sx={{ flex: 1 }}
				>
					{CURRENCIES.map((currency) => (
						<MenuItem key={currency} value={currency}>
							{currency}
						</MenuItem>
					))}
				</TextField>
			</Stack>
			<TextField
				label={`${t('create.note')} (${t('common.optional')})`}
				placeholder={t('create.notePlaceholder')}
				value={value.note}
				onChange={(event) => set('note', event.target.value)}
				multiline
				minRows={2}
				slotProps={{ htmlInput: { maxLength: LIMITS.noteLength } }}
			/>
		</Stack>
	);
}

// ---------- People ----------

export interface PersonDraft {
	/** Stable key for the editor; rules refer to people by it. */
	key: string;
	/** Server id, for people who already exist. */
	id?: string;
	name: string;
	photo?: string | null;
	/** Shown but not editable or removable here (e.g. the organizer, whose name is edited above). */
	fixed?: boolean;
	tag?: string;
}

export type RulePair = [string, string];

let keyCounter = 0;
export const newKey = () => `p${Date.now().toString(36)}${(keyCounter++).toString(36)}`;

export function PeopleEditor({
	people,
	onChange,
	groupId,
	disabled,
}: {
	people: PersonDraft[];
	onChange: (people: PersonDraft[]) => void;
	groupId?: string;
	disabled?: boolean;
}) {
	const { t, tDynamic } = useI18n();
	const [draft, setDraft] = useState('');
	const [error, setError] = useState<string | null>(null);

	const add = () => {
		const name = draft.replace(/\s+/g, ' ').trim();
		if (!name) return;
		if (people.some((person) => person.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
			setError('validation.duplicateName');
			return;
		}
		onChange([...people, { key: newKey(), name }]);
		setDraft('');
		setError(null);
	};

	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key === 'Enter') {
			event.preventDefault();
			add();
		}
	};

	return (
		<Box>
			<Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, mb: 2 }}>
				{people.map((person, index) => (
					<Box
						component="li"
						key={person.key}
						sx={{
							display: 'flex',
							alignItems: 'center',
							gap: 1.5,
							py: 1,
							borderBottom: `1px solid ${color.line}`,
						}}
					>
						<PersonAvatar name={person.name || '?'} photo={person.photo} groupId={groupId} size={36} />
						{person.fixed || disabled ? (
							<Typography sx={{ flex: 1, minWidth: 0 }} noWrap>
								{person.name}
							</Typography>
						) : (
							<Box
								component="input"
								value={person.name}
								aria-label={`${t('create.personPlaceholder')} ${index + 1}`}
								maxLength={LIMITS.nameLength}
								onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
									onChange(
										people.map((p) =>
											p.key === person.key ? { ...p, name: event.target.value } : p,
										),
									)
								}
								sx={{
									flex: 1,
									minWidth: 0,
									border: 0,
									outline: 0,
									background: 'transparent',
									color: color.text,
									fontSize: 16,
									py: 1,
									borderRadius: 1,
									'&:focus-visible': { boxShadow: `0 1px 0 ${color.gold}` },
								}}
							/>
						)}
						{person.tag && (
							<Typography variant="caption" color="text.secondary">
								{person.tag}
							</Typography>
						)}
						{!person.fixed && !disabled && (
							<IconButton
								aria-label={t('create.removePerson', { name: person.name })}
								onClick={() => onChange(people.filter((p) => p.key !== person.key))}
								sx={{ color: color.textSecondary }}
							>
								<X />
							</IconButton>
						)}
					</Box>
				))}
			</Box>
			{!disabled && people.length < LIMITS.maxParticipants && (
				<Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
					<TextField
						placeholder={t('create.personPlaceholder')}
						value={draft}
						onChange={(event) => {
							setDraft(event.target.value);
							setError(null);
						}}
						onKeyDown={onKeyDown}
						error={!!error}
						helperText={error ? tDynamic(error, '') : undefined}
						slotProps={{
							htmlInput: {
								maxLength: LIMITS.nameLength,
								'aria-label': t('create.newPerson'),
								enterKeyHint: 'enter',
							},
						}}
					/>
					<Button variant="outlined" onClick={add} startIcon={<Plus />} sx={{ flexShrink: 0, minHeight: 52 }}>
						{t('create.addPerson')}
					</Button>
				</Stack>
			)}
		</Box>
	);
}

// ---------- Rules ----------

export function RulesEditor({
	people,
	exclusions,
	previous,
	onChange,
	disabled,
}: {
	people: PersonDraft[];
	exclusions: RulePair[];
	previous: RulePair[];
	onChange: (rules: { exclusions: RulePair[]; previous: RulePair[] }) => void;
	disabled?: boolean;
}) {
	const { t } = useI18n();
	const [couplesOn, setCouplesOn] = useState(exclusions.length > 0);
	const [lastYearOn, setLastYearOn] = useState(previous.length > 0);
	const named = people.filter((person) => person.name.trim());

	const update = (kind: 'exclusions' | 'previous', next: RulePair[]) =>
		onChange({ exclusions, previous, [kind]: next });

	const block = (
		kind: 'exclusions' | 'previous',
		on: boolean,
		setOn: (value: boolean) => void,
		title: string,
		hint: string,
		joiner: string,
		addLabel: string,
	) => {
		const pairs = kind === 'exclusions' ? exclusions : previous;
		return (
			<Box sx={{ py: 2, borderBottom: `1px solid ${color.line}` }}>
				<Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
					<Box sx={{ flex: 1 }}>
						<Typography variant="h5" component="h3">
							{title}
						</Typography>
						<Typography variant="body2" color="text.secondary">
							{hint}
						</Typography>
					</Box>
					<Switch
						checked={on}
						disabled={disabled}
						onChange={(event) => {
							setOn(event.target.checked);
							if (!event.target.checked) update(kind, []);
							else if (pairs.length === 0) update(kind, [['', '']]);
						}}
						slotProps={{ input: { 'aria-label': title } }}
					/>
				</Stack>
				{on && (
					<Stack spacing={1.5} sx={{ mt: 2 }}>
						{pairs.map(([a, b], index) => (
							<Stack key={index} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
								<PersonSelect
									people={named}
									value={a}
									disabled={disabled}
									label={t('create.selectPerson')}
									onChange={(value) =>
										update(
											kind,
											pairs.map((pair, i) => (i === index ? [value, pair[1]] : pair)),
										)
									}
								/>
								<Typography
									variant="body2"
									color="text.secondary"
									sx={{ flexShrink: 0, minWidth: 28, textAlign: 'center' }}
								>
									{joiner}
								</Typography>
								<PersonSelect
									people={named.filter((person) => person.key !== a)}
									value={b}
									disabled={disabled}
									label={t('create.selectPerson')}
									onChange={(value) =>
										update(
											kind,
											pairs.map((pair, i) => (i === index ? [pair[0], value] : pair)),
										)
									}
								/>
								{!disabled && (
									<IconButton
										aria-label={t('create.removeRule')}
										onClick={() =>
											update(
												kind,
												pairs.filter((_, i) => i !== index),
											)
										}
										sx={{ color: color.textSecondary }}
									>
										<X />
									</IconButton>
								)}
							</Stack>
						))}
						{!disabled && (
							<Button
								variant="text"
								startIcon={<Plus />}
								onClick={() => update(kind, [...pairs, ['', '']])}
								sx={{ alignSelf: 'flex-start' }}
							>
								{addLabel}
							</Button>
						)}
					</Stack>
				)}
			</Box>
		);
	};

	return (
		<Box sx={{ borderTop: `1px solid ${color.line}` }}>
			{block(
				'exclusions',
				couplesOn,
				setCouplesOn,
				t('create.couples'),
				t('create.couplesHint'),
				t('create.and'),
				t('create.addPair'),
			)}
			{block(
				'previous',
				lastYearOn,
				setLastYearOn,
				t('create.lastYear'),
				t('create.lastYearHint'),
				t('create.gaveTo'),
				t('create.addMatch'),
			)}
		</Box>
	);
}

function PersonSelect({
	people,
	value,
	onChange,
	label,
	disabled,
}: {
	people: PersonDraft[];
	value: string;
	onChange: (key: string) => void;
	label: string;
	disabled?: boolean;
}) {
	return (
		<TextField
			select
			size="small"
			value={people.some((person) => person.key === value) ? value : ''}
			onChange={(event) => onChange(event.target.value)}
			disabled={disabled}
			sx={{ flex: 1, minWidth: 0, '& .MuiOutlinedInput-root': { borderRadius: `${radius.pill}px` } }}
			slotProps={{
				select: { displayEmpty: true, inputProps: { 'aria-label': label } },
				htmlInput: { sx: { py: 1.25 } },
			}}
		>
			<MenuItem value="" disabled>
				<Typography component="span" color="text.secondary">
					{label}
				</Typography>
			</MenuItem>
			{people.map((person) => (
				<MenuItem key={person.key} value={person.key}>
					{person.name}
				</MenuItem>
			))}
		</TextField>
	);
}

// ---------- Turning drafts into API input ----------

export function setupFrom(people: PersonDraft[], exclusions: RulePair[], previous: RulePair[]): SetupInput {
	const index = new Map(people.map((person, i) => [person.key, i]));
	const toIndexes = (pairs: RulePair[]) =>
		pairs
			.filter(([a, b]) => index.has(a) && index.has(b) && a !== b)
			.map(([a, b]) => [index.get(a)!, index.get(b)!] as [number, number]);
	return {
		participants: people.map((person) => ({ ...(person.id && { id: person.id }), name: person.name.trim() })),
		exclusions: toIndexes(exclusions),
		previous: toIndexes(previous),
	};
}

/** Checks in the browser whether any valid draw exists, so impossible rules show up while editing. */
export function useDrawPossible(setup: SetupInput): boolean {
	return useMemo(() => {
		if (setup.participants.length < LIMITS.minParticipants) return true;
		return (
			drawAssignments(
				setup.participants.length,
				{ exclusions: setup.exclusions, previous: setup.previous },
				mathRandomInt,
			) !== null
		);
	}, [setup]);
}

export function peopleProblem(people: PersonDraft[]): string | null {
	const names = people.map((person) => person.name.trim());
	if (names.some((name) => !name)) return 'validation.nameRequired';
	const lower = names.map((name) => name.toLocaleLowerCase());
	if (new Set(lower).size !== lower.length) return 'validation.duplicateName';
	if (people.length < LIMITS.minParticipants) return 'validation.tooFewPeople';
	return null;
}
