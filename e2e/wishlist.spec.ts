import { expect, test } from '@playwright/test';
import { createGroup, NOT_AN_IMAGE, openAs, PHOTO } from './helpers';

test.describe('my wishlist', () => {
	test('adds, edits and removes a wish', async ({ browser, request }) => {
		const group = await createGroup(request, { join: ['Eivinas'] });
		const page = await openAs(browser, group, { as: 'Eivinas', path: `/g/${group.groupId}/wishlist` });

		await expect(page.getByText('You haven’t written any wishes yet')).toBeVisible();
		await page.getByRole('button', { name: 'Add a gift idea' }).first().click();
		let dialog = page.getByRole('dialog', { name: 'New gift idea' });
		await dialog.getByLabel('What would you like?').fill('Board game');
		await dialog.getByLabel('Approximate price (EUR)').fill('24,9');
		await dialog.getByRole('button', { name: 'Save' }).click();

		const card = page.getByRole('button', { name: /Board game/ });
		await expect(card).toContainText('€24.90');
		await expect(page.getByText('1 gift idea', { exact: true })).toBeVisible();

		await card.click();
		dialog = page.getByRole('dialog', { name: 'Edit gift idea' });
		await dialog.getByLabel('What would you like?').fill('Board game: Wingspan');
		await dialog.getByRole('button', { name: 'Save' }).click();
		await expect(page.getByRole('button', { name: /Board game: Wingspan/ })).toBeVisible();

		await page.reload();
		await page.getByRole('button', { name: /Board game: Wingspan/ }).click();
		await page.getByRole('dialog', { name: 'Edit gift idea' }).getByRole('button', { name: 'Remove' }).click();
		const confirm = page.getByRole('dialog', { name: 'Remove this gift idea?' });
		await expect(confirm).toContainText('“Board game: Wingspan” will be removed');
		await confirm.getByRole('button', { name: 'Remove' }).click();
		await expect(page.getByText('You haven’t written any wishes yet')).toBeVisible();
	});

	test('validates the name, link and price', async ({ browser, request }) => {
		const group = await createGroup(request, { join: ['Eivinas'] });
		const page = await openAs(browser, group, { as: 'Eivinas', path: `/g/${group.groupId}/wishlist` });
		await page.getByRole('button', { name: 'Add a gift idea' }).first().click();
		const dialog = page.getByRole('dialog', { name: 'New gift idea' });

		await dialog.getByRole('button', { name: 'Save' }).click();
		await expect(dialog.getByText('Enter what you’d like.')).toBeVisible();

		await dialog.getByLabel('What would you like?').fill('Something');
		await dialog.getByLabel('Link to a shop (optional)').fill('javascript:alert(1)');
		await dialog.getByLabel('Approximate price (EUR)').fill('12,345');
		await dialog.getByRole('button', { name: 'Save' }).click();
		await expect(dialog.getByText('Enter a full link starting with https://')).toBeVisible();
		await expect(dialog.getByText('Enter a price, like 24.90')).toBeVisible();

		// The price field ignores letters as they are typed.
		await dialog.getByLabel('Approximate price (EUR)').fill('');
		await dialog.getByLabel('Approximate price (EUR)').pressSequentially('1a2b');
		await expect(dialog.getByLabel('Approximate price (EUR)')).toHaveValue('12');

		await dialog.getByRole('button', { name: 'Cancel' }).click();
		await expect(page.getByText('You haven’t written any wishes yet')).toBeVisible();
	});

	test('uploads, replaces and removes a product photo', async ({ browser, request }) => {
		const group = await createGroup(request, { join: ['Eivinas'] });
		const page = await openAs(browser, group, { as: 'Eivinas', path: `/g/${group.groupId}/wishlist` });
		await page.getByRole('button', { name: 'Add a gift idea' }).first().click();
		const dialog = page.getByRole('dialog', { name: 'New gift idea' });
		await dialog.getByLabel('What would you like?').fill('Candle');

		await dialog.locator('input[type=file]').setInputFiles(NOT_AN_IMAGE);
		await expect(dialog.getByText('This photo couldn’t be read. Try another one.')).toBeVisible();

		await dialog.locator('input[type=file]').setInputFiles(PHOTO);
		await expect(dialog.locator('img')).toBeVisible();
		await dialog.getByRole('button', { name: 'Save' }).click();

		const card = page.getByRole('button', { name: /Candle/ });
		const image = card.locator('img');
		await expect(image).toBeVisible();
		expect(await image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);

		await card.click();
		const edit = page.getByRole('dialog', { name: 'Edit gift idea' });
		await edit.getByRole('button', { name: 'Remove photo' }).click();
		await edit.getByRole('button', { name: 'Save' }).click();
		await expect(page.getByRole('button', { name: /Candle/ }).locator('img')).toHaveCount(0);
	});

	test('saves gift preferences', async ({ browser, request }) => {
		const group = await createGroup(request, { join: ['Eivinas'] });
		const page = await openAs(browser, group, { as: 'Eivinas', path: `/g/${group.groupId}/wishlist` });
		const preferences = page.getByLabel('Good to know about you');
		await expect(page.getByRole('button', { name: 'Save' })).toHaveCount(0);
		await preferences.fill('Size L.\nNo more mugs, please!');
		await page.getByRole('button', { name: 'Save' }).click();
		await expect(page.getByText('Saved')).toBeVisible();

		await page.reload();
		await expect(page.getByLabel('Good to know about you')).toHaveValue('Size L.\nNo more mugs, please!');
	});

	test('the home screen links to the wishlist and counts ideas', async ({ browser, request }) => {
		const group = await createGroup(request, { join: ['Eivinas'] });
		await request.patch(`/api/groups/${group.groupId}/me/profile`, {
			headers: { authorization: `Bearer ${group.tokens['Eivinas']}` },
			data: {
				wishlist: {
					items: [
						{ id: 'wish1', title: 'Book' },
						{ id: 'wish2', title: 'Socks' },
					],
					preferences: '',
				},
			},
		});
		const page = await openAs(browser, group, { as: 'Eivinas' });
		await page.getByRole('button', { name: /My wishes\s*2 ideas/ }).click();
		await expect(page.getByRole('heading', { name: 'My wishes' })).toBeVisible();
	});
});
