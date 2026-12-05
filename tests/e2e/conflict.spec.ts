import { expect, test } from '@playwright/test';
import { signedIn } from './helpers';

test('two sessions edit the same draft: the second sees the edit conflict dialog', async ({
  browser,
}) => {
  const a = await signedIn(browser, 'samira');
  const b = await signedIn(browser, 'samira');
  for (const p of [a, b]) {
    await p.goto('/board?item=111');
    await expect(p.getByRole('textbox', { name: /^Title/ })).toBeEnabled();
  }
  // B starts typing; then A saves. B's text must survive A's update, and B's save must be refused.
  await b.getByRole('textbox', { name: /^Description/ }).fill('Edited by session B');
  await a.getByRole('textbox', { name: /^Title/ }).fill('Edited by session A');
  await a.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(a.getByText(/saved/)).toBeVisible();
  await expect(b.getByRole('textbox', { name: /^Description/ })).toHaveValue('Edited by session B');

  await b.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(b.getByText('Edited elsewhere')).toBeVisible();
});
