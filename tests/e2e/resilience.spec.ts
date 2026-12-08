import { expect, test, type Page } from '@playwright/test';
import { card, signedIn } from './helpers';

// Setup goes through the API (same session cookie as the page), so each test owns its items.
const ORIGIN = { origin: 'http://localhost:3200' };
const ASSET = 'https://cdn.example.com/e2e.png';

async function draft(page: Page, title: string): Promise<{ id: number; code: string }> {
  const res = await page.request.post('/api/v1/items', {
    headers: ORIGIN,
    data: { title, description: 'E2E', assetUrls: [ASSET] },
  });
  expect(res.status()).toBe(201);
  return res.json();
}

async function act(page: Page, id: number, body: object): Promise<{ version: number }> {
  const res = await page.request.post(`/api/v1/items/${id}/actions`, {
    headers: ORIGIN,
    data: body,
  });
  expect(res.status()).toBe(200);
  return res.json();
}

async function reviewerId(page: Page, name: string): Promise<number> {
  const list: { id: number; name: string }[] = await (
    await page.request.get('/api/v1/reviewers')
  ).json();
  return list.find((r) => r.name.startsWith(name))!.id;
}

test('a reviewer acting on a stale item gets a 409: told why, shown the latest, nothing applied', async ({
  browser,
}) => {
  const samira = await signedIn(browser, 'samira');
  const alex = await signedIn(browser, 'alex');
  const priya = await signedIn(browser, 'priya');
  const item = await draft(samira, 'E2E stale approve');
  await act(samira, item.id, {
    action: 'submit',
    expectedVersion: 1,
    reviewerId: await reviewerId(samira, 'Alex'),
  });

  // Alex's page gets no live updates, so it stays on version 2 while Priya approves (version 3).
  await alex.route('**/api/v1/events', (r) => r.abort());
  await alex.goto(`/board?item=${item.id}`);
  await expect(alex.getByRole('button', { name: 'Approve' })).toBeVisible();
  await act(priya, item.id, {
    action: 'request_changes',
    expectedVersion: 2,
    comment: 'Wrong logo',
  });

  await alex.getByRole('button', { name: 'Approve' }).click();
  await alex.getByRole('dialog').getByRole('button', { name: 'Approve' }).click();

  const dialog = alex.getByRole('dialog', { name: 'This campaign changed' });
  await expect(dialog).toContainText('Nothing was applied');
  await expect(dialog).toContainText('It is now changes requested');
  await dialog.getByRole('button', { name: 'Show latest' }).click();

  // The drawer now shows the server's state: Priya's change request, and no Approve for a closed review.
  await expect(alex.getByLabel('Audit history')).toContainText('Wrong logo');
  await alex.getByRole('button', { name: 'Close' }).click();
  const changes = alex.getByRole('region', { name: 'Changes Requested', exact: true });
  await expect(card(changes, 'E2E stale approve')).toBeVisible();
});

test('a network failure during a move rolls the card back and says nothing was saved', async ({
  browser,
}) => {
  const title = 'E2E offline submit';
  const samira = await signedIn(browser, 'samira');
  await draft(samira, title);
  await samira.reload();
  const column = (name: string) => samira.getByRole('region', { name, exact: true });
  await expect(card(column('Draft'), title)).toBeVisible();

  await samira.route('**/api/v1/items/*/actions', (r) => r.abort('internetdisconnected'));
  await card(samira, title).click();
  await samira.getByRole('button', { name: 'Submit for review' }).click();
  await samira.getByRole('combobox', { name: 'Reviewer' }).click();
  await samira.getByRole('option', { name: 'Alex' }).click();
  await samira.getByRole('button', { name: 'Submit', exact: true }).click();

  await expect(samira.getByText("Can't reach the server. Nothing was saved.")).toBeVisible();
  await samira.getByRole('button', { name: 'Close' }).click();
  await expect(card(column('Draft'), title)).toBeVisible();
  await expect(card(column('In Review'), title)).toHaveCount(0);
});

test('the audit timeline lists every move with actor, prior → new status and comment, and folds away', async ({
  browser,
}) => {
  const samira = await signedIn(browser, 'samira');
  const alex = await signedIn(browser, 'alex');
  const item = await draft(samira, 'E2E audit trail');
  const alexId = await reviewerId(samira, 'Alex');
  await act(samira, item.id, { action: 'submit', expectedVersion: 1, reviewerId: alexId });
  await act(alex, item.id, {
    action: 'request_changes',
    expectedVersion: 2,
    comment: 'Brighter hero',
  });

  await samira.goto(`/board?item=${item.id}`);
  const history = samira.getByLabel('Audit history');
  const toggle = history.getByRole('button', { name: /Audit history \(3 events\)/ });
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const events = history.getByRole('listitem');
  await expect(events).toHaveCount(3);
  // Newest first: Alex's change request with its comment.
  await expect(events.first()).toContainText('Alex');
  await expect(events.first()).toContainText('In Review');
  await expect(events.first()).toContainText('Changes Requested');
  await expect(events.first()).toContainText('Brighter hero');
  await expect(events.first().locator('time')).toHaveAttribute('datetime', /\d{4}-\d{2}-\d{2}T/);

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(events).toHaveCount(0);
  await toggle.click();
  await expect(events).toHaveCount(3);
});
