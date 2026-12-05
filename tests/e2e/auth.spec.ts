import { expect, test } from '@playwright/test';
import { E2E_PASSWORD } from './global-setup';

test('first sign-in with the temporary password forces a change, then opens the board', async ({
  page,
}) => {
  const temporary = Object.values(
    JSON.parse(process.env.E2E_TEMPORARY!) as Record<string, string>,
  )[0]!;
  await page.goto('/login');
  await page.getByLabel('Email').fill('daniel@upview.local');
  await page.getByLabel('Password', { exact: true }).fill(temporary);
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page).toHaveURL(/\/change-password/);
  await page.getByLabel('Current password').fill(temporary);
  await page.getByLabel('New password', { exact: true }).fill(E2E_PASSWORD);
  await page.getByLabel('Confirm new password').fill(E2E_PASSWORD);
  await page.getByRole('button', { name: 'Save and continue' }).click();

  await expect(page).toHaveURL(/\/board/);
  await expect(page.getByRole('button', { name: 'New campaign' })).toBeVisible();
});
