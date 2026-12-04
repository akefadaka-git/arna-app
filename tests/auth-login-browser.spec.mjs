import { expect, test } from '@playwright/test';

const appUrl = process.env.AUTH_LOGIN_APP_URL ?? 'http://localhost:4178/tests/fixtures/auth-login.html';

const authenticatedUser = {
  id: 41,
  name: 'Browser OTP Test',
  email: 'browser-otp@example.test',
  locale: 'en',
  default_tenant_id: 7,
  roles: [],
  permissions: [],
  tenants: [],
};

const envelope = (data) => ({ success: true, data });

test.describe('ARNA returning-user OTP login', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.clear();
      sessionStorage.clear();
    });

    await page.route('**/api/login/tenant', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(envelope({
        id: 7,
        slug: 'main',
        name_am: 'ማሌ ዓርና ዋና',
        name_en: 'Maale Arna Main',
      })),
    }));

    await page.route('**/sanctum/csrf-cookie', (route) => route.fulfill({
      status: 204,
      headers: {
        'set-cookie': 'XSRF-TOKEN=browser-csrf-token; Path=/; SameSite=Lax',
      },
    }));

    await page.route('**/api/user', async (route) => {
      const cookie = route.request().headers().cookie ?? '';
      if (cookie.includes('arna_sso_token=browser-otp-session')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(envelope(authenticatedUser)),
        });
        return;
      }

      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          error: { code: 'AUTH_UNAUTHENTICATED', message: 'Unauthenticated.' },
        }),
      });
    });

    await page.goto(appUrl);
    await expect(page.getByTestId('login-form-root')).toBeVisible();
  });

  test('resolves the canonical tenant before password login with a shareholder identifier', async ({ page }) => {
    let loginRequest;
    const testPassword = 'x'.repeat(24);
    await page.route('**/api/login', async (route) => {
      loginRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: {
          'set-cookie': 'arna_sso_token=browser-otp-session; Path=/; HttpOnly; Secure; SameSite=Lax',
        },
        body: JSON.stringify(envelope({
          user: {
            id: authenticatedUser.id,
            name: authenticatedUser.name,
            email: authenticatedUser.email,
            locale: authenticatedUser.locale,
            default_tenant_id: 7,
          },
          token: 'browser-test-bearer-token',
          token_type: 'Bearer',
        })),
      });
    });

    await page.locator('#login-identifier').fill('SH-000041');
    await page.locator('#login-password').fill(testPassword);
    const loginResponsePromise = page.waitForResponse((response) =>
      response.url().endsWith('/api/login'),
    );
    await page.getByTestId('login-form-submit').click();
    await loginResponsePromise;

    expect(loginRequest).toMatchObject({
      email: 'SH-000041',
      password: testPassword,
      tenant_id: 7,
    });
    await expect(page.getByTestId('auth-test-launcher')).toBeVisible();
  });

  test('requests OTP, verifies it, receives the HttpOnly SSO cookie, and avoids persistent token storage', async ({ page }) => {
    let challengeRequest;
    let authenticatorRequest;
    let authenticatedUserCookie = '';

    await page.route('**/api/login/otp/challenge', async (route) => {
      challengeRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(envelope({
          challenge_required: true,
          challenge_token: 'a'.repeat(64),
          methods: ['otp'],
        })),
      });
    });

    await page.route('**/api/login/authenticator', async (route) => {
      authenticatorRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: {
          'set-cookie': 'arna_sso_token=browser-otp-session; Path=/; HttpOnly; Secure; SameSite=Lax',
        },
        body: JSON.stringify(envelope({
          user: {
            id: authenticatedUser.id,
            name: authenticatedUser.name,
            email: authenticatedUser.email,
            locale: authenticatedUser.locale,
            default_tenant_id: authenticatedUser.default_tenant_id,
          },
          token: 'browser-test-bearer-token',
          token_type: 'Bearer',
        })),
      });
    });

    await page.route('**/api/user', async (route) => {
      const cookie = route.request().headers().cookie ?? '';
      if (cookie.includes('arna_sso_token=browser-otp-session')) {
        authenticatedUserCookie = cookie;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(envelope(authenticatedUser)),
        });
        return;
      }
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          error: { code: 'AUTH_UNAUTHENTICATED', message: 'Unauthenticated.' },
        }),
      });
    });

    await page.locator('#login-identifier').fill('EMP-000041');
    await page.locator('#login-otp-channel').selectOption('sms');
    await page.getByTestId('login-form-request-otp').click();
    await expect(page.getByTestId('login-form-otp')).toBeVisible();

    expect(challengeRequest).toMatchObject({
      identifier: 'EMP-000041',
      channel: 'sms',
      tenant_id: 7,
    });

    await page.locator('#login-otp-code').fill('482913');
    const loginResponsePromise = page.waitForResponse((response) =>
      response.url().endsWith('/api/login/authenticator'),
    );
    await page.getByTestId('login-form-submit').click();
    const loginResponse = await loginResponsePromise;

    expect(authenticatorRequest).toMatchObject({
      identifier: 'EMP-000041',
      authenticator: 'otp',
      code: '482913',
      challenge_token: 'a'.repeat(64),
      tenant_id: 7,
    });

    await expect.poll(() => authenticatedUserCookie).toContain('arna_sso_token=browser-otp-session');
    const ssoCookie = (await page.context().cookies()).find((cookie) => cookie.name === 'arna_sso_token');
    expect(ssoCookie).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: 'Lax',
    });
    await expect(page.getByTestId('auth-test-launcher')).toBeVisible();
    const storedValues = await page.evaluate(() => Object.values(localStorage));
    const sessionValues = await page.evaluate(() => Object.values(sessionStorage));
    expect(storedValues).not.toContain('482913');
    expect(storedValues).not.toContain('a'.repeat(64));
    expect(sessionValues).not.toContain('browser-test-bearer-token');
    expect(sessionValues).not.toContain('482913');
    expect(sessionValues).not.toContain('a'.repeat(64));

  });

  test('keeps the user unauthenticated and shows a generic error when OTP verification fails', async ({ page }) => {
    await page.route('**/api/login/otp/challenge', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(envelope({
        challenge_required: true,
        challenge_token: 'b'.repeat(64),
        methods: ['otp'],
      })),
    }));

    await page.route('**/api/login/authenticator', (route) => route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({
        success: false,
        error: { code: 'AUTH_INVALID_CREDENTIALS', message: 'Invalid authenticator.' },
      }),
    }));

    await page.locator('#login-identifier').fill('wallet-000041');
    await page.getByTestId('login-form-request-otp').click();
    await expect(page.getByTestId('login-form-otp')).toBeVisible();
    await page.locator('#login-otp-code').fill('000000');
    const failureResponsePromise = page.waitForResponse((response) =>
      response.url().endsWith('/api/login/authenticator'),
    );
    await page.getByTestId('login-form-submit').click();
    const failureResponse = await failureResponsePromise;

    await expect(page.getByTestId('login-form-banner')).toBeVisible();
    await expect(page.getByTestId('login-form-banner')).toContainText('Invalid sign-in details');
    await expect(page.getByTestId('auth-test-launcher')).toHaveCount(0);
    expect(await failureResponse.headerValue('set-cookie')).toBeNull();
    await expect(page.getByTestId('login-form-otp')).toBeVisible();
  });
  const browserIdentifiers = [
    { kind: 'email', value: 'browser-parity@example.test' },
    { kind: 'username', value: 'browser-parity-user' },
    { kind: 'mobile number', value: '+251911000041' },
    { kind: 'employee ID', value: 'EMP-WEB-000041' },
    { kind: 'shareholder number', value: 'SH-WEB-000041' },
    { kind: 'wallet number', value: 'ACC-WEB-000041' },
  ];

  for (const { kind, value } of browserIdentifiers) {
    test(`forwards the ${kind} unchanged through the website login API`, async ({ page }) => {
      let loginPayload;
      await page.route('**/api/user', (route) => route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(envelope(authenticatedUser)),
      }));
      await page.route('**/api/login', async (route) => {
        loginPayload = route.request().postDataJSON();
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(envelope({
            user: {
              id: authenticatedUser.id,
              name: authenticatedUser.name,
              email: authenticatedUser.email,
              locale: authenticatedUser.locale,
              default_tenant_id: authenticatedUser.default_tenant_id,
            },
            token: 'browser-test-token',
            token_type: 'Bearer',
          })),
        });
      });

      await page.locator('#login-identifier').fill(value);
      await page.locator('#login-password').fill('Password123!');
      const loginResponsePromise = page.waitForResponse((response) =>
        response.url().endsWith('/api/login'),
      );
      await page.getByTestId('login-form-submit').click();
      const loginResponse = await loginResponsePromise;

      expect(loginResponse.status()).toBe(200);
      await expect(page.getByTestId('auth-test-launcher')).toBeVisible();
      expect(loginPayload).toMatchObject({
        email: value,
        password: 'Password123!',
      });
    });
  }

  const mfaProofs = [
    { kind: 'Google Authenticator TOTP', code: '482913' },
    { kind: 'one-time recovery code', code: 'ABCDEF123456' },
  ];

  for (const { kind, code } of mfaProofs) {
    test(`completes the existing password MFA form with a ${kind}`, async ({ page }) => {
      let attempt = 0;
      let firstLoginPayload;
      let secondLoginPayload;

      await page.route('**/api/user', (route) => route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(envelope(authenticatedUser)),
      }));
      await page.route('**/api/login', async (route) => {
        const payload = route.request().postDataJSON();
        attempt += 1;
        if (attempt === 1) {
          firstLoginPayload = payload;
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(envelope({
              mfa_required: true,
              challenge_token: 'c'.repeat(64),
              methods: ['totp', 'recovery_code'],
            })),
          });
          return;
        }

        secondLoginPayload = payload;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(envelope({
            user: {
              id: authenticatedUser.id,
              name: authenticatedUser.name,
              email: authenticatedUser.email,
              locale: authenticatedUser.locale,
              default_tenant_id: authenticatedUser.default_tenant_id,
            },
            token: 'browser-test-token',
            token_type: 'Bearer',
          })),
        });
      });

      await page.locator('#login-identifier').fill('mfa-user@example.test');
      await page.locator('#login-password').fill('Password123!');
      const firstResponsePromise = page.waitForResponse((response) =>
        response.url().endsWith('/api/login'),
      );
      await page.getByTestId('login-form-submit').click();
      await firstResponsePromise;
      await expect(page.getByTestId('login-form-mfa')).toBeVisible();

      await page.locator('#login-mfa-code').fill(code);
      const secondResponsePromise = page.waitForResponse((response) =>
        response.url().endsWith('/api/login'),
      );
      await page.getByTestId('login-form-submit').click();
      await secondResponsePromise;

      await expect(page.getByTestId('auth-test-launcher')).toBeVisible();
      expect(firstLoginPayload).toMatchObject({
        email: 'mfa-user@example.test',
        password: 'Password123!',
      });
      expect(secondLoginPayload).toMatchObject({
        email: 'mfa-user@example.test',
        password: 'Password123!',
        mfa_challenge_token: 'c'.repeat(64),
        mfa_code: code,
      });
      const storedValues = await page.evaluate(() => Object.values(localStorage));
      expect(storedValues).not.toContain(code);
      expect(storedValues).not.toContain('c'.repeat(64));
    });
  }

});
