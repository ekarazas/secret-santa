import { expect, test, type Page } from '@playwright/test';
import { createGroup, drawNames, navigate, openAs, personId, PHOTO, recipientOf } from './helpers';

test.describe('joining', () => {
	test('a personal invite opens with that name already chosen', async ({ browser, request }) => {
		const group = await createGroup(request);
		const page = await openAs(browser, group, { path: `/g/${group.groupId}/join?p=${personId(group, 'Rūta')}` });
		await expect(page.getByRole('heading', { name: 'You’re invited!' })).toBeVisible();
		await page.getByRole('button', { name: 'Start' }).click();

		const dialog = page.getByRole('dialog', { name: 'Are you Rūta?' });
		await dialog.getByRole('button', { name: 'Yes, that’s me' }).click();
		await expect(page).toHaveURL(new RegExp(`/g/${group.groupId}$`));
		await expect(page.getByRole('heading', { name: 'Hi, Rūta!' })).toBeVisible();
		await expect(page.getByText('Names haven’t been drawn yet.')).toBeVisible();
	});

	test('a name can only be taken once, even from two phones', async ({ browser, request }) => {
		const group = await createGroup(request);
		const first = await openAs(browser, group, { path: `/g/${group.groupId}/join` });
		const second = await openAs(browser, group, { path: `/g/${group.groupId}/join` });
		await first.getByRole('button', { name: 'Start' }).click();
		await second.getByRole('button', { name: 'Start' }).click();

		await first.getByRole('button', { name: /^Jonas/ }).click();
		await second.getByRole('button', { name: /^Jonas/ }).click();
		await first.getByRole('button', { name: 'Yes, that’s me' }).click();
		await expect(first.getByRole('heading', { name: 'Hi, Jonas!' })).toBeVisible();

		await second.getByRole('button', { name: 'Yes, that’s me' }).click();
		await expect(second.getByText(/Someone has already picked this name/)).toBeVisible();
		await second.getByRole('button', { name: 'Cancel' }).click();
		await expect(second.getByRole('button', { name: /^Jonas/ })).toContainText('Joined');

		// Tapping a taken name explains how to get back in.
		await second.getByRole('button', { name: /^Jonas/ }).click();
		const help = second.getByRole('dialog', { name: 'Jonas has already joined' });
		await expect(help).toContainText('ask the organizer to reset your link');
		await help.getByRole('button', { name: 'Got it' }).click();
		await expect(help).toBeHidden();
	});

	test('someone whose browser cleared its storage gets back in by opening the invite again', async ({
		browser,
		request,
	}) => {
		const group = await createGroup(request);
		const page = await openAs(browser, group, { path: `/g/${group.groupId}/join` });
		await page.getByRole('button', { name: 'Start' }).click();
		await page.getByRole('button', { name: /^Rūta/ }).click();
		await page.getByRole('button', { name: 'Yes, that’s me' }).click();
		await expect(page.getByRole('heading', { name: 'Hi, Rūta!' })).toBeVisible();

		// What Safari does after a week away, or what an in-app browser does at will.
		await page.evaluate(() => localStorage.removeItem('secret-santa:sessions:v1'));
		await page.goto(`/g/${group.groupId}/join`);
		await expect(page.getByRole('heading', { name: 'Hi, Rūta!' })).toBeVisible();
	});

	test('someone who already joined is sent home instead of the name list', async ({ browser, request }) => {
		const group = await createGroup(request, { join: ['Rūta'] });
		const page = await openAs(browser, group, { as: 'Rūta', path: `/g/${group.groupId}/join` });
		await expect(page.getByRole('heading', { name: 'Hi, Rūta!' })).toBeVisible();
	});

	test('a visitor without a key is asked to pick a name first', async ({ browser, request }) => {
		const group = await createGroup(request);
		const page = await openAs(browser, group, { path: `/g/${group.groupId}/wishlist` });
		await expect(page).toHaveURL(new RegExp(`/g/${group.groupId}/join$`));
	});
});

