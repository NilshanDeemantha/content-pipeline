import { expect, test } from '@playwright/test';
import { E2E_PASSWORD } from './global-setup';
import { signedIn } from './helpers';

test('Lead adds a user, then deactivates them: they are told they were signed out', async ({
  browser,
}) => {
  const marcus = await signedIn(browser, 'marcus');
  await marcus.goto('/users');
  await marcus.getByRole('button', { name: 'Add user' }).click();
  await marcus.getByLabel('Name').fill('Erin');
  await marcus.getByLabel('Email').fill('erin@upview.local');
  await marcus.getByRole('button', { name: 'Create user' }).click();
  const temporary = (await marcus.getByRole('dialog').locator('code').textContent())!.trim();
  await marcus.getByRole('button', { name: 'Done' }).click();

  // Erin's first sign-in.
  const erin = await (await browser.newContext()).newPage();
  await erin.goto('/login');
  await erin.waitForLoadState('networkidle');
  await erin.getByLabel('Email').fill('erin@upview.local');
  await erin.getByLabel('Password', { exact: true }).fill(temporary);
  await erin.getByRole('button', { name: 'Sign in' }).click();
  await erin.getByLabel('Current password').fill(temporary);
  await erin.getByLabel('New password', { exact: true }).fill(E2E_PASSWORD);
  await erin.getByLabel('Confirm new password').fill(E2E_PASSWORD);
  await erin.getByRole('button', { name: 'Save and continue' }).click();
  await expect(erin).toHaveURL(/\/board/);

  // The Lead deactivates Erin. There is no password reset on the Users page.
  const row = marcus.getByRole('row', { name: /Erin/ });
  await expect(row.getByRole('button', { name: 'Reset password' })).toHaveCount(0);
  await row.getByRole('button', { name: 'Deactivate' }).click();
  await marcus.getByRole('dialog').getByRole('button', { name: 'Deactivate' }).click();
  await expect(marcus.getByText('Erin deactivated')).toBeVisible();

  // Erin is signed out (her live stream drops, or her next request fails) and is told why.
  await expect(erin).toHaveURL(/\/login/);
  await expect(erin.getByText('You were signed out')).toBeVisible();
});

test('a Creator opening /users (or /user) is told it is not allowed, not that it does not exist', async ({
  browser,
}) => {
  const samira = await signedIn(browser, 'samira');
  await samira.goto('/users');
  await expect(samira.getByRole('heading', { name: 'Not allowed' })).toBeVisible();
  await expect(samira.getByText('Only the Brand Lead can manage users.')).toBeVisible();

  await samira.goto('/user'); // the singular typo lands on the same page
  await expect(samira).toHaveURL(/\/users$/);
  await expect(samira.getByRole('heading', { name: 'Not allowed' })).toBeVisible();
});
