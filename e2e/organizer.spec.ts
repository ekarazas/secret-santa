import { expect, test } from '@playwright/test';
import { createGroup, navigate, openAs, PHOTO, recipientOf } from './helpers';

test.describe('organizer tools', () => {
	test('changes the date, budget and currency for everyone', async ({ browser, request }) => {
		const group = await createGroup(request, { join: 'all' });
		const organizer = await openAs(browser, group, {
			as: 'Eivinas',
			organizer: true,
			path: `/g/${group.groupId}/manage`,
		});

		await organizer.getByLabel('Gift budget').fill('50');
		await organizer.getByRole('combobox', { name: 'Currency' }).click();
		await organizer.getByRole('option', { name: 'GBP' }).click();
		await organizer.getByLabel('Group name').fill('Cousins Christmas');
		await organizer.getByRole('button', { name: 'Save details' }).click();
		await expect(organizer.getByText('Saved')).toBeVisible();

		const jonas = await openAs(browser, group, { as: 'Jonas' });
		await expect(jonas.getByText('£50 per person')).toBeVisible();
		await expect(jonas.getByText(/^Cousins Christmas ·/)).toBeVisible();
	});

	test('adds, renames and removes people before the draw', async ({ browser, request }) => {
		const group = await createGroup(request, { join: ['Eivinas', 'Jonas'] });
		const organizer = await openAs(browser, group, {
			as: 'Eivinas',
			organizer: true,
			path: `/g/${group.groupId}/manage`,
		});

		await organizer.getByRole('button', { name: 'Edit participants and rules' }).click();
		await organizer.getByLabel('New family member').fill('Aunt Rasa');
		await organizer.getByLabel('New family member').press('Enter');
		await organizer.getByLabel('Name 4').fill('Ieva P.');
		await organizer.getByRole('button', { name: 'Remove Jonas' }).click();
		await organizer.getByRole('button', { name: 'Save participants and rules' }).click();
		await expect(organizer.getByText('Saved')).toBeVisible();

		const list = organizer.getByRole('list').first();
		await expect(list).toContainText('Aunt Rasa');
		await expect(list).toContainText('Ieva P.');
		await expect(list).not.toContainText('Jonas');

		// Jonas was removed, so his key no longer works.
		const jonas = await openAs(browser, group, { as: 'Jonas' });
		await expect(jonas.getByRole('heading', { name: 'This link no longer works' })).toBeVisible();
	});

	test('cannot save people and rules that leave no valid draw', async ({ browser, request }) => {
		const group = await createGroup(request, { names: ['Eivinas', 'Rūta', 'Jonas'], join: ['Eivinas'] });
		const organizer = await openAs(browser, group, {
			as: 'Eivinas',
			organizer: true,
			path: `/g/${group.groupId}/manage`,
		});
		await organizer.getByRole('button', { name: 'Edit participants and rules' }).click();
		await organizer.getByRole('switch', { name: 'Keep couples apart' }).check();
		await organizer.getByRole('combobox', { name: 'Select' }).first().click();
		await organizer.getByRole('option', { name: 'Rūta' }).click();
		await organizer.getByRole('combobox', { name: 'Select' }).nth(1).click();
		await organizer.getByRole('option', { name: 'Jonas' }).click();
		await expect(organizer.getByText('These rules leave no valid draw.')).toBeVisible();
		await expect(organizer.getByRole('button', { name: 'Save participants and rules' })).toBeDisabled();
	});

	test('people are locked once names are drawn', async ({ browser, request }) => {
		const group = await createGroup(request, { join: 'all', draw: true });
		const organizer = await openAs(browser, group, {
			as: 'Eivinas',
			organizer: true,
			path: `/g/${group.groupId}/manage`,
		});
		await expect(organizer.getByRole('heading', { name: 'The Draw is Complete!' })).toBeVisible();
		await expect(organizer.getByText('Names have been drawn, so participants can no longer change.')).toBeVisible();
		await expect(organizer.getByRole('button', { name: 'Edit participants and rules' })).toHaveCount(0);
		await expect(organizer.getByRole('button', { name: 'Draw Secret Santas' })).toHaveCount(0);
	});

	test('resets a lost link: the old one stops, the person rejoins, their match stays', async ({
		browser,
		request,
	}) => {
		const group = await createGroup(request, { join: 'all', draw: true });
		const before = await recipientOf(request, group, 'Jonas');
		const oldPhone = await openAs(browser, group, { as: 'Jonas' });
		await expect(oldPhone.getByRole('heading', { name: 'Hi, Jonas!' })).toBeVisible();

		const organizer = await openAs(browser, group, {
			as: 'Eivinas',
			organizer: true,
			path: `/g/${group.groupId}/manage`,
		});
		await organizer.getByRole('button', { name: 'Invite: Jonas' }).click();
		await organizer.getByRole('menuitem', { name: 'Reset Jonas’s link' }).click();
		await organizer.getByRole('dialog').getByRole('button', { name: 'Reset link' }).click();
		await expect(organizer.getByText('Link reset. Send Jonas the invite link again.')).toBeVisible();

		await oldPhone.reload();
		await expect(oldPhone.getByRole('heading', { name: 'This link no longer works' })).toBeVisible();
		await oldPhone.getByRole('button', { name: 'Pick my name' }).click();
		await oldPhone.getByRole('button', { name: /^Jonas/ }).click();
		await oldPhone.getByRole('button', { name: 'Yes, that’s me' }).click();

		// The match was opened before, so home shows it straight away.
		await expect(oldPhone.getByRole('heading', { name: before })).toBeVisible();
	});

	test('the invite menu offers a personal email invitation', async ({ browser, request }) => {
		const group = await createGroup(request);
		const organizer = await openAs(browser, group, {
			as: 'Eivinas',
			organizer: true,
			path: `/g/${group.groupId}/manage`,
		});
		await organizer.getByRole('button', { name: 'Invite: Rūta' }).click();
		const email = organizer.getByRole('menuitem', { name: 'Send by email' });
		const href = decodeURIComponent((await email.getAttribute('href')) ?? '');
		expect(href).toMatch(/^mailto:\?subject=You’re invited to Family Christmas&body=/);
		expect(href).toContain(`/g/${group.groupId}/join?p=`);
	});

	test('resets the draw only after an explicit confirmation', async ({ browser, request }) => {
		const group = await createGroup(request, { join: 'all', draw: true });
		const organizer = await openAs(browser, group, {
			as: 'Eivinas',
			organizer: true,
			path: `/g/${group.groupId}/manage`,
		});

		await organizer.getByRole('button', { name: 'Reset draw' }).click();
		const dialog = organizer.getByRole('dialog', { name: 'Reset the draw?' });
		const confirm = dialog.getByRole('button', { name: 'Reset draw' });
		await expect(confirm).toBeDisabled();
		await dialog.getByLabel('I understand, reset the draw').check();
		await confirm.click();
		await expect(organizer.getByText('The draw was reset.', { exact: false })).toBeVisible();
		await expect(organizer.getByRole('button', { name: 'Draw Secret Santas' })).toBeVisible();

		const jonas = await openAs(browser, group, { as: 'Jonas' });
		await expect(jonas.getByText('Names haven’t been drawn yet.')).toBeVisible();
	});

	test('deletes the group for everyone', async ({ browser, request }) => {
		const group = await createGroup(request, { join: 'all' });
		const organizer = await openAs(browser, group, {
			as: 'Eivinas',
			organizer: true,
			path: `/g/${group.groupId}/manage`,
		});
		await organizer.getByRole('button', { name: 'Delete group' }).click();
		await organizer
			.getByRole('dialog', { name: 'Delete “Family Christmas”?' })
			.getByRole('button', { name: 'Delete group' })
			.click();
		await expect(organizer.getByRole('button', { name: 'Let the Magic Begin' })).toBeVisible();

		const jonas = await openAs(browser, group, { as: 'Jonas' });
		await expect(jonas.getByText('This group doesn’t exist or has been deleted.')).toBeVisible();
	});

	test('people without the organizer key cannot manage the group', async ({ browser, request }) => {
		const group = await createGroup(request, { join: 'all' });
		const jonas = await openAs(browser, group, { as: 'Jonas', path: `/g/${group.groupId}/manage` });
		await expect(jonas.getByText('You need the organizer link to manage this group.')).toBeVisible();
		await navigateHome(jonas);
		await navigate(jonas, 'Family');
		await expect(jonas.getByRole('button', { name: 'Manage group' })).toHaveCount(0);
	});
});

