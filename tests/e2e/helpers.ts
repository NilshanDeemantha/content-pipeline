import { expect, type Browser, type Locator, type Page } from '@playwright/test';
import { E2E_PASSWORD } from './global-setup';

export type Who = 'marcus' | 'samira' | 'alex' | 'priya';

/** A fresh browser context signed in as one of the demo users. */
export async function signedIn(browser: Browser, who: Who): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto('/login');
  await page.waitForLoadState('networkidle'); // the form must be hydrated before it is submitted
  await page.getByLabel('Email').fill(`${who}@upview.local`);
  await page.getByLabel('Password', { exact: true }).fill(E2E_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/board/);
  return page;
}

export const card = (page: Page | Locator, title: string) =>
  page.getByRole('button', { name: title, exact: true });
