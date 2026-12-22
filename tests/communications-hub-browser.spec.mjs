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
  for (const key of ['authorized_email', 'authorized_password', 'peer_email', 'peer_password', 'peer_id']) {
    if (!values[key]) throw new Error('Missing '+key+' in browser fixture.');
  }
  return values;
}

async function signIn(page, email, password) {
  await page.goto(workspace+'/tests/fixtures/auth-login.html');
  await page.locator('#login-identifier').fill(email);
  await page.locator('#login-password').fill(password);
  const response = page.waitForResponse((r) => r.url().endsWith('/api/login') && r.request().method() === 'POST');
  await page.getByTestId('login-form-submit').click();
  expect((await response).status()).toBe(200);
  await page.goto(workspace+'/communications');
  await expect(page.getByRole('heading', { name: /Communication Hub/ })).toBeVisible();
}

test('Communications Hub supports two-user group messaging, recipient inbox delivery and unread state', async ({ browser }) => {
  const ids = fixture();
  const senderContext = await browser.newContext({ ignoreHTTPSErrors: true });
  const recipientContext = await browser.newContext({ ignoreHTTPSErrors: true });
  const sender = await senderContext.newPage();
  const recipient = await recipientContext.newPage();

  try {
    await signIn(sender, ids.authorized_email, ids.authorized_password);
    await sender.getByRole('button', { name: /New/ }).click();
    await sender.getByLabel('Conversation type').selectOption('group');
    await sender.getByLabel('Group name').fill('Browser acceptance group');
    await sender.getByLabel('Participant user IDs').fill(ids.peer_id);
    await sender.getByRole('button', { name: 'Create conversation' }).click();

    await expect(sender.getByRole('heading', { name: 'Browser acceptance group' })).toBeVisible();
    const message = 'Exact-SHA Communications browser acceptance message';
    await sender.getByPlaceholder('Write a message…').fill(message);
    await sender.getByRole('button', { name: 'Send' }).click();
    await expect(sender.getByRole('region', { name: 'Conversation messages' }).getByText(message, { exact: true })).toBeVisible();

    await signIn(recipient, ids.peer_email, ids.peer_password);
    const thread = recipient.getByRole('button', { name: /Browser acceptance group/ });
    await expect(thread).toBeVisible();
    await thread.click();
    await expect(recipient.getByRole('region', { name: 'Conversation messages' }).getByText(message, { exact: true })).toBeVisible();
    const deliveredNotification = recipient.locator('article.notification.unread').filter({ hasText: message });
    await expect(deliveredNotification).toBeVisible();
    await expect(deliveredNotification.locator('.notification-copy strong')).toHaveText(/.+/);
    await expect(deliveredNotification.getByRole('button', { name: 'Mark read' })).toBeVisible();
    await expect(recipient.getByText(/Unread notifications/)).toBeVisible();

    // Recipient acknowledgement must clear its notification unread count.
    await recipient.getByRole('button', { name: 'Mark all read' }).click();
    await expect(recipient.getByText('0', { exact: true }).first()).toBeVisible();
  } finally {
    await senderContext.close();
    await recipientContext.close();
  }
});
