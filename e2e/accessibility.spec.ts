import { expect, test } from '@playwright/test';
import { createGroup, expectAccessible, openAs, recipientOf } from './helpers';

/** Every screen is checked for serious WCAG 2.1 A/AA problems with axe. */
test.describe('accessibility', () => {
	test('welcome and create screens', async ({ browser }) => {
		const page = await openAs(browser, null, { path: '/' });
		await expectAccessible(page);
		await page.goto('/create');
		await expect(page.getByRole('heading', { name: 'Create Group' })).toBeVisible();
		await expectAccessible(page);
	});

	test('join screen', async ({ browser, request }) => {
		const group = await createGroup(request, { join: ['Eivinas'] });
		const page = await openAs(browser, group, { path: `/g/${group.groupId}/join` });
		await expect(page.getByRole('heading', { name: 'You’re invited!' })).toBeVisible();
		await expectAccessible(page);
		await page.getByRole('button', { name: 'Start' }).click();
		await expect(page.getByRole('heading', { name: 'Who are you?' })).toBeVisible();
		await expectAccessible(page);
	});

	test('screens before the draw', async ({ browser, request }) => {
		const group = await createGroup(request, { join: 'all' });
		const page = await openAs(browser, group, { as: 'Eivinas', organizer: true });
		for (const path of ['', '/wishlist', '/messages', '/family', '/profile', '/manage']) {
			await page.goto(`/g/${group.groupId}${path}`);
			await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
			await expectAccessible(page);
		}
	});

	test('screens after the draw, in both languages', async ({ browser, request }) => {
		const group = await createGroup(request, { join: 'all', draw: true });
		for (const language of ['en', 'lt'] as const) {
			const page = await openAs(browser, group, { as: 'Jonas', language });
			await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
			await expectAccessible(page);
			await page.goto(`/g/${group.groupId}/reveal`);
			await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
			await expectAccessible(page);
		}
		// Messages in both directions, so bubbles of both kinds are checked.
		for (const name of Object.keys(group.tokens)) {
			await recipientOf(request, group, name);
			await request.post(`/api/groups/${group.groupId}/me/messages`, {
				headers: { authorization: `Bearer ${group.tokens[name]}` },
				data: { thread: 'withRecipient', text: `A question from ${name}'s Santa` },
			});
		}
		await request.post(`/api/groups/${group.groupId}/me/messages`, {
			headers: { authorization: `Bearer ${group.tokens['Jonas']}` },
			data: { thread: 'withSanta', text: 'Thank you!' },
		});
		const page = await openAs(browser, group, { as: 'Jonas' });
		for (const path of ['', '/match', '/messages', '/messages/recipient', '/messages/santa']) {
			await page.goto(`/g/${group.groupId}${path}`);
			await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
			await expectAccessible(page);
		}
	});
});
