import { expect, test } from '@playwright/test';
import { createGroup, openAs } from './helpers';

test.describe('welcome screen', () => {
	test('the main button asks for an invite link and checks it', async ({ browser, request }) => {
		const group = await createGroup(request);
		const page = await openAs(browser, null, { path: '/' });

		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Secret Santa');
		await page.getByRole('button', { name: 'Let the Magic Begin' }).click();

		const dialog = page.getByRole('dialog', { name: 'Join your family' });
		const field = dialog.getByLabel('Invite link');
		await field.fill('https://example.com/not-a-group');
		await dialog.getByRole('button', { name: 'Continue' }).click();
		await expect(dialog.getByText('That doesn’t look like an invite link.')).toBeVisible();

		await field.fill(`http://localhost:5190/g/${group.groupId}/join`);
		await dialog.getByRole('button', { name: 'Continue' }).click();
		await expect(page).toHaveURL(new RegExp(`/g/${group.groupId}/join$`));
		await expect(page.getByRole('heading', { name: 'Who are you?' })).toBeVisible();
	});

	test('the dialog can be cancelled and the continue button waits for text', async ({ browser }) => {
		const page = await openAs(browser, null, { path: '/' });
		await page.getByRole('button', { name: 'Let the Magic Begin' }).click();
		const dialog = page.getByRole('dialog', { name: 'Join your family' });
		await expect(dialog.getByRole('button', { name: 'Continue' })).toBeDisabled();
		await dialog.getByRole('button', { name: 'Cancel' }).click();
		await expect(dialog).toBeHidden();
	});

	test('the secondary link opens the new group form', async ({ browser }) => {
		const page = await openAs(browser, null, { path: '/' });
		await page.getByRole('button', { name: 'Create a new group' }).click();
		await expect(page).toHaveURL(/\/create$/);
		await expect(page.getByRole('heading', { name: 'Create Group' })).toBeVisible();
	});

	test('is in Lithuanian on a first visit, whatever the browser language', async ({ browser }) => {
		const page = await openAs(browser, null, { path: '/', language: null });
		await expect(page.getByRole('button', { name: 'Tegul prasideda magija' })).toBeVisible();
		await expect(page.locator('html')).toHaveAttribute('lang', 'lt');
	});

	test('switches to Lithuanian and remembers the choice', async ({ browser }) => {
		const page = await openAs(browser, null, { path: '/' });
		await page.getByRole('button', { name: 'LT' }).click();
		await expect(page.getByRole('button', { name: 'Tegul prasideda magija' })).toBeVisible();
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Slaptasis Kalėdų Senelis');
		await expect(page.locator('html')).toHaveAttribute('lang', 'lt');
		await expect(page).toHaveTitle('Slaptasis Kalėdų Senelis');

		await page.reload();
		await expect(page.getByRole('button', { name: 'Tegul prasideda magija' })).toBeVisible();
	});

	test('the music button switches the background music off and remembers it', async ({ browser }) => {
		const page = await openAs(browser, null, { path: '/' });
		const music = page.getByRole('button', { name: 'Background music' });
		await expect(music).toHaveAttribute('aria-pressed', 'true');
		await music.click();
		await expect(music).toHaveAttribute('aria-pressed', 'false');
		await page.reload();
		await expect(page.getByRole('button', { name: 'Background music' })).toHaveAttribute('aria-pressed', 'false');
	});

	test('someone who has joined goes straight to their group', async ({ browser, request }) => {
		const group = await createGroup(request);
		const page = await openAs(browser, group, { as: 'Eivinas', path: '/' });
		await expect(page).toHaveURL(new RegExp(`/g/${group.groupId}$`));
		await expect(page.getByRole('heading', { name: 'Hi, Eivinas!' })).toBeVisible();
	});

	test('an unknown address shows a friendly not-found page', async ({ browser }) => {
		const page = await openAs(browser, null, { path: '/no/such/page' });
		await expect(page.getByRole('heading', { name: 'Nothing here' })).toBeVisible();
		await page.getByRole('button', { name: 'Go to start' }).click();
		await expect(page.getByRole('button', { name: 'Let the Magic Begin' })).toBeVisible();
	});

	test('a group that does not exist says so on the join page', async ({ browser }) => {
		const page = await openAs(browser, null, { path: '/g/DoesNotExist12345/join' });
		await expect(page.getByText('This group doesn’t exist or has been deleted.')).toBeVisible();
	});
});
