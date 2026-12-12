import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('package identity is ARNA', async () => {
  const manifest = JSON.parse(await read('../package.json'));
  const lock = JSON.parse(await read('../package-lock.json'));
  assert.equal(manifest.name, 'arna-ui');
  assert.equal(lock.name, 'arna-ui');
  assert.equal(lock.packages[''].name, 'arna-ui');
});

test('shared shell exposes canonical ARNA exports and brand labels', async () => {
  const source = await read('../src/router/shell-labels.ts');
  assert.match(source, /export const arnaShellLabels/);
  assert.match(source, /export const arnaUserMenuItems/);
  assert.match(source, /applicationNameEn: 'Maale Arna Smart System'/);
  assert.match(source, /applicationShortNameEn: 'ARNA'/);
  assert.match(source, /companyNameEn: 'Maale Arna Share Company'/);
  assert.match(source, /companyNameAm: 'ማሌ ዓርና አክሲዮን ማኅበር'/);
  assert.match(source, /ወደ ዓርና ወርክስፔስ/);
  const publicLayout = await read('../src/layouts/PublicSiteHeader.vue');
  assert.match(publicLayout, /import AranaBrand from/);
  assert.match(publicLayout, /<AranaBrand\s+:locale="locale"\s*\/>/);
  assert.doesNotMatch(publicLayout, /public-site-layout__emblem/);
  const brand = await read('../src/layouts/AppShell/AranaBrand/AranaBrand.vue');
  assert.match(brand, /<img[^>]+src="\/logo\.png"/, 'shared brand lockup must render the authoritative PNG logo');
  assert.doesNotMatch(brand, /\.svg/, 'corporate logo must not be replaced by SVG');
  assert.match(brand, /aranaBrandLabels\.applicationNameEn/);
  assert.match(brand, /aranaBrandLabels\.applicationNameAm/);
  assert.match(brand, /aranaBrandLabels\.applicationShortNameEn/);
  assert.match(brand, /aranaBrandLabels\.applicationShortNameAm/);
  const shell = await read('../src/layouts/AppShell/AppShell.vue');
  assert.match(shell, /aranaBrandLabels\.companyNameEn/);
  assert.match(shell, /aranaBrandLabels\.companyNameAm/);
  assert.match(shell, /aranaBrandLabels\.tagline\[localeStore\.locale\]/);
  assert.doesNotMatch(brand, /VITE_PLATFORM_NAME|arna-brand__platform|arna-brand-platform/);
  const portalMenu = source.match(/export const portalUserMenuItems:[\\s\\S]*?\\];/)?.[0] ?? '';
  const financeMenu = source.match(/export const financeUserMenuItems:[\\s\\S]*?\\];/)?.[0] ?? '';
  assert.doesNotMatch(portalMenu, /go-to-workspace/);
  assert.doesNotMatch(financeMenu, /go-to-workspace/);
  assert.doesNotMatch(source, /export const mases(?:ShellLabels|UserMenuItems)/);
});

