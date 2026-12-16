import { Alert, Box, Button, CircularProgress, IconButton, Stack, Switch, TextField, Typography } from '@mui/material';
import { ArrowLeft } from 'lucide-react';
import { useMemo, useState, type SubmitEvent } from 'react';
import { useNavigate } from 'react-router';
import { LIMITS } from '../../shared/limits';
import { useCreateGroup } from '../api/hooks';
import { Flourish } from '../components/Brand';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { MusicToggle } from '../components/MusicToggle';
import {
	emptyEventForm,
	EventFields,
	eventInputFrom,
	PeopleEditor,
	peopleProblem,
	RulesEditor,
	setupFrom,
	useDrawPossible,
	validateEvent,
	type EventForm,
	type PersonDraft,
	type RulePair,
} from '../components/setup';
import { InlineError, Section } from '../components/ui';
import { useI18n } from '../i18n';
import { WoodenReindeer } from '../illustrations/Figurines';
import { saveGroupSession } from '../lib/session';
import { color, layout } from '../theme/tokens';

const ORGANIZER_KEY = 'organizer';

export function CreateGroupPage() {
	const { t, tDynamic } = useI18n();
	const navigate = useNavigate();
	const create = useCreateGroup();

	const [event, setEvent] = useState<EventForm>(emptyEventForm);
	const [organizerName, setOrganizerName] = useState('');
	const [takingPart, setTakingPart] = useState(true);
	const [others, setOthers] = useState<PersonDraft[]>([]);
	const [rules, setRules] = useState<{ exclusions: RulePair[]; previous: RulePair[] }>({
		exclusions: [],
		previous: [],
	});
	const [submitted, setSubmitted] = useState(false);

	const people = useMemo<PersonDraft[]>(
		() =>
			takingPart
				? [
						{
							key: ORGANIZER_KEY,
							name: organizerName.trim() || t('create.you'),
							fixed: true,
							tag: t('common.you'),
						},
						...others,
					]
				: others,
		[takingPart, organizerName, others, t],
	);
	const setup = useMemo(() => setupFrom(people, rules.exclusions, rules.previous), [people, rules]);
	const drawPossible = useDrawPossible(setup);

	const eventErrors = submitted ? validateEvent(event) : {};
	const nameMissing = submitted && takingPart && !organizerName.trim();
	const peopleError = submitted ? peopleProblem(people) : null;

	const submit = (formEvent: SubmitEvent) => {
		formEvent.preventDefault();
		setSubmitted(true);
		if (
			Object.keys(validateEvent(event)).length ||
			(takingPart && !organizerName.trim()) ||
			peopleProblem(people) ||
			!drawPossible
		) {
			return;
		}
		create.mutate(
			{
				event: eventInputFrom(event),
				setup: setupFrom(
					people.map((person) =>
						person.key === ORGANIZER_KEY ? { ...person, name: organizerName } : person,
					),
					rules.exclusions,
					rules.previous,
				),
				organizerIndex: takingPart ? 0 : null,
			},
			{
				onSuccess: ({ groupId, adminToken, participantToken }) => {
					saveGroupSession(groupId, {
						title: event.title.trim(),
						adminToken,
						...(participantToken && { participantToken }),
					});
					navigate(`/g/${groupId}/manage`, { replace: true, state: { created: true } });
				},
			},
		);
	};

	return (
		<Box sx={{ minHeight: '100dvh' }}>
			<Box
				component="header"
				sx={{
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					px: { xs: 1.5, sm: 3 },
					pt: 'max(12px, env(safe-area-inset-top))',
				}}
			>
				<IconButton aria-label={t('common.back')} onClick={() => navigate('/')}>
					<ArrowLeft />
				</IconButton>
				<Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
					<MusicToggle />
					<LanguageSwitch />
				</Stack>
			</Box>

			<Box
				component="form"
				noValidate
				onSubmit={submit}
				sx={{ maxWidth: layout.content - 120, mx: 'auto', px: { xs: 2.5, sm: 3 }, pb: 8 }}
			>
				<Box sx={{ textAlign: 'center', mb: 5 }}>
					<Box sx={{ width: 150, mx: 'auto', mb: -0.5, animation: 'fadeUp 600ms var(--motion-ease) both' }}>
						<WoodenReindeer peek />
					</Box>
					<Box sx={{ height: 1, backgroundColor: color.lineGold, mb: 3 }} />
					<Typography variant="h2" component="h1" sx={{ mb: 1 }}>
						{t('create.title')}
					</Typography>
					<Typography color="text.secondary">{t('create.subtitle')}</Typography>
				</Box>

				<Section title={t('create.details')}>
					<EventFields value={event} onChange={setEvent} errors={eventErrors} />
				</Section>

				<Section title={t('create.you')}>
					<Stack spacing={2}>
						<TextField
							label={t('create.yourName')}
							value={organizerName}
							onChange={(changeEvent) => setOrganizerName(changeEvent.target.value)}
							error={nameMissing}
							helperText={nameMissing ? t('validation.nameRequired') : undefined}
							autoComplete="given-name"
							slotProps={{ htmlInput: { maxLength: LIMITS.nameLength } }}
						/>
						<Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
							<Box sx={{ flex: 1 }}>
								<Typography variant="h5" component="p">
									{t('create.takingPart')}
								</Typography>
								<Typography variant="body2" color="text.secondary">
									{t('create.takingPartHint')}
								</Typography>
							</Box>
							<Switch
								checked={takingPart}
								onChange={(changeEvent) => setTakingPart(changeEvent.target.checked)}
								slotProps={{ input: { 'aria-label': t('create.takingPart') } }}
							/>
						</Stack>
					</Stack>
				</Section>

				<Section title={t('create.people')} description={t('create.peopleHint')}>
					<PeopleEditor
						people={people}
						onChange={(next) => setOthers(next.filter((person) => person.key !== ORGANIZER_KEY))}
					/>
					{peopleError && (
						<Typography role="alert" variant="body2" sx={{ color: color.terracottaLight, mt: 1.5 }}>
							{tDynamic(peopleError, '')}
						</Typography>
					)}
				</Section>

				<Section title={t('create.rules')}>
					<RulesEditor
						people={people}
						exclusions={rules.exclusions}
						previous={rules.previous}
						onChange={setRules}
					/>
					{!drawPossible && (
						<Alert severity="warning" sx={{ mt: 2 }}>
							{t('create.impossible')}
						</Alert>
					)}
				</Section>

				<InlineError error={create.error} />
				<Flourish width={120} />
				<Button
					type="submit"
					variant="contained"
					size="large"
					fullWidth
					disabled={create.isPending}
					sx={{ mt: 3 }}
				>
					{create.isPending ? <CircularProgress size={22} /> : t('create.submit')}
				</Button>
			</Box>
		</Box>
	);
}
