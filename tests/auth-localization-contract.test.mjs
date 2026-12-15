import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
const forms = {
  login: ['loginFormLabels', 'createLoginFormLabels', 'LoginRoute.vue', 'loginFormLabels', 'LoginForm', ['forgot-password', 'register'], ['/forgot-password', '/register']],
  register: ['registerFormLabels', 'createRegisterFormLabels', 'RegisterRoute.vue', 'registerFormLabels', 'RegisterForm', ['login'], ['/login']],
  forgotPassword: ['forgotPasswordFormLabels', 'createForgotPasswordFormLabels', 'ForgotPasswordRoute.vue', 'forgotPasswordFormLabels', 'ForgotPasswordForm', ['back-to-login'], ['/login']],
  resetPassword: ['resetPasswordFormLabels', 'createResetPasswordFormLabels', 'ResetPasswordRoute.vue', 'resetPasswordFormLabels', 'ResetPasswordForm', ['request-new-link', 'back-to-login'], ['/forgot-password', '/login']],
  verifyEmailPanel: ['verifyEmailPanelLabels', 'createVerifyEmailPanelLabels', 'VerifyEmailRoute.vue', 'verifyEmailPanelLabels', 'VerifyEmailPanel', ['continue', 'request-new-link', 'back-to-login'], ['/login', '/verify-email/resend']],
  verifyEmailResend: ['verifyEmailResendLabels', 'createVerifyEmailResendLabels', 'VerifyEmailResendRoute.vue', 'verifyEmailResendLabels', 'VerifyEmailResend', ['back-to-login'], ['/login']],
};

function parseLegacy(source) {
  const result = {};
  for (const [form, contract] of Object.entries(forms)) {
    const start = source.indexOf('export const ' + contract[0] + ' = {');
    const end = source.indexOf('} as const;', start);
    assert.ok(start >= 0 && end > start, form + ' legacy contract exists');
    const body = source.slice(start, end);
    result[form] = Object.fromEntries([...body.matchAll(/^\s{2}(\w+):\s*(?:'((?:\\.|[^'])*)'|"((?:\\.|[^"])*)")/gm)]
      .map((match) => [match[1], (match[2] ?? match[3]).replace(/\\'/g, "'")]));
  }
  return result;
}

function parseCatalogue(source, name) {
  const marker = 'const ' + name + ' = ';
  const start = source.indexOf(marker) + marker.length;
  const end = source.indexOf('\n} as const', start);
  assert.ok(start >= marker.length && end > start, name + ' catalogue exists');
  return JSON.parse(source.slice(start, end).trim() + '}');
}

test('authentication catalogue preserves every legacy Amharic value and has exact bilingual key parity', async () => {
  const [legacySource, catalogueSource] = await Promise.all([read('../src/router/auth-labels.ts'), read('../src/core/localization/authMessages.ts')]);
  const legacy = parseLegacy(legacySource);
  const am = parseCatalogue(catalogueSource, 'am');
  const en = parseCatalogue(catalogueSource, 'en');
  for (const form of Object.keys(forms)) {
    assert.deepEqual(Object.keys(am[form]).sort(), Object.keys(legacy[form]).sort(), form + ': Amharic keys match legacy');
    assert.deepEqual(Object.keys(en[form]).sort(), Object.keys(am[form]).sort(), form + ': English keys match Amharic');
    for (const [key, value] of Object.entries(legacy[form])) {
      assert.equal(am[form][key], value, form + '.' + key + ': Amharic value unchanged');
      assert.equal(typeof en[form][key], 'string', form + '.' + key + ': English translation exists');
      assert.ok(en[form][key].trim().length > 0, form + '.' + key + ': English translation is not empty');
      const tokens = (text) => [...text.matchAll(/\{[A-Za-z][A-Za-z0-9_]*\}/g)].map((match) => match[0]).sort();
      assert.deepEqual(tokens(en[form][key]), tokens(value), form + '.' + key + ': interpolation tokens preserved');
    }
  }
  assert.equal(Object.values(am).reduce((n, messages) => n + Object.keys(messages).length, 0), 142);
  assert.equal(Object.values(en).reduce((n, messages) => n + Object.keys(messages).length, 0), 142);
});

test('authentication translators and all six wrapper label sets react to locale changes', async () => {
  const catalogue = await read('../src/core/localization/authMessages.ts');
  assert.match(catalogue, /export function useAuthTranslations\(\)/);
  assert.match(catalogue, /computed\(\(\) => authMessages\[localeStore\.locale\]\)/);
  for (const contract of Object.values(forms)) {
    const wrapper = await read('../src/router/pages/' + contract[2]);
    assert.ok(wrapper.includes(contract[1] + ', useAuthTranslations'));
    assert.match(wrapper, /computed\(\(\) => create[A-Za-z]+Labels\(t\)\)/);
    assert.ok(wrapper.includes(contract[1] + '(t)'));
  }
});

test('authentication wrappers retain form components, labels props, emit handlers and navigation paths', async () => {
  for (const [form, contract] of Object.entries(forms)) {
    const wrapper = await read('../src/router/pages/' + contract[2]);
    assert.ok(wrapper.includes('import ' + contract[4] + ' from'), form + ': form component preserved');
    assert.ok(wrapper.includes(':labels="' + contract[3] + '"'), form + ': labels binding preserved');
    for (const event of contract[5]) assert.ok(wrapper.includes('@' + event + '='), form + ': ' + event + ' handler preserved');
    for (const path of contract[6]) assert.ok(wrapper.includes("router.push('" + path + "')"), form + ': navigation to ' + path + ' preserved');
  }
});