test('all authenticated surfaces import canonical shared exports', async () => {
  for (const path of [
    '../src/layouts/AuthenticatedLayout/AuthenticatedLayout.vue',
    '../src/features/portal/PortalLayout.vue',
    '../src/layouts/AdminLayout/AdminLayout.vue',
    '../src/layouts/FinanceLayout.vue',
    '../src/router/admin-labels.ts',
  ]) {
    const source = await read(path);
    assert.doesNotMatch(source, /import\s*\{\s*mases(?:ShellLabels|UserMenuItems)\b/, path);
    assert.doesNotMatch(source, /^\s*\.\.\.masesUserMenuItems/m, path);
  }
});

test('all five entry documents bind app and platform identity from Vite environment', async () => {
  for (const path of [
    '../workspace-entry/index.html',
    '../portal-entry/index.html',
    '../admin-entry/index.html',
    '../finance-entry/index.html',
    '../public-entry/index.html',
  ]) {
    const source = await read(path);
    const title = source.match(/^\s*<title>([^<]*)<\/title>\s*$/im)?.[1] ?? '';
    assert.ok(title.includes('%VITE_APP_NAME%') && title.includes('%VITE_PLATFORM_NAME%'), `${path} must use the build-time app and platform names`);
    assert.match(source, /<meta name="application-name" content="%VITE_APP_NAME% — %VITE_PLATFORM_NAME%"\s*\/>/i, path);
    assert.doesNotMatch(title, /MASES|ARNA Workspace|ARNA Shareholder Portal|ARNA Administration|ARNA Finance/i);
  }
});


test('all platform entry points use the canonical ARNA PNG favicon and manifest identity', async () => {
  for (const path of [
    '../workspace-entry/index.html',
    '../portal-entry/index.html',
    '../admin-entry/index.html',
    '../finance-entry/index.html',
    '../public-entry/index.html',
  ]) {
    const source = await read(path);
    assert.match(source, /rel="icon" type="image\/png" href="[^"]*favicon\.png"/, path);
    assert.doesNotMatch(source, /(?:rel="icon"[^>]*href="[^"]*\.svg"|href="[^"]*favicon\.svg")/i, path);
    assert.match(source, /logo\.png/, `${path} must identify the shared corporate PNG logo`);
    assert.doesNotMatch(source, /(?:rel="icon"[^>]*href="[^"]*logo\.png"|href="[^"]*logo\.svg")/i, path);
  }

  const manifest = JSON.parse(await read('../public/manifest.webmanifest'));
  assert.equal(manifest.short_name, 'ዓርና');
  assert.equal(manifest.name, 'ዓርና');
  assert.doesNotMatch(manifest.name, /MASES|ማሴስ/i);
  assert.ok(manifest.icons.some((icon) => icon.src === '/favicon.png'));
  assert.ok(manifest.icons.every((icon) => icon.src === '/favicon.png'));
  const rootFavicon = await readFile(new URL('../favicon.png', import.meta.url));
  const publicFavicon = await readFile(new URL('../public/favicon.png', import.meta.url));
  assert.deepEqual(publicFavicon, rootFavicon, 'all app builds must ship the same canonical favicon bytes');
});

test('all five build environments use the canonical app name and platform label', async () => {
  const expected = new Map([
    ['../.env.workspace', 'ወርክስፔስ'],
    ['../.env.portal', 'ባለአክሲዮን ፖርታል'],
    ['../.env.admin', 'አድሚንስትሬሽን'],
    ['../.env.finance', 'ፋይናንስ'],
    ['../.env.public', 'የድርጅት ድረ-ገጽ'],
  ]);
  for (const [path, platformName] of expected) {
    const source = await read(path);
    assert.equal(source.match(/^VITE_APP_NAME=.*$/m)?.[0], 'VITE_APP_NAME="ዓርና"', path);
    assert.equal(source.match(/^VITE_PLATFORM_NAME=.*$/m)?.[0], `VITE_PLATFORM_NAME="${platformName}"`, path);
  }

  const layout = await read('../src/layouts/PublicSiteHeader.vue');
  assert.match(layout, /import AranaBrand from/);
  assert.match(layout, /<AranaBrand\s+:locale="locale"\s*\/>/);
  assert.doesNotMatch(layout, /VITE_APP_NAME\s*\|\|\s*['"]ARNA['"]/);
  const brand = await read('../src/layouts/AppShell/AranaBrand/AranaBrand.vue');
  assert.match(brand, /aranaBrandLabels\.applicationNameEn/);
  const shell = await read('../src/layouts/AppShell/AppShell.vue');
  assert.match(shell, /aranaBrandLabels\.companyNameEn/);
  assert.doesNotMatch(brand, /VITE_PLATFORM_NAME|arna-brand__platform/);
  const title = await read('../src/core/document-title.ts');
  assert.match(title, /VITE_APP_NAME/);
  assert.match(title, /VITE_PLATFORM_NAME/);
  const envTypes = await read('../src/vite-env.d.ts');
  assert.match(envTypes, /readonly VITE_APP_NAME: string/);
  assert.match(envTypes, /readonly VITE_PLATFORM_NAME: string/);
  assert.match(title, /\[appName, platformName, page\]/);
});

test('locale storage uses only the canonical ARNA key', async () => {
  const source = await read('../src/stores/locale.ts');
  assert.match(source, /const STORAGE_KEY = 'arna\.locale'/);
  assert.match(source, /return localStorage\.getItem\(STORAGE_KEY\);/);
  assert.doesNotMatch(source, /mases\.locale|LEGACY_STORAGE_KEY/);
  assert.match(source, /setItem\(STORAGE_KEY, value\)/);
});


async function collectFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await collectFiles(path));
    else if (/\.(vue|ts|tsx|js|mjs|css|html)$/.test(entry.name)) files.push(path);
  }
  return files;
}

