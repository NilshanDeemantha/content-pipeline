import { expect, test } from '@playwright/test';
import { card, signedIn } from './helpers';

// A 1×1 PNG.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

test('create → submit → request changes → edit and resubmit → approve → Lead publishes', async ({
  browser,
}) => {
  const title = 'E2E launch banner';
  const samira = await signedIn(browser, 'samira');
  const alex = await signedIn(browser, 'alex');
  const marcus = await signedIn(browser, 'marcus');

  await samira.getByRole('button', { name: 'New campaign' }).click();
  await samira.getByRole('textbox', { name: /^Title/ }).fill(title);
  // A real upload: the file goes to the API and its preview appears before the draft is created.
  await samira.getByLabel('Add image or video').setInputFiles({
    name: 'e2e.png',
    mimeType: 'image/png',
    buffer: PNG,
  });
  await expect(samira.getByRole('link', { name: 'Open image full size' })).toBeVisible();
  await samira.getByRole('button', { name: 'Create draft' }).click();
  await expect(samira.getByText(/created as a draft/)).toBeVisible();

  await card(samira, title).click();
  await samira.getByRole('button', { name: 'Submit for review' }).click();
  await samira.getByRole('combobox', { name: 'Reviewer' }).click();
  await samira.getByRole('option', { name: 'Alex' }).click();
  await samira.getByRole('button', { name: 'Submit', exact: true }).click();
  await expect(samira.getByText(/submitted to Alex/)).toBeVisible();

  // Alex's board updates live; he asks for changes.
  await card(alex, title).click();
  await alex.getByRole('button', { name: 'Request changes' }).click();
  await alex.getByLabel('Comment (required)').fill('Swap the headline');
  await alex.getByRole('button', { name: 'Request changes' }).click();
  await expect(alex.getByText(/Changes requested on/)).toBeVisible();

  // Samira edits and resubmits.
  await expect(samira.getByRole('button', { name: 'Resubmit' })).toBeVisible();
  await samira.getByRole('textbox', { name: /^Title/ }).fill(`${title} v2`);
  await samira.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(samira.getByText(/saved/)).toBeVisible();
  await samira.getByRole('button', { name: 'Resubmit' }).click();
  await expect(samira.getByText(/resubmitted/)).toBeVisible();

  // Alex still has the drawer open; it refreshed live, so Approve is available there.
  await alex.getByRole('button', { name: 'Approve' }).click();
  await alex.getByRole('button', { name: 'Approve' }).click();
  await expect(alex.getByText(/CMP-\d+ approved/)).toBeVisible();

  await card(marcus, `${title} v2`).click();
  await marcus.getByRole('button', { name: 'Publish', exact: true }).click();
  await expect(marcus.getByText(/CMP-\d+ published/)).toBeVisible();
});
