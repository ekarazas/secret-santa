import { expect, test, type Page } from '@playwright/test';
import { createGroup, openAs } from './helpers';

async function addPeople(page: Page, names: string[]) {
	const field = page.getByLabel('New family member');
	for (const name of names) {
		await field.fill(name);
		await field.press('Enter');
	}
}

test.describe('creating a group', () => {
	test('explains what is missing instead of sending a broken form', async ({ browser }) => {
		const page = await openAs(browser, null, { path: '/create' });
		await page.getByLabel('Group name').fill('');
		await page.getByRole('button', { name: 'Create group' }).click();

		await expect(page.getByText('Give the group a name.')).toBeVisible();
		await expect(page.getByText('Enter a name.')).toBeVisible();
		await expect(page.getByText('Add at least 3 people.')).toBeVisible();
		await expect(page).toHaveURL(/\/create$/);
	});

	test('does not add the same name twice', async ({ browser }) => {
		const page = await openAs(browser, null, { path: '/create' });
		await addPeople(page, ['Ieva', 'ieva']);
		await expect(page.getByText('This name is already in the list.')).toBeVisible();
		await expect(page.getByLabel(/^Name \d$/)).toHaveCount(1);
	});

	test('warns while editing when the rules make a draw impossible', async ({ browser }) => {
		const page = await openAs(browser, null, { path: '/create' });
		await page.getByLabel('Group name').fill('Tiny family');
		await page.getByLabel('Your name').fill('Eivinas');
		await addPeople(page, ['Rūta', 'Jonas']);

		await page.getByRole('switch', { name: 'Keep couples apart' }).check();
		await page.getByRole('combobox', { name: 'Select' }).first().click();
		await page.getByRole('option', { name: 'Rūta' }).click();
		await page.getByRole('combobox', { name: 'Select' }).nth(1).click();
		await page.getByRole('option', { name: 'Jonas' }).click();

		await expect(page.getByText('These rules leave no valid draw.')).toBeVisible();
		await page.getByRole('button', { name: 'Create group' }).click();
		await expect(page).toHaveURL(/\/create$/);

		// Removing the rule makes the draw possible again.
		await page.getByRole('switch', { name: 'Keep couples apart' }).uncheck();
		await expect(page.getByText('These rules leave no valid draw.')).toBeHidden();
	});

	test('creates a group with an organizer who takes part', async ({ browser }) => {
		const page = await openAs(browser, null, { path: '/create' });
		await page.getByLabel('Group name').fill('Christmas at Grandma’s');
		await page.getByLabel('Gift budget').fill('40');
		await page.getByLabel('Note for everyone (optional)').fill('Bring something handmade.');
		await page.getByLabel('Your name').fill('Eivinas');
		await addPeople(page, ['Rūta', 'Jonas', 'Ieva']);

		// Renaming someone in the list works in place.
		await page.getByLabel('Name 4').fill('Ieva P.');

		await page.getByRole('switch', { name: 'Keep couples apart' }).check();
		await page.getByRole('combobox', { name: 'Select' }).first().click();
		await page.getByRole('option', { name: 'Eivinas' }).click();
		await page.getByRole('combobox', { name: 'Select' }).nth(1).click();
		await page.getByRole('option', { name: 'Rūta' }).click();

		await page.getByRole('button', { name: 'Create group' }).click();

		await expect(page).toHaveURL(/\/g\/[\w-]+\/manage$/);
		await expect(page.getByRole('heading', { name: 'Manage Group' })).toBeVisible();
		await expect(page.getByText('Christmas at Grandma’s · Only you can see this page.')).toBeVisible();
		for (const name of ['Eivinas', 'Rūta', 'Jonas', 'Ieva P.']) {
			await expect(page.getByRole('listitem').filter({ hasText: name }).first()).toBeVisible();
		}
		await expect(page.getByText('1 of 4 joined')).toBeVisible();

		// The organizer has already joined as themselves.
		await page.getByRole('button', { name: 'Back', exact: true }).click();
		await expect(page.getByRole('heading', { name: 'Hi, Eivinas!' })).toBeVisible();
		await expect(page.getByText('€40 per person')).toBeVisible();
		await expect(page.getByText('4 participants')).toBeVisible();
	});

	test('an organizer who does not take part gets only the organizer tools', async ({ browser }) => {
		const page = await openAs(browser, null, { path: '/create' });
		await page.getByLabel('Group name').fill('The cousins');
		await page.getByLabel('Your name').fill('Aunt Rasa');
		await page.getByRole('switch', { name: 'I’m taking part too' }).uncheck();
		await addPeople(page, ['Tomas', 'Greta', 'Paulius']);
		await page.getByRole('button', { name: 'Create group' }).click();

		await expect(page.getByRole('heading', { name: 'Manage Group' })).toBeVisible();
		await expect(page.getByText('0 of 3 joined')).toBeVisible();
		await expect(page.getByRole('listitem').filter({ hasText: 'Aunt Rasa' })).toHaveCount(0);

		const groupPath = new URL(page.url()).pathname.replace(/\/manage$/, '');
		await page.goto(groupPath);
		await expect(page).toHaveURL(/\/manage$/);
	});
});

