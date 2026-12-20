import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { expect, test } from '@playwright/test';
// Load the Communications Hub browser acceptance in this same isolated MySQL run.
import './communications-hub-browser.spec.mjs';

test.use({ ignoreHTTPSErrors: true });

const apiBaseUrl = 'https://api.maalearna.com.et:8443';
const hosts = [
  'app.maalearna.com.et',
  'admin.maalearna.com.et',
  'finance.maalearna.com.et',
  'portal.maalearna.com.et',
];

function loadFixture() {
  const fixturePath = process.env.ARNA_AUTH_FIXTURE_FILE;
  if (!fixturePath || !fs.existsSync(fixturePath)) {
    throw new Error('ARNA_AUTH_FIXTURE_FILE must point to the isolated MySQL identity fixture.');
  }

  const values = Object.fromEntries(fs.readFileSync(fixturePath, 'utf8')
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      const separator = line.indexOf('=');
      if (separator < 1) throw new Error('Malformed isolated browser identity fixture.');
      return [
        line.slice(0, separator),
        Buffer.from(line.slice(separator + 1), 'base64').toString('utf8'),
      ];
    }));

  for (const key of ['email', 'password', 'first_login_email', 'first_login_password', 'authorized_email', 'authorized_password', 'tenant_id']) {
    if (!values[key]) throw new Error('Missing '+key+' in isolated browser identity fixture.');
  }
  return values;
}

async function apiRequest(page, path, method = 'GET', headers = {}) {
  // Preserve the browser's shared SSO cookies and the originating application
  // context required by Sanctum's stateful API middleware.
  const referer = page.url();
  const origin = new URL(referer).origin;
  const response = await page.context().request.fetch(new URL(path, apiBaseUrl).toString(), {
    method,
    headers: {
      Accept: 'application/json',
      Origin: origin,
      Referer: referer,
      ...headers,
    },
    ...(method === 'POST' ? { data: {} } : {}),
  });
  let body = null;
  try { body = await response.json(); } catch { /* Preserve status if the body is not JSON. */ }
  return { status: response.status(), body };
}

