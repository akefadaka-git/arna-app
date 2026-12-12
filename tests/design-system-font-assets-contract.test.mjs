import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const fonts = [
  {
    path: 'public/fonts/noto-sans-ethiopic-variable.ttf',
    output: 'fonts/noto-sans-ethiopic-variable.ttf',
    bytes: 577464,
    sha256: 'e8ca9997dce667c842130375bb66f952392f7a51decd5dd7c9e8b649bcc2215e',
    family: 'Noto Sans Ethiopic',
    license: 'public/fonts/licenses/Noto-Sans-Ethiopic-OFL-1.1.txt',
    outputLicense: 'fonts/licenses/Noto-Sans-Ethiopic-OFL-1.1.txt',
  },
  {
    path: 'public/fonts/inter-variable.woff2',
    output: 'fonts/inter-variable.woff2',
    bytes: 352240,
    sha256: '693b77d4f32ee9b8bfc995589b5fad5e99adf2832738661f5402f9978429a8e3',
    family: 'Inter',
    license: 'public/fonts/licenses/Inter-OFL-1.1.txt',
    outputLicense: 'fonts/licenses/Inter-OFL-1.1.txt',
  },
  {
    path: 'public/fonts/jetbrains-mono-variable.ttf',
    output: 'fonts/jetbrains-mono-variable.ttf',
    bytes: 303144,
    sha256: '662a196d58f1183bf2d77428b6d5283fe3f45161ab021bea4036bc98e5cac016',
    family: 'JetBrains Mono',
    license: 'public/fonts/licenses/JetBrains-Mono-OFL-1.1.txt',
    outputLicense: 'fonts/licenses/JetBrains-Mono-OFL-1.1.txt',
  },
];
const outputs = ['dist', 'dist-portal', 'dist-admin', 'dist-finance', 'dist-public'];
const read = (file) => readFileSync(file, 'utf8');

test('three pinned variable fonts match their recorded byte lengths and SHA-256 checksums', () => {
  for (const font of fonts) {
    const bytes = readFileSync(font.path);
    assert.equal(bytes.length, font.bytes, font.path + ' byte length');
    assert.equal(createHash('sha256').update(bytes).digest('hex'), font.sha256, font.path + ' SHA-256');
  }
});

test('each font has its complete SIL Open Font License 1.1 notice', () => {
  for (const font of fonts) {
    assert.ok(existsSync(font.license), font.license + ' must be committed');
    const license = read(font.license);
    assert.match(license, /SIL OPEN FONT LICENSE Version 1\.1/);
    assert.match(license, /Copyright/);
  }
});

test('shared theme imports same-origin variable font faces with swap behavior', () => {
  const theme = read('src/styles/themes.css');
  const css = read('src/styles/fonts.css');
  assert.match(theme, /@import ['"]\.\/fonts\.css['"]/);
  for (const font of fonts) {
    assert.ok(css.includes('font-family: "' + font.family + '"'));
    assert.ok(css.includes('url("/' + font.output + '")'));
    assert.ok(css.includes('font-display: swap'));
  }
  assert.match(css, /font-weight: 100 900/);
  assert.match(css, /font-weight: 100 800/);
  assert.doesNotMatch(css, /https?:\/\//i);
});

test('all five independent production outputs contain fonts and licence notices', () => {
  for (const output of outputs) {
    assert.ok(existsSync(output), output + ' must exist after build:all');
    for (const font of fonts) {
      const asset = path.join(output, font.output);
      const license = path.join(output, font.outputLicense);
      assert.ok(existsSync(asset), output + '/' + font.output);
      assert.ok(existsSync(license), output + '/' + font.outputLicense);
      assert.equal(statSync(asset).size, font.bytes, output + '/' + font.output + ' byte length');
      assert.equal(createHash('sha256').update(readFileSync(asset)).digest('hex'), font.sha256, output + '/' + font.output + ' SHA-256');
    }
    const cssFiles = readdirSync(path.join(output, 'assets')).filter((name) => name.endsWith('.css'));
    assert.ok(cssFiles.length > 0, output + ' must contain built CSS');
    const builtCss = cssFiles.map((name) => read(path.join(output, 'assets', name))).join('\n');
    assert.match(builtCss, /\/fonts\/noto-sans-ethiopic-variable\.ttf/);
    assert.match(builtCss, /\/fonts\/inter-variable\.woff2/);
    assert.match(builtCss, /\/fonts\/jetbrains-mono-variable\.ttf/);
  }
});