test('persisted browser state uses only canonical ARNA keys', async () => {
  const tenant = await read('../src/stores/tenant.ts');
  assert.ok(tenant.includes("const KEY = 'arna.tenant_id'"));
  assert.ok(tenant.includes('localStorage.getItem(KEY)'));
  assert.doesNotMatch(tenant, /mases\.tenant_id|LEGACY_KEY|localStorage\.getItem\(KEY\)\s*\?\?/);

  const bootstrap = await read('../src/core/bootstrap.ts');
  assert.ok(bootstrap.includes("const KEY = 'arna.auth_token'"));
  assert.ok(bootstrap.includes('sessionStorage.getItem(KEY)'));
  for (const path of ['../workspace-entry/main.ts', '../portal-entry/main.ts', '../admin-entry/main.ts', '../finance-entry/main.ts']) {
    const entry = await read(path);
    assert.ok(entry.includes("tokenStorage: 'memory'"), `${path} must keep browser bearer tokens in memory`);
    assert.ok(!entry.includes("tokenStorage: 'session'"), `${path} must not persist bearer tokens in sessionStorage`);
  }
  assert.doesNotMatch(bootstrap, /mases\.auth_token|LEGACY_KEY|sessionStorage\.getItem\(KEY\)\s*\?\?/);

  const login = await read('../src/features/auth/LoginForm/LoginForm.vue');
  assert.ok(login.includes("const REMEMBERED_IDENTIFIER_KEY = 'arna.auth.remembered_identifier'"));
  assert.doesNotMatch(login, /mases\.auth\.remembered_identifier|LEGACY_REMEMBERED_IDENTIFIER_KEY/);
});

test('application source has no active legacy MASES component or DOM namespaces', async () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const roots = ['src', 'workspace-entry', 'portal-entry', 'admin-entry', 'finance-entry', 'public-entry'];
  const files = (await Promise.all(roots.map((name) => collectFiles(join(root, name))))).flat();
  const findings = [];
  for (const path of files) {
    const source = await readFile(path, 'utf8');
    const executable = source
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/^\s*\/\/.*$/gm, '');
    if (/__mases[A-Za-z0-9_]*|(?<!-)mases-[a-z0-9_-]+/i.test(executable) || /\bMASES\b/.test(executable)) {
      findings.push(path.replace(root, '').replaceAll('\\\\', '/'));
    }
  }
  assert.deepEqual(findings, [], 'Legacy MASES identifiers must be removed or explicitly migrated');
});

test('ARNA semantic tokens are canonical and do not depend on legacy aliases', async () => {
  const source = await read('../src/styles/tokens.css');
  assert.match(source, /--arna-space-1:\s*[^;]+;/);
  assert.match(source, /--arna-color-text-primary:\s*[^;]+;/);
  assert.match(source, /--arna-focus-ring-width:\s*[^;]+;/);
  assert.doesNotMatch(source, /--mases-/);
});

test('active Combobox DOM identifiers use the ARNA namespace', async () => {
  const source = await read('../src/components/composites/Combobox/Combobox.vue');
  assert.match(source, /arna-combobox-/);
  assert.doesNotMatch(source, /mases-combobox-|__masesCombobox/);
});

test('active accessibility utility uses ARNA namespace', async () => {
  const source = await read('../src/styles/base.css');
  assert.match(source, /\.arna-visually-hidden/);
  assert.doesNotMatch(source, /\.mases-visually-hidden/);
});

test('repository product metadata consistently identifies ARNA', async () => {
  const readme = await read('../README.md');
  assert.match(readme, /ARNA is the canonical product(?:\/platform)? name/);
  assert.doesNotMatch(readme, /MASES is the established legacy\/product name used during the transition/i);

  for (const path of ['../.env.workspace', '../.env.portal', '../.env.admin']) {
    const source = await read(path);
    assert.doesNotMatch(source, /^\s*VITE_APP_NAME\s*=.*MASES/im, path);
  }

  const vite = await read('../vite.config.ts');
  assert.match(vite, /^\s*\* ARNA UI — Vite configuration/m);

  const publicHeader = await read('../src/layouts/PublicSiteHeader.vue');
  const publicLayout = await read('../src/layouts/PublicSiteLayout.vue');
  assert.match(publicHeader, /Main navigation/);
  assert.match(publicHeader, /Document verification/);
  assert.match(publicHeader, /Legal information/);
  assert.match(publicLayout, /Skip to main content/);
});
