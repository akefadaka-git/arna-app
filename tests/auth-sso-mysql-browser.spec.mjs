import fs from 'node:fs';
import { expect, test } from '@playwright/test';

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

  for (const key of ['email', 'password', 'authorized_email', 'authorized_password', 'tenant_id']) {
    if (!values[key]) throw new Error('Missing '+key+' in isolated browser identity fixture.');
  }
  return values;
}

async function apiRequest(page, path, method = 'GET', headers = {}) {
  return page.evaluate(async ({ apiBaseUrl, path, method, headers }) => {
    const response = await fetch(new URL(path, apiBaseUrl), {
      method,
      credentials: 'include',
      headers: { Accept: 'application/json', ...headers },
      ...(method === 'POST' ? { body: '{}' } : {}),
    });
    let body = null;
    try { body = await response.json(); } catch { /* Preserve status if the body is not JSON. */ }
    return { status: response.status, body };
  }, { apiBaseUrl, path, method, headers });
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

  // The public website is a fifth independently built application. It
  // remains public, but its first-party application links must preserve
  // the existing parent-domain SSO cookie when opening Workspace.
  // The test proxy uses :8443 while production cross-host links use the
  // canonical HTTPS origin on :443. Rewrite only the test navigation port.
  await context.route('https://app.maalearna.com.et/**', async (route) => {
    const target = new URL(route.request().url());
    if (!target.port) target.port = '8443';
    await route.continue({ url: target.toString() });
  });
  const publicHomeResponsePromise = page.waitForResponse((response) =>
    response.url().includes('/api/public/site/home'),
  );
  await page.goto('https://www.maalearna.com.et:8443/');
  const publicHomeResponse = await publicHomeResponsePromise;
  expect(publicHomeResponse.status()).toBe(200);
  await expect(page.locator('.public-site-layout')).toBeVisible();
  await page.locator('.corporate-application-links a').first().click();
  await expect(page).toHaveURL(/app\.maalearna\.com\.et:8443/);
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

test('a valid identity without application grants remains authenticated but cannot enter protected hosts', async ({ page }) => {
  const fixture = loadFixture();
  await page.goto('https://app.maalearna.com.et:8443/tests/fixtures/auth-login.html');
  await page.locator('#login-identifier').fill(fixture.email);
  await page.locator('#login-password').fill(fixture.password);

  const loginResponsePromise = page.waitForResponse((response) =>
    response.url().endsWith('/api/login') && response.request().method() === 'POST',
  );
  await page.getByTestId('login-form-submit').click();
  const loginResponse = await loginResponsePromise;
  expect(loginResponse.status()).toBe(200);

  const protectedPages = [
    { host: hosts[0], path: '/launcher' },
    { host: hosts[1], path: '/admin' },
    { host: hosts[2], path: '/' },
    { host: hosts[3], path: '/' },
  ];
  for (const { host, path } of protectedPages) {
    await page.goto('https://'+host+':8443'+path);
    await expect(page).toHaveURL(/\/access-denied(?:[?#]|$)/);
    const identity = await apiRequest(page, '/api/user');
    expect(identity.status, host+' must retain authentication while denying application entry').toBe(200);
  }
});