test.describe('the draw and the reveal', () => {
	test('everyone reveals a different person, never themselves, and couples stay apart', async ({
		browser,
		request,
	}) => {
		const group = await createGroup(request, {
			names: ['Eivinas', 'Rūta', 'Jonas', 'Ieva', 'Tomas'],
			couples: [['Eivinas', 'Rūta']],
			join: 'all',
		});

		const organizer = await openAs(browser, group, { as: 'Eivinas', organizer: true });
		await expect(organizer.getByRole('button', { name: 'Go to the draw' })).toBeVisible();
		await organizer.getByRole('button', { name: 'Go to the draw' }).click();
		await organizer.getByRole('button', { name: 'Draw Secret Santas' }).click();
		const confirm = organizer.getByRole('dialog', { name: 'Draw names now?' });
		await expect(confirm.getByText('Not even you will see who drew whom.')).toBeVisible();
		await confirm.getByRole('button', { name: 'Draw Secret Santas' }).click();
		await expect(organizer.getByRole('heading', { name: 'The Draw is Complete!' })).toBeVisible();

		const matches = new Map<string, string>();
		for (const name of Object.keys(group.tokens)) {
			const page = name === 'Eivinas' ? organizer : await openAs(browser, group, { as: name });
			if (name === 'Eivinas') await page.getByRole('button', { name: 'Go to My Match' }).click();
			else await page.getByRole('button', { name: 'Reveal my person' }).click();
			matches.set(name, await openGift(page));
		}

		expect(new Set(matches.values()).size).toBe(5);
		for (const [giver, receiver] of matches) expect(receiver).not.toBe(giver);
		expect(matches.get('Eivinas')).not.toBe('Rūta');
		expect(matches.get('Rūta')).not.toBe('Eivinas');
	});

	test('the match is not downloaded until the gift is opened', async ({ browser, request }) => {
		const group = await createGroup(request, { join: 'all', draw: true });
		const page = await openAs(browser, group, { as: 'Jonas', path: '/welcome' });
		const matchRequests: string[] = [];
		page.on('request', (sent) => sent.url().includes('/me/match') && matchRequests.push(sent.url()));

		await page.goto(`/g/${group.groupId}`);
		await expect(page.getByRole('button', { name: 'Reveal my person' })).toBeVisible();
		await navigate(page, 'Messages');
		await expect(page.getByRole('heading', { name: 'Messages' })).toBeVisible();
		await navigate(page, 'Family');
		await expect(page.getByRole('heading', { name: 'Our Family' })).toBeVisible();

		// The recipient's chat is not reachable before the reveal either.
		await page.goto(`/g/${group.groupId}/messages/recipient`);
		await expect(page).toHaveURL(/\/reveal$/);
		expect(matchRequests).toEqual([]);

		await page.getByRole('button', { name: 'Open your gift' }).click();
		await expect(page.getByRole('heading', { name: 'You’re shopping for…' })).toBeVisible();
		expect(matchRequests.length).toBeGreaterThan(0);
	});

	test('someone who joins after the draw can still open their gift', async ({ browser, request }) => {
		const group = await createGroup(request, { join: ['Eivinas', 'Rūta', 'Jonas'], draw: true });
		const page = await openAs(browser, group, { path: `/g/${group.groupId}/join` });
		await page.getByRole('button', { name: 'Start' }).click();
		await page.getByRole('button', { name: /^Ieva/ }).click();
		await page.getByRole('button', { name: 'Yes, that’s me' }).click();
		await page.getByRole('button', { name: 'Reveal my person' }).click();
		expect(await openGift(page)).not.toBe('Ieva');
	});

	test('after the reveal, home shows the person and the gift progress', async ({ browser, request }) => {
		const group = await createGroup(request, { join: 'all', draw: true });
		const recipient = await recipientOf(request, group, 'Jonas');
		const page = await openAs(browser, group, { as: 'Jonas' });
		await expect(page.getByText('You’re shopping for')).toBeVisible();
		await expect(page.getByRole('heading', { name: recipient })).toBeVisible();
		await expect(page.getByText('Still looking for ideas')).toBeVisible();
	});
});

