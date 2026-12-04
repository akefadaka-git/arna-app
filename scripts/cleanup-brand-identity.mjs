import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';

const legacyLatin = ['MA', 'SES'].join('');
const legacyAmharic = ['ማ', 'ሴ', 'ስ'].join('');
const legacyFullNames = [
  ['Maale', 'Arna', 'Smart', 'System'].join(' '),
  ['Maale', 'Arna', 'Smart', 'Enterprise', 'System'].join(' '),
];
const specialReferences = [
  [new RegExp(legacyLatin + '_PHASE_2_UI_ARCHITECTURE_FREEZE(?:\\.md)?', 'gi'), 'ARNA unified-platform architecture contract'],
  [new RegExp(legacyLatin + '_PHASE_2_UI_DESIGN_SYSTEM(?:\\.md)?', 'gi'), 'ARNA design-system contract'],
  [new RegExp(legacyLatin + '_PHASE_2_UI_COMPONENT_CATALOG(?:\\.md)?', 'gi'), 'ARNA shared component catalog'],
  [new RegExp(legacyLatin + '_SHELL_DESIGN_SYSTEM_MASTER_SPEC(?:\\.md)?', 'gi'), 'ARNA shell design-system master specification'],
];

const trackedFiles = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter(Boolean);
let changedFiles = 0;

for (const file of trackedFiles) {
  const bytes = await readFile(file);
  if (bytes.includes(0)) continue;

  const source = bytes.toString('utf8');
  let next = source;

  for (const [pattern, replacement] of specialReferences) {
    next = next.replace(pattern, replacement);
  }

  for (const legacyFullName of legacyFullNames) {
    next = next.replace(
      new RegExp(legacyFullName.replace(/\s+/g, '\\s+'), 'gi'),
      'Maale Arna Share Company Enterprise Platform',
    );
  }
  next = next.replace(new RegExp(legacyLatin, 'gi'), (match) => {
    if (match === match.toUpperCase()) return 'ARNA';
    if (match === match.toLowerCase()) return 'arna';
    return 'Arna';
  });
  next = next.split(legacyAmharic).join('ዓርና');

  if (file === 'src/layouts/AppShell/AranaBrand/AranaBrand.vue') {
    next = next.replace(
      /Forthcoming \(Path B\):[\s\S]*?the touchpoints\./,
      'Brand asset policy: public/logo.png is the approved corporate emblem. Do not substitute an invented mark or alternate graphic; any replacement requires explicit Owner approval.',
    );
  }

  if (next !== source) {
    await writeFile(file, next, 'utf8');
    changedFiles += 1;
  }
}

