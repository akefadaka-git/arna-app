import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { qrcode } from '../src/vendor/qrcode-generator.mjs';

const componentUrl = new URL('../src/features/shareholders/ShareholderCertificatePrint/ShareholderCertificatePrint.vue', import.meta.url);
const routeUrl = new URL('../src/router/pages/ShareholderDetailRoute.vue', import.meta.url);
const apiUrl = new URL('../src/features/shareholders/api.ts', import.meta.url);
const frameUrl = new URL('../public/assets/certificates/templates/shareholder/blue-gold-frame.jpg', import.meta.url);

test('shareholder certificate print view uses the uploaded blue-and-gold frame and bilingual declaration', async () => {
  const component = await readFile(componentUrl, 'utf8');
  await readFile(frameUrl);
  assert.match(component, /blue-gold-frame\.jpg/);
  assert.match(component, /የአክሲዮን ባለቤትነት ምስክር ወረቀት/);
  assert.match(component, /SHAREHOLDING CERTIFICATE/);
  assert.match(component, /This certifies that/);
  assert.match(component, /ይህ ምስክር ወረቀት/);
  assert.match(component, /window\.print\(\)/);
});

test('certificate output uses issuance-time quantity and does not substitute the current balance', async () => {
  const component = await readFile(componentUrl, 'utf8');
  const api = await readFile(apiUrl, 'utf8');
  assert.match(api, /certified_quantity: string \| null/);
  assert.match(component, /certificate\.certified_quantity/);
  assert.doesNotMatch(component, /share_holding\.current_quantity/);
});

test('certificate is presented only after the successful issuance response and authoritative identity reads', async () => {
  const route = await readFile(routeUrl, 'utf8');
  assert.match(route, /onCertificateIssued\(payload: \{ certificate: ShareCertificate \}\)/);
  assert.match(route, /getShareholder\(payload\.certificate\.shareholder_id\)/);
  assert.match(route, /getShareClass\(payload\.certificate\.share_class_id\)/);
  assert.match(route, /ShareholderCertificatePrint/);
});

test('QR encoder produces a local SVG for the public verification URL', () => {
  const code = qrcode(0, 'M');
  code.addData('https://api.maalearna.com.et/api/public/document-verifications/verify?reference=SHC-2027-01ABCDEF0123456789ABCDEFGH');
  code.make();
  const svg = code.createSvgTag(4, 0);
  assert.match(svg, /<svg/);
  assert.match(svg, /<path/);
  assert.doesNotMatch(svg, /https?:\\/\\/api\\.qrserver|googleapis|chart\\.google/);
});