test.describe('wishlists reach the right Santa', () => {
	test('a Santa sees their person’s wishes, photo, link and notes', async ({ browser, request }) => {
		const group = await createGroup(request, { join: 'all' });

		// Rūta writes her wishlist before the draw.
		const ruta = await openAs(browser, group, { as: 'Rūta', path: `/g/${group.groupId}/wishlist` });
		await ruta.getByRole('button', { name: 'Add a gift idea' }).click();
		const dialog = ruta.getByRole('dialog', { name: 'New gift idea' });
		await dialog.getByLabel('What would you like?').fill('Wool scarf');
		await dialog.getByLabel('Link to a shop (optional)').fill('shop.example.com/scarf');
		await dialog.getByLabel('Approximate price (EUR)').fill('39,90');
		await dialog.getByLabel('Colour, size or variation').fill('Forest green');
		await dialog.getByLabel('Anything else about this gift').fill('Soft, not itchy please');
		await dialog.locator('input[type=file]').setInputFiles(PHOTO);
		await expect(dialog.getByRole('button', { name: 'Change photo' })).toBeVisible();
		await dialog.getByRole('button', { name: 'Save' }).click();
		await expect(ruta.getByText('Saved')).toBeVisible();
		await ruta.getByLabel('Good to know about you').fill('Size M. I love dark chocolate.');
		await ruta.getByRole('button', { name: 'Save' }).click();

		await drawNames(request, group);
		const santa = await findSantaOf(request, group, 'Rūta');
		const page = await openAs(browser, group, { as: santa, path: `/g/${group.groupId}/match` });

		await expect(page.getByRole('heading', { name: 'Rūta' })).toBeVisible();
		const card = page.getByRole('button', { name: /Wool scarf/ });
		await expect(card).toContainText('€39.90');
		await expect(card.locator('img')).toBeVisible();
		await card.click();

		const details = page.getByRole('dialog');
		await expect(details.getByText('Forest green')).toBeVisible();
		await expect(details.getByText('Soft, not itchy please')).toBeVisible();
		const link = details.getByRole('link', { name: /Open link · shop.example.com/ });
		await expect(link).toHaveAttribute('href', 'https://shop.example.com/scarf');
		await expect(link).toHaveAttribute('rel', /noopener/);
		await expect(link).toHaveAttribute('target', '_blank');
		await details.getByRole('button', { name: 'Close' }).click();

		await page.getByRole('tab', { name: 'Good to know' }).click();
		await expect(page.getByText('Size M. I love dark chocolate.')).toBeVisible();
	});

	test('an empty wishlist invites the Santa to ask', async ({ browser, request }) => {
		const group = await createGroup(request, { join: 'all', draw: true });
		const recipient = await recipientOf(request, group, 'Ieva');
		const page = await openAs(browser, group, { as: 'Ieva', path: `/g/${group.groupId}/match` });
		await expect(page.getByText(`${recipient} hasn’t added any wishes yet`)).toBeVisible();
		await page.getByRole('tab', { name: 'Good to know' }).click();
		await expect(page.getByText('No notes or preferences yet.')).toBeVisible();
	});
});

test.describe('anonymous messages', () => {
	test('a Santa and their person talk without the Santa’s name ever showing', async ({ browser, request }) => {
		const group = await createGroup(request, { join: 'all', draw: true });
		const santa = await findSantaOf(request, group, 'Ieva');

		// The Santa asks from their match page.
		const santaPage = await openAs(browser, group, { as: santa, path: `/g/${group.groupId}/match` });
		await santaPage.getByLabel('Anonymous question for Ieva').fill('Silver or gold?');
		await santaPage.getByRole('button', { name: 'Send message' }).click();
		await expect(santaPage.getByText('Sent anonymously.')).toBeVisible();

		// Ieva sees a new-message notice, an unread badge and the question, from "Your Secret Santa".
		const ieva = await openAs(browser, group, { as: 'Ieva' });
		await expect(ieva.getByText('Your Secret Santa sent you a message')).toBeVisible();
		await expect(ieva.getByRole('link', { name: 'Messages (1)' })).toBeVisible();
		await expect(ieva).toHaveTitle(/^\(1\)/);
		await ieva.getByText('Your Secret Santa sent you a message').click();

		await expect(ieva.getByRole('heading', { name: 'Your Secret Santa', level: 1 })).toBeVisible();
		await expect(ieva.getByText('Someone preparing a gift for you. Who it is stays a secret.')).toBeVisible();
		const log = ieva.getByRole('log');
		await expect(log.getByText('Silver or gold?')).toBeVisible();
		await expect(log.getByText('Your Secret Santa')).toBeVisible();
		await expect(log).not.toContainText(santa);
		await expect(ieva.getByRole('link', { name: 'Messages', exact: true })).toBeVisible();

		await ieva.getByLabel('Type your message…').fill('Gold, simple designs!');
		await ieva.getByLabel('Type your message…').press('Enter');
		await expect(log.getByText('Gold, simple designs!')).toBeVisible();
		await expect(ieva.getByLabel('Type your message…')).toHaveValue('');

		// The reply reaches the Santa's thread with Ieva.
		await santaPage.goto(`/g/${group.groupId}/messages`);
		// The two conversations are separate, clearly titled blocks.
		await expect(santaPage.getByRole('region', { name: 'You give a gift to Ieva' })).toContainText(
			'Gold, simple designs!',
		);
		await expect(santaPage.getByRole('region', { name: 'Your Secret Santa gives a gift to you' })).toBeVisible();
		await santaPage.getByRole('button', { name: 'Write to Ieva' }).click();
		await expect(santaPage.getByRole('heading', { name: 'You give a gift to Ieva', level: 1 })).toBeVisible();
		await expect(santaPage.getByRole('log').getByText('You (anonymously)')).toBeVisible();
		await expect(santaPage.getByRole('log').getByText('Gold, simple designs!')).toBeVisible();
		await expect(santaPage.getByRole('log').getByText('Silver or gold?')).toBeVisible();

		// Nobody else receives anything.
		for (const name of Object.keys(group.tokens).filter((person) => person !== 'Ieva' && person !== santa)) {
			const response = await request.get(`/api/groups/${group.groupId}/me/messages`, {
				headers: { authorization: `Bearer ${group.tokens[name]}` },
			});
			const body = (await response.json()) as { withRecipient: unknown[]; withSanta: unknown[] };
			expect(body.withSanta.length + body.withRecipient.length).toBe(0);
		}
	});

	test('empty conversations explain what they are for', async ({ browser, request }) => {
		const group = await createGroup(request, { join: 'all', draw: true });
		await recipientOf(request, group, 'Jonas');
		const page = await openAs(browser, group, { as: 'Jonas', path: `/g/${group.groupId}/messages/santa` });
		await expect(page.getByText('Your Secret Santa may ask you questions here.')).toBeVisible();
	});

	test('before the draw, messages explain when they open', async ({ browser, request }) => {
		const group = await createGroup(request, { join: 'all' });
		const page = await openAs(browser, group, { as: 'Jonas', path: `/g/${group.groupId}/messages` });
		await expect(page.getByText('Conversations open after names are drawn.')).toBeVisible();
	});
});