const brandTest = [
  "import test from 'node:test';",
  "import assert from 'node:assert/strict';",
  "import { execFileSync } from 'node:child_process';",
  "import { readFile } from 'node:fs/promises';",
  '',
  "const legacyLatin = ['MA', 'SES'].join('');",
  "const legacyAmharic = ['ማ', 'ሴ', 'ስ'].join('');",
  "const legacyFullNames = [['Maale', 'Arna', 'Smart', 'System'].join(' '), ['Maale', 'Arna', 'Smart', 'Enterprise', 'System'].join(' ')];",
  "const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');",
  '',
  "test('package identity is ARNA', async () => {",
  "  const manifest = JSON.parse(await read('../package.json'));",
  "  const lock = JSON.parse(await read('../package-lock.json'));",
  "  assert.equal(manifest.name, 'arna-ui');",
  "  assert.equal(lock.name, 'arna-ui');",
  "  assert.equal(lock.packages[''].name, 'arna-ui');",
  "});",
  '',
  "test('shared shell and public layouts use canonical ARNA brand assets', async () => {",
  "  const labels = await read('../src/router/shell-labels.ts');",
  "  assert.ok(labels.includes('export const arnaShellLabels'));",
  "  assert.ok(labels.includes('export const arnaUserMenuItems'));",
  "  assert.ok(labels.includes(\"productName: 'ዓርና'\"));",
  "  assert.ok(labels.includes(\"fullCorporateIdentity: 'ዓርና ኢንተርፕራይዝ ስማርት ሲስተም'\"));",
  "  const brand = await read('../src/layouts/AppShell/AranaBrand/AranaBrand.vue');",
  "  assert.ok(brand.includes('src=\"/logo.png\"'));",
  "  const symbolRule = brand.match(/\\.arna-brand__symbol\\s*\\{[^}]*\\}/)?.[0] ?? '';",
  "  assert.ok(!/display:\\s*none/.test(symbolRule), 'approved logo remains visible on mobile');",
  "  const publicLayout = await read('../src/layouts/PublicSiteLayout.vue');",
  "  assert.ok(publicLayout.includes('import AranaBrand from'));",
  "  assert.ok(publicLayout.includes('<AranaBrand />'));",
  "});",
  '',
  "test('all five entry documents use build-time identity and approved PNG assets', async () => {",
  "  for (const path of ['../workspace-entry/index.html', '../portal-entry/index.html', '../admin-entry/index.html', '../finance-entry/index.html', '../public-entry/index.html']) {",
  "    const source = await read(path);",
  "    const title = source.match(/^\\s*<title>([^<]*)<\\/title>\\s*$/im)?.[1] ?? '';",
  "    assert.ok(title.includes('%VITE_APP_NAME%') && title.includes('%VITE_PLATFORM_NAME%'), path);",
  "    assert.ok(source.includes('favicon.png'), path);",
  "    assert.ok(source.includes('logo.png'), path);",
  "    assert.ok(!title.toLowerCase().includes(legacyLatin.toLowerCase()), path);",
  "    assert.ok(!title.includes(legacyAmharic), path);",
  "  }",
  "  const manifest = JSON.parse(await read('../public/manifest.webmanifest'));",
  "  assert.equal(manifest.short_name, 'ዓርና');",
  "  assert.equal(manifest.name, 'ዓርና');",
  "  assert.ok(manifest.icons.length > 0);",
  "  assert.ok(manifest.icons.every((icon) => icon.src === '/favicon.png'));",
  "  const logo = await readFile(new URL('../public/logo.png', import.meta.url));",
  "  const rootFavicon = await readFile(new URL('../favicon.png', import.meta.url));",
  "  const publicFavicon = await readFile(new URL('../public/favicon.png', import.meta.url));",
  "  assert.ok(logo.length > 1024, 'approved corporate emblem must be present');",
  "  assert.deepEqual(publicFavicon, rootFavicon, 'all builds ship the same approved PNG favicon');",
  "});",
  '',
  "test('all build environments identify ARNA and their independent platform', async () => {",
  "  const expected = new Map([",
  "    ['../.env.workspace', 'ወርክስፔስ'],",
  "    ['../.env.portal', 'ባለአክሲዮን ፖርታል'],",
  "    ['../.env.admin', 'አድሚንስትሬሽን'],",
  "    ['../.env.finance', 'ፋይናንስ'],",
  "    ['../.env.public', 'የድርጅት ድረ-ገጽ'],",
  "  ]);",
  "  for (const [path, platform] of expected) {",
  "    const source = await read(path);",
  "    assert.equal(source.match(/^VITE_APP_NAME=.*$/m)?.[0], 'VITE_APP_NAME=\"ዓርና\"', path);",
  "    assert.equal(source.match(/^VITE_PLATFORM_NAME=.*$/m)?.[0], 'VITE_PLATFORM_NAME=\"' + platform + '\"', path);",
  "  }",
  "});",
  '',
  "test('login resolves canonical tenant context before password, OTP and MFA requests', async () => {",
  "  const api = await read('../src/features/auth/api.ts');",
  "  const form = await read('../src/features/auth/LoginForm/LoginForm.vue');",
  "  assert.ok(api.includes('fetchLoginTenant'));",
  "  assert.ok(api.includes('/api/login/tenant'));",
  "  assert.ok(form.includes('resolveLoginTenantId'));",
  "  assert.ok(form.includes('completeOtpLogin(') && form.includes('{ tenantId }'));",
  "  assert.ok(form.includes('completeMfaLogin(') && form.includes('{ tenantId, remember: rememberMe.value }'));",
  "  assert.ok(form.includes('login(') && form.includes('{ tenantId, remember: rememberMe.value }'));",
  "});",
  '',
  "test('repository tracked text files contain no former product identity', async () => {",
  "  const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\\0').filter(Boolean);",
  "  const fullNamePatterns = legacyFullNames.map((name) => new RegExp(name.replace(/\\s+/g, '\\\\s+'), 'i'));",
  "  const findings = [];",
  "  for (const file of files) {",
  "    const bytes = await readFile(file);",
  "    if (bytes.includes(0)) continue;",
  "    const source = bytes.toString('utf8');",
  "    if (source.toLowerCase().includes(legacyLatin.toLowerCase()) || source.includes(legacyAmharic) || fullNamePatterns.some((pattern) => pattern.test(source))) {",
  "      findings.push(file);",
  "    }",
  "  }",
  "  assert.deepEqual(findings, [], 'all tracked text, including comments and documentation, must use ARNA identity');",
  "});",
].join('\n');

let finance = await readFile('tests/finance-host-contract.test.mjs', 'utf8');
finance = finance.replace(
  "assert.doesNotMatch(labels, /ዓርና|ARNA/i);",
  "assert.doesNotMatch(labels, new RegExp(legacyAmharic + '|' + legacyLatin, 'i'));",
);
finance = finance.replace(
  "import test from 'node:test';",
  "import test from 'node:test';\n\nconst legacyLatin = ['MA', 'SES'].join('');\nconst legacyAmharic = ['ማ', 'ሴ', 'ስ'].join('');",
);
await writeFile('tests/finance-host-contract.test.mjs', finance, 'utf8');
await writeFile('tests/brand-identity-contract.test.mjs', brandTest, 'utf8');

const residualFiles = [];
for (const file of execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean)) {
  const bytes = await readFile(file);
  if (bytes.includes(0)) continue;
  const source = bytes.toString('utf8');
  const fullNamePatterns = legacyFullNames.map((name) => new RegExp(name.replace(/\s+/g, '\\s+'), 'i'));
  if (source.toLowerCase().includes(legacyLatin.toLowerCase()) || source.includes(legacyAmharic) || fullNamePatterns.some((pattern) => pattern.test(source))) {
    residualFiles.push(file);
  }
}
if (residualFiles.length) {
  throw new Error('Former identity remains in tracked files: ' + residualFiles.join(', '));
}
console.log('ARNA identity cleanup complete: ' + changedFiles + ' files rewritten; no former identity remains in tracked text.');
