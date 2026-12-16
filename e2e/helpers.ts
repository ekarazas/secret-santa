import AxeBuilder from '@axe-core/playwright';
import {
	expect,
	test,
	type APIRequestContext,
	type Browser,
	type BrowserContextOptions,
	type Page,
} from '@playwright/test';
import { fileURLToPath } from 'node:url';

export const PHOTO = fileURLToPath(new URL('./fixtures/photo.png', import.meta.url));
export const NOT_AN_IMAGE = fileURLToPath(new URL('./fixtures/not-an-image.png', import.meta.url));

export interface Person {
	id: string;
	name: string;
}

export interface TestGroup {
	groupId: string;
	adminToken: string;
	participants: Person[];
	/** Personal keys by name, for everyone who has joined. */
	tokens: Record<string, string>;
}

interface GroupOptions {
	names?: string[];
	/** Pairs of names that must not draw each other. */
	couples?: [string, string][];
	/** Index of the organizer in `names`, or null when they don't take part. */
	organizerIndex?: number | null;
	budget?: number | null;
	currency?: string;
	date?: string;
	title?: string;
	/** Names that pick their name right away (the organizer always does when taking part). */
	join?: string[] | 'all';
	draw?: boolean;
}

export const FAMILY = ['Eivinas', 'Rūta', 'Jonas', 'Ieva'];

/** Next year's Christmas Eve keeps the countdown and retention stable whatever day the tests run. */
const nextChristmasEve = () => `${new Date().getFullYear() + 1}-12-24`;

/** Creates a group through the API, so tests start from a known state without clicking through setup. */
export async function createGroup(request: APIRequestContext, options: GroupOptions = {}): Promise<TestGroup> {
	const names = options.names ?? FAMILY;
	const organizerIndex = options.organizerIndex === undefined ? 0 : options.organizerIndex;
	const index = (name: string) => names.indexOf(name);
	const response = await request.post('/api/groups', {
		data: {
			event: {
				title: options.title ?? 'Family Christmas',
				date: options.date ?? nextChristmasEve(),
				time: '18:00',
				budget: options.budget === undefined ? 30 : options.budget,
				currency: options.currency ?? 'EUR',
				note: 'Dinner at six, gifts after dessert.',
			},
			setup: {
				participants: names.map((name) => ({ name })),
				exclusions: (options.couples ?? []).map(([a, b]) => [index(a), index(b)]),
				previous: [],
			},
			organizerIndex,
		},
	});
	expect(response.status(), await response.text()).toBe(201);
	const created = (await response.json()) as { groupId: string; adminToken: string; participantToken: string | null };
	const participants = (
		(await (await request.get(`/api/groups/${created.groupId}`)).json()) as { participants: Person[] }
	).participants;

	const group: TestGroup = { groupId: created.groupId, adminToken: created.adminToken, participants, tokens: {} };
	if (created.participantToken && organizerIndex !== null)
		group.tokens[names[organizerIndex]] = created.participantToken;

	const joining = options.join === 'all' ? names : (options.join ?? []);
	for (const name of joining) {
		if (!group.tokens[name]) group.tokens[name] = await claim(request, group, name);
	}
	if (options.draw) await drawNames(request, group);
	return group;
}

export function personId(group: TestGroup, name: string): string {
	const person = group.participants.find((participant) => participant.name === name);
	if (!person) throw new Error(`No ${name} in the group`);
	return person.id;
}

export async function claim(request: APIRequestContext, group: TestGroup, name: string): Promise<string> {
	const response = await request.post(`/api/groups/${group.groupId}/claim`, {
		data: { participantId: personId(group, name) },
	});
	expect(response.status()).toBe(201);
	return ((await response.json()) as { token: string }).token;
}

export async function drawNames(request: APIRequestContext, group: TestGroup): Promise<void> {
	const response = await request.post(`/api/groups/${group.groupId}/admin/draw`, {
		headers: { authorization: `Bearer ${group.adminToken}` },
	});
	expect(response.status()).toBe(204);
}

/** Asks the API who a person is buying for (also marks their gift as opened). */
export async function recipientOf(request: APIRequestContext, group: TestGroup, name: string): Promise<string> {
	const response = await request.get(`/api/groups/${group.groupId}/me/match`, {
		headers: { authorization: `Bearer ${group.tokens[name]}` },
	});
	expect(response.status()).toBe(200);
	return ((await response.json()) as { recipient: { name: string } }).recipient.name;
}

/** The context options of the running project (viewport, base URL…), for extra browser windows. */
function projectContextOptions(): BrowserContextOptions {
	const { baseURL, viewport, isMobile, hasTouch, reducedMotion, locale } = test.info().project.use;
	return { baseURL, viewport, isMobile, hasTouch, reducedMotion, locale };
}

interface OpenAs {
	/** Name of the person whose key this browser holds. */
	as?: string;
	organizer?: boolean;
	/** Saved interface language; null leaves it unset, as on a first visit. */
	language?: 'en' | 'lt' | null;
	path?: string;
}

/**
 * Opens a separate browser window, like a different family member's phone. Keys are put in its
 * storage once, the way the app keeps them after someone joins.
 */
export async function openAs(browser: Browser, group: TestGroup | null, options: OpenAs = {}): Promise<Page> {
	const context = await browser.newContext(projectContextOptions());
	const session =
		group && (options.as || options.organizer)
			? {
					current: group.groupId,
					groups: {
						[group.groupId]: {
							title: 'Family Christmas',
							...(options.as && { participantToken: group.tokens[options.as] }),
							...(options.organizer && { adminToken: group.adminToken }),
							updatedAt: Date.now(),
						},
					},
				}
			: null;
	await context.addInitScript(
		([sessionJson, language]) => {
			if (sessionStorage.getItem('e2e-seeded')) return;
			sessionStorage.setItem('e2e-seeded', '1');
			if (language) localStorage.setItem('secret-santa:locale', language);
			if (sessionJson) localStorage.setItem('secret-santa:sessions:v1', sessionJson);
		},
		[
			session ? JSON.stringify(session) : '',
			options.language === undefined ? 'en' : (options.language ?? ''),
		] as const,
	);
	const page = await context.newPage();
	if (options.path !== undefined) await page.goto(options.path);
	else if (group) await page.goto(`/g/${group.groupId}`);
	return page;
}

/** Clicks a main navigation item: bottom bar on phones, sidebar on desktop. */
export async function navigate(page: Page, item: 'Home' | 'My wishes' | 'Messages' | 'Family') {
	await page
		.getByRole('navigation', { name: 'Main navigation' })
		.getByRole('link', { name: new RegExp(`^${item}`) })
		.click();
}

/** Fails on serious or critical WCAG 2 A/AA problems, listing what and where. */
export async function expectAccessible(page: Page) {
	const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
	const problems = results.violations
		.filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
		.map((violation) => {
			const where = violation.nodes.map(
				(node) => `  ${node.html.slice(0, 160)}\n    ${(node.failureSummary ?? '').replace(/\s+/g, ' ')}`,
			);
			return `${violation.id}: ${violation.help}\n${where.join('\n')}`;
		});
	expect(problems, problems.join('\n')).toEqual([]);
}
