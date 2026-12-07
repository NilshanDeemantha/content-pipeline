import { expect, test } from '@playwright/test';
import { card, signedIn } from './helpers';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

test('a failed status change rolls the card back and tells the user, then Retry succeeds', async ({
  browser,
}) => {
  const title = 'E2E rollback draft';
  const samira = await signedIn(browser, 'samira');
  const column = (name: string) => samira.getByRole('region', { name, exact: true });

  await samira.getByRole('button', { name: 'New campaign' }).click();
  await samira.getByRole('textbox', { name: /^Title/ }).fill(title);
  await samira.getByLabel('Add image or video').setInputFiles({
    name: 'e2e.png',
    mimeType: 'image/png',
    buffer: PNG,
  });
  await expect(samira.getByRole('link', { name: 'Open image full size' })).toBeVisible();
  await samira.getByRole('button', { name: 'Create draft' }).click();
  await expect(card(column('Draft'), title)).toBeVisible();

  // The server fails the move, slowly enough to see the optimistic state first.
  let release = () => {};
  const held = new Promise<void>((r) => (release = r));
  await samira.route('**/api/v1/items/*/actions', async (route) => {
    await held;
    await route.fulfill({
      status: 500,
      contentType: 'application/problem+json',
      body: JSON.stringify({
        type: '/p',
        title: 'Internal',
        status: 500,
        detail: 'boom',
        code: 'INTERNAL',
      }),
    });
  });

  await card(samira, title).click();
  await samira.getByRole('button', { name: 'Submit for review' }).click();
  await samira.getByRole('combobox', { name: 'Reviewer' }).click();
  await samira.getByRole('option', { name: 'Alex' }).click();
  await samira.getByRole('button', { name: 'Submit', exact: true }).click();
  await samira.getByRole('button', { name: 'Close' }).click();

  // Optimistic: the card has already moved to In Review and says it is saving.
  const moved = card(column('In Review'), title);
  await expect(moved).toBeVisible();
  await expect(
    column('In Review').getByRole('status').filter({ hasText: 'Saving…' }),
  ).toBeVisible();

  release();

  // Rolled back to Draft, with an error toast that offers Retry.
  await expect(card(column('Draft'), title)).toBeVisible();
  await expect(moved).toHaveCount(0);
  await expect(samira.getByText(/Something went wrong on our side/)).toBeVisible();

  await samira.unroute('**/api/v1/items/*/actions');
  await samira.getByRole('button', { name: 'Retry' }).click();
  await expect(samira.getByText(/submitted to Alex/)).toBeVisible();
  await expect(card(column('In Review'), title)).toBeVisible();
});