test.describe('gift progress', () => {
	test('is private, saved and shown on the home screen', async ({ browser, request }) => {
		const group = await createGroup(request, { join: 'all', draw: true });
		await recipientOf(request, group, 'Jonas');
		const page = await openAs(browser, group, { as: 'Jonas', path: `/g/${group.groupId}/match` });

		await expect(page.getByText('nobody else sees it', { exact: false })).toBeVisible();
		await page.getByRole('radio', { name: 'I’ve wrapped the gift' }).click();
		await expect(page.getByRole('radio', { name: 'I’ve wrapped the gift' })).toHaveAttribute(
			'aria-checked',
			'true',
		);

		await page.reload();
		await expect(page.getByRole('radio', { name: 'I’ve wrapped the gift' })).toHaveAttribute(
			'aria-checked',
			'true',
		);
		await navigate(page, 'Home');
		await expect(page.getByRole('heading', { name: 'Hi, Jonas!' })).toBeVisible();
		await expect(page.getByText('I’ve wrapped the gift', { exact: true })).toBeVisible();

		// Nobody else can see it: not in the family view, not in anyone else's data.
		const publicView = await (await request.get(`/api/groups/${group.groupId}`)).text();
		expect(publicView).not.toContain('wrapped');
		const recipient = await recipientOf(request, group, 'Jonas');
		const theirView = await request.get(`/api/groups/${group.groupId}/me`, {
			headers: { authorization: `Bearer ${group.tokens[recipient]}` },
		});
		expect(((await theirView.json()) as { profile: { giftStatus: string } }).profile.giftStatus).toBe('ideas');
	});
});

/** Opens the gift on the reveal screen and returns the name it shows. */
async function openGift(page: Page): Promise<string> {
	await page.getByRole('button', { name: 'Open your gift' }).click();
	await expect(page.getByRole('heading', { name: 'You’re shopping for…' })).toBeVisible();
	await page.getByRole('button', { name: 'View Wishlist' }).click();
	await expect(page.getByRole('heading', { name: 'Your match' })).toBeVisible();
	return (await page.getByRole('heading', { level: 2 }).first().textContent())!.trim();
}

/** Finds who is buying for `name`, by asking each person's match (test-only shortcut). */
async function findSantaOf(
	request: Parameters<typeof recipientOf>[0],
	group: Parameters<typeof recipientOf>[1],
	name: string,
): Promise<string> {
	for (const giver of Object.keys(group.tokens)) {
		if (giver !== name && (await recipientOf(request, group, giver)) === name) return giver;
	}
	throw new Error(`Nobody is buying for ${name}`);
}
