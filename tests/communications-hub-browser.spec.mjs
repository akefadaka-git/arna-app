import fs from 'node:fs';
import { expect, test } from '@playwright/test';

test.use({ ignoreHTTPSErrors: true });
const workspace = 'https://app.maalearna.com.et:8443';

function fixture() {
  const file = process.env.ARNA_AUTH_FIXTURE_FILE;
  if (!file || !fs.existsSync(file)) throw new Error('Missing isolated browser fixture.');
  const values = Object.fromEntries(fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean).map((line) => {
    const i = line.indexOf('=');
    if (i < 1) throw new Error('Malformed browser fixture.');
    return [line.slice(0, i), Buffer.from(line.slice(i + 1), 'base64').toString('utf8')];
  }));
  for (const key of ['authorized_email', 'authorized_password']) {
    if (!values[key]) throw new Error('Missing '+key+' in browser fixture.');
  }
  return values;
}
async function signIn(page, email, password) {
  await page.goto(workspace+'/tests/fixtures/auth-login.html');
  await page.locator('#login-identifier').fill(email);
  await page.locator('#login-password').fill(password);
  const response = page.waitForResponse(r => r.url().endsWith('/api/login') && r.request().method() === 'POST');
  await page.getByTestId('login-form-submit').click();
  expect((await response).status()).toBe(200);
}

test('Communications inbox loads tenant-scoped notifications and updates unread state', async ({ page }) => {
  const ids = fixture();
  await signIn(page, ids.authorized_email, ids.authorized_password);
  const inboxResponse = page.waitForResponse(r => r.url().endsWith('/api/notifications') && r.request().method() === 'GET');
  await page.goto(workspace+'/communications');
  expect((await inboxResponse).status()).toBe(200);
  await expect(page.getByRole('heading', { name: /Communications/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Notification inbox/ })).toBeVisible();
  await expect(page.locator('.count strong')).toHaveText(/\d+/);
  const unread = Number(await page.locator('.count strong').textContent());
  if (unread > 0) {
    const readAll = page.waitForResponse(r => r.url().endsWith('/api/notifications/read-all') && r.request().method() === 'POST');
    await page.getByRole('button', { name: /Mark all read/ }).click();
    expect((await readAll).status()).toBe(200);
    await expect(page.locator('.count strong')).toHaveText('0');
  }
  await expect(page.getByText(/conversation|group message/i)).toHaveCount(0);
});
