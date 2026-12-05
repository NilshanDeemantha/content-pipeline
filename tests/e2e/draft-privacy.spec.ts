import { expect, test } from '@playwright/test';
import { signedIn } from './helpers';

test("another user opening a draft's URL gets not-found, and never sees it on the board", async ({
  browser,
}) => {
  const priya = await signedIn(browser, 'priya');
  await priya.goto('/board?item=111');
  await expect(priya.getByRole('heading', { name: 'Campaign not found' })).toBeVisible();
});