test('real browser authenticates one isolated MySQL identity across all four ARNA hosts', async ({ page, context }) => {
  const fixture = loadFixture();
  await page.goto('https://app.maalearna.com.et:8443/tests/fixtures/auth-login.html');

  await page.locator('#login-identifier').fill(fixture.authorized_email);
  await page.locator('#login-password').fill(fixture.authorized_password);

  const loginResponsePromise = page.waitForResponse((response) =>
    response.url().endsWith('/api/login') && response.request().method() === 'POST',
  );
  await page.getByTestId('login-form-submit').click();
  const loginResponse = await loginResponsePromise;
  expect(loginResponse.status()).toBe(200);
  await expect(page.getByTestId('auth-test-launcher')).toBeVisible();

  const loginBody = await loginResponse.json();
  expect(loginBody.success).toBe(true);
  expect(loginBody.data.user.email).toBe(fixture.authorized_email);

  const ssoCookie = (await context.cookies(apiBaseUrl))
    .find((cookie) => cookie.name === 'arna_sso_token');
  expect(ssoCookie).toBeDefined();
  expect(ssoCookie.domain.replace(/^\./, '')).toBe('maalearna.com.et');
  expect(ssoCookie.path).toBe('/');
  expect(ssoCookie.httpOnly).toBe(true);
  expect(ssoCookie.secure).toBe(true);
  expect(ssoCookie.sameSite).toBe('Lax');

  // Exercise the real production build for every authenticated platform.
  // Opening /login with a valid parent-domain cookie must restore the user
  // before the router guard runs and redirect away from the login form.
  const protectedPages = [
    { host: hosts[0], path: '/launcher' },
    { host: hosts[1], path: '/admin' },
    { host: hosts[2], path: '/' },
    { host: hosts[3], path: '/' },
  ];
  for (const { host, path } of protectedPages) {
    await page.goto('https://'+host+':8443'+path);
    await expect.poll(() => page.evaluate(() => window.location.hostname)).toBe(host);
    await expect(page).not.toHaveURL(/\/(?:login|access-denied)(?:[?#]|$)/);
    await expect(page.getByTestId('login-form-submit')).toHaveCount(0);
    await expect(page.locator('main').first()).toBeVisible();

    const identity = await apiRequest(page, '/api/user');
    expect(identity.status, host+' must restore the authenticated identity').toBe(200);
    expect(identity.body?.data?.email).toBe(fixture.authorized_email);

    // Application entry does not imply access to separately permissioned
    // CMS operations; those remain denied for this limited test role.
    const pageDenial = await apiRequest(page, '/api/admin/corporate-site/pages');
    expect(pageDenial.status, host+' must enforce the CMS review permission').toBe(403);
    const layoutDenial = await apiRequest(page, '/api/admin/corporate-site/layout');
    expect(layoutDenial.status, host+' must enforce the CMS layout permission').toBe(403);
  }

  // The public website is a fifth independently built application.
  // It remains public and must not expose authenticated platform links.
  // SSO is tested by navigating directly to each authenticated host above,
  // not by placing Workspace/Admin/Finance/Portal links in public navigation.
  await page.goto('https://www.maalearna.com.et:8443/');
  const publicHomeResponse = await apiRequest(page, '/api/public/site/home');
  expect(publicHomeResponse.status).toBe(200);
  await expect(page.locator('.public-site-layout')).toBeVisible();
  await expect(page.locator('.corporate-application-links a')).toHaveCount(0);

  // Confirm the parent-domain SSO cookie still restores Workspace when
  // an authenticated user navigates directly to its own application host.
  await page.goto('https://app.maalearna.com.et:8443/launcher');
  await expect(page).not.toHaveURL(/\/(?:login|access-denied)(?:[?#]|$)/);
  await expect(page.getByTestId('login-form-submit')).toHaveCount(0);

  // Logout only the disposable identity in the isolated MySQL database.
  const logout = await page.evaluate(async (apiBaseUrl) => {
    const csrfResponse = await fetch(new URL('/sanctum/csrf-cookie', apiBaseUrl), {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
    const xsrfPair = document.cookie.split('; ')
      .find((item) => item.startsWith('XSRF-TOKEN='));
    if (!xsrfPair) {
      return { csrfStatus: csrfResponse.status, status: 0, error: 'XSRF-TOKEN cookie unavailable to the sibling host.' };
    }

    const xsrfToken = decodeURIComponent(xsrfPair.slice('XSRF-TOKEN='.length));
    const response = await fetch(new URL('/api/logout', apiBaseUrl), {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-XSRF-TOKEN': xsrfToken,
      },
      body: '{}',
    });
    let body = null;
    try { body = await response.json(); } catch { /* Status remains authoritative. */ }
    return { csrfStatus: csrfResponse.status, status: response.status, body };
  }, apiBaseUrl);

  expect(logout.csrfStatus).toBe(204);
  expect(logout.status).toBe(200);
  expect(logout.body?.success).toBe(true);

  const cookieAfterLogout = (await context.cookies(apiBaseUrl))
    .find((cookie) => cookie.name === 'arna_sso_token');
  expect(cookieAfterLogout).toBeUndefined();

  for (const host of hosts) {
    await page.goto('https://'+host+':8443/login');
    await expect(page).toHaveURL(/\/login(?:[?#]|$)/);
    await expect(page.getByTestId('login-form-submit')).toBeVisible();
    const identity = await apiRequest(page, '/api/user');
    expect(identity.status, host+' must reject the revoked SSO session').toBe(401);
  }
});


test('forced first-login replacement is enforced in the real Workspace browser flow', async ({ page }) => {
  const fixture = loadFixture();

  // The isolated API uses Laravel's real cache-backed throttle:5,1 login
  // middleware. Clear only the disposable CI application's cache between
  // independent browser scenarios so each starts with a clean limiter state;
  // do not change or bypass the production five-attempt limit.
  const apiRoot = process.env.ARNA_API_ROOT;
  if (!apiRoot) throw new Error('ARNA_API_ROOT must point to the isolated API checkout.');
  execFileSync('php', ['artisan', 'cache:clear'], { cwd: apiRoot, stdio: 'pipe' });

  await page.goto('https://app.maalearna.com.et:8443/login');
  await page.locator('#login-identifier').fill(fixture.first_login_email);
  await page.locator('#login-password').fill(fixture.first_login_password);

  const loginResponsePromise = page.waitForResponse((response) =>
    response.url().endsWith('/api/login') && response.request().method() === 'POST',
  );
  await page.getByTestId('login-form-submit').click();
  const loginResponse = await loginResponsePromise;
  expect(loginResponse.status()).toBe(200);
  expect((await loginResponse.json()).data.user.must_change_password).toBe(true);
  await expect(page).toHaveURL(/\/change-password(?:[?#]|$)/);
  await expect(page.getByText('Change your temporary password')).toBeVisible();

  await page.locator('#first-login-current').fill(fixture.first_login_password);
  await page.locator('#first-login-new').fill('New@26');
  await page.locator('#first-login-confirm').fill('New@26');
  const changeResponsePromise = page.waitForResponse((response) =>
    response.url().endsWith('/api/auth/password/change') && response.request().method() === 'POST',
  );
  await page.getByRole('button', { name: /Save new password/ }).click();
  const changeResponse = await changeResponsePromise;
  expect(changeResponse.status()).toBe(200);
  expect((await changeResponse.json()).data).toMatchObject({ must_change_password: false, login_required: true });
  await expect(page).toHaveURL(/\/login\?password=changed(?:[&#]|$)/);

  const revokedIdentity = await apiRequest(page, '/api/user');
  expect(revokedIdentity.status).toBe(401);

  // The new password must authenticate normally and must not re-trigger the forced-change route.
  await page.locator('#login-identifier').fill(fixture.first_login_email);
  await page.locator('#login-password').fill('New@26');
  const replacementLoginPromise = page.waitForResponse((response) =>
    response.url().endsWith('/api/login') && response.request().method() === 'POST',
  );
  await page.getByTestId('login-form-submit').click();
  const replacementLogin = await replacementLoginPromise;
  expect(replacementLogin.status()).toBe(200);
  expect((await replacementLogin.json()).data.user.must_change_password).toBe(false);
  await expect(page).not.toHaveURL(/\/change-password(?:[?#]|$)/);
});