async function navigateHome(page: import('@playwright/test').Page) {
	await page.getByRole('button', { name: 'Back', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Hi, Jonas!' })).toBeVisible();
}

test.describe('photos', () => {
	test('the organizer adds a photo for someone who has not joined, and removes it', async ({ browser, request }) => {
		const group = await createGroup(request, { names: ['Eivinas', 'Močiutė', 'Jonas'], join: ['Eivinas'] });
		const organizer = await openAs(browser, group, {
			as: 'Eivinas',
			organizer: true,
			path: `/g/${group.groupId}/manage`,
		});
		const row = organizer.getByRole('listitem').filter({ hasText: 'Močiutė' });
		await row.getByRole('button', { name: 'Add photo: Močiutė' }).click();
		await organizer.locator('input[type=file]').last().setInputFiles(PHOTO);
		await expect(organizer.getByText('Photo saved')).toBeVisible();
		await expect(row.locator('img')).toBeVisible();

		// Everyone in the family sees it.
		const jonas = await openAs(browser, group, { path: `/g/${group.groupId}/join` });
		await jonas.getByRole('button', { name: 'Start' }).click();
		await expect(jonas.getByRole('button', { name: /^Močiutė/ }).locator('img')).toBeVisible();

		await organizer.getByRole('button', { name: 'Invite: Močiutė' }).click();
		await organizer.getByRole('menuitem', { name: 'Remove photo' }).click();
		await expect(row.locator('img')).toHaveCount(0);
	});
});