test.describe('dates and times', () => {
	test('use the Lithuanian format: year-month-day and the 24-hour clock', async ({ browser }) => {
		const page = await openAs(browser, null, { path: '/create' });
		const date = page.getByRole('textbox', { name: 'Exchange date' });
		const time = page.getByRole('textbox', { name: 'Time' });
		await expect(date).toHaveValue(/^\d{4}-12-24$/);
		await expect(time).toHaveValue('18:00');

		// Typed like any text: separators appear by themselves, Backspace removes one character at a time.
		await time.fill('');
		await time.pressSequentially('0705');
		await expect(time).toHaveValue('07:05');
		await time.press('Backspace');
		await time.press('Backspace');
		await expect(time).toHaveValue('07');
		await time.pressSequentially('30');
		await expect(time).toHaveValue('07:30');

		// An unfinished value is put back when leaving the field.
		await date.fill('2027-12');
		await date.blur();
		await expect(date).toHaveValue(/^\d{4}-12-24$/);
		await date.fill('');
		await date.pressSequentially('20271223');
		await expect(date).toHaveValue('2027-12-23');

		// The calendar sets the date too.
		await page.getByRole('button', { name: 'Choose date' }).click();
		const calendar = page.getByRole('dialog', { name: 'Choose a date' });
		await calendar.getByRole('gridcell', { name: '24' }).click();
		await expect(calendar).toBeHidden();
		await expect(date).toHaveValue('2027-12-24');

		await page.getByLabel('Group name').fill('Morning gifts');
		await page.getByLabel('Your name').fill('Eivinas');
		for (const name of ['Rūta', 'Jonas']) {
			await page.getByLabel('New family member').fill(name);
			await page.getByLabel('New family member').press('Enter');
		}
		await page.getByRole('button', { name: 'Create group' }).click();
		await page.getByRole('button', { name: 'Back', exact: true }).click();
		await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Family' }).click();
		await expect(page.getByText('2027-12-24 07:30')).toBeVisible();
	});

	test('shows Lithuanian month names in the Lithuanian interface', async ({ browser, request }) => {
		const group = await createGroup(request, { join: ['Eivinas'], date: '2027-12-24' });
		const page = await openAs(browser, group, {
			as: 'Eivinas',
			language: 'lt',
			path: `/g/${group.groupId}/family`,
		});
		await expect(page.getByText('2027 m. gruodžio 24 d. 18:00')).toBeVisible();
		await page.goto(`/g/${group.groupId}`);
		await expect(page.getByText(/2027 m\. gruodžio 24 d\./)).toBeVisible();
	});
});
