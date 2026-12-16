import { expect, test } from '@playwright/test';
import { createGroup, openAs, PHOTO } from './helpers';

test.describe('profile', () => {
	test('uploads a photo that the family sees, and removes it', async ({ browser, request }) => {
		const group = await createGroup(request, { join: 'all' });
		const page = await openAs(browser, group, { as: 'Rūta', path: `/g/${group.groupId}/profile` });

		await page.locator('input[type=file]').setInputFiles(PHOTO);
		await expect(page.getByRole('button', { name: 'Remove photo' })).toBeVisible();

		const jonas = await openAs(browser, group, { as: 'Jonas', path: `/g/${group.groupId}/family` });
		const rutaRow = jonas.getByRole('listitem').filter({ hasText: 'Rūta' });
		await expect(rutaRow.locator('img')).toBeVisible();

		await page.getByRole('button', { name: 'Remove photo' }).click();
		await expect(page.getByRole('button', { name: 'Upload photo' })).toBeVisible();
		await jonas.reload();
		await expect(jonas.getByRole('listitem').filter({ hasText: 'Rūta' }).locator('img')).toHaveCount(0);
	});

	test('the personal link signs in on another device and leaves no key in the address bar', async ({
		browser,
		request,
	}) => {
		const group = await createGroup(request, { join: 'all' });
		const page = await openAs(browser, group, { as: 'Ieva', path: `/g/${group.groupId}/profile` });
		const shown = await page.getByLabel('Your personal link', { exact: true }).textContent();
		expect(shown).toContain('#k=');

		const otherDevice = await openAs(browser, null, { path: '/welcome' });
		await otherDevice.goto(`http://${shown}`);
		await expect(otherDevice.getByRole('heading', { name: 'Hi, Ieva!' })).toBeVisible();
		expect(otherDevice.url()).not.toContain('#k=');
	});

	test('the organizer link opens the organizer tools on another device', async ({ browser, request }) => {
		const group = await createGroup(request, { join: 'all' });
		const page = await openAs(browser, group, {
			as: 'Eivinas',
			organizer: true,
			path: `/g/${group.groupId}/manage`,
		});
		const shown = await page.getByLabel('Organizer link', { exact: true }).textContent();

		const otherDevice = await openAs(browser, null, { path: '/welcome' });
		await otherDevice.goto(`http://${shown}`);
		await expect(otherDevice.getByRole('heading', { name: 'Manage Group' })).toBeVisible();
		await expect(otherDevice.getByRole('button', { name: 'Delete group' })).toBeVisible();
		expect(otherDevice.url()).not.toContain('#o=');
	});

	test('forgetting the group signs this device out', async ({ browser, request }) => {
		const group = await createGroup(request, { join: 'all' });
		const page = await openAs(browser, group, { as: 'Jonas', path: `/g/${group.groupId}/profile` });
		await page.getByRole('button', { name: 'Forget this group on this device' }).click();
		await page.getByRole('dialog').getByRole('button', { name: 'Forget this group on this device' }).click();
		await expect(page.getByRole('button', { name: 'Let the Magic Begin' })).toBeVisible();

		await page.goto(`/g/${group.groupId}`);
		await expect(page).toHaveURL(/\/join$/);
		await expect(page.getByRole('button', { name: /^Jonas/ })).toBeDisabled();
	});

	test('switches language from the profile and greets in the Lithuanian vocative', async ({ browser, request }) => {
		const group = await createGroup(request, { join: 'all' });
		const page = await openAs(browser, group, { as: 'Jonas', path: `/g/${group.groupId}/profile` });
		await page.getByRole('button', { name: 'LT' }).click();
		await expect(page.getByRole('heading', { name: 'Profilis' })).toBeVisible();
		await page
			.getByRole('navigation', { name: 'Pagrindinė navigacija' })
			.getByRole('link', { name: 'Pradžia' })
			.click();
		await expect(page.getByRole('heading', { name: 'Labas, Jonai!' })).toBeVisible();
		await expect(page.getByText('30 € žmogui')).toBeVisible();
		await expect(page.getByText('4 dalyviai')).toBeVisible();
	});

	test('lists every group on this device and switches between them', async ({ browser, request }) => {
		const first = await createGroup(request, { title: 'Family Christmas', join: 'all' });
		const page = await openAs(browser, first, { as: 'Jonas', path: `/g/${first.groupId}/profile` });
		const second = await createGroup(request, {
			title: 'Office party',
			names: ['Jonas', 'Ana', 'Ben'],
			join: 'all',
		});
		await page.goto(`/g/${second.groupId}#k=${second.tokens['Jonas']}`);
		await expect(page.getByRole('heading', { name: 'Hi, Jonas!' })).toBeVisible();
		await expect(page.getByText(/^Office party ·/)).toBeVisible();

		await page.goto(`/g/${second.groupId}/profile`);
		await page.getByRole('button', { name: /^Family Christmas/ }).click();
		await expect(page.getByText(/^Family Christmas ·/)).toBeVisible();
	});
});
