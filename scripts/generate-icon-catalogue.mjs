#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { join, basename } from 'node:path';

const EXPECTED = [
  { packageName: '@iconify-json/fluent', prefix: 'fluent', version: '1.2.62' },
  { packageName: '@iconify-json/tabler', prefix: 'tabler', version: '1.2.53' },
];

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : fallback;
}
const packagesDir = arg('--packages-dir', 'artifacts/icon-packages');
const outputDir = arg('--output-dir', 'artifacts/icon-catalogue');
const sourceSha = arg('--source-sha', 'unknown');
if (!/^(?:[0-9a-f]{40}|unknown)$/.test(sourceSha)) throw new Error('Invalid source SHA');

function assert(condition, message) {
  if (!condition) throw new Error(message);
}
async function sha512Integrity(path) {
  const bytes = await readFile(path);
  return 'sha512-' + createHash('sha512').update(bytes).digest('base64');
}
function resolveAlias(name, aliases, icons, seen = new Set()) {
  assert(!seen.has(name), 'Alias cycle detected at ' + name);
  seen.add(name);
  const alias = aliases[name];
  assert(alias && typeof alias.parent === 'string', 'Alias ' + name + ' has no parent');
  if (Object.hasOwn(icons, alias.parent)) return alias.parent;
  assert(Object.hasOwn(aliases, alias.parent), 'Alias ' + name + ' points to missing parent ' + alias.parent);
  return resolveAlias(alias.parent, aliases, icons, seen);
}
function validateNames(entries, label) {
  for (const name of Object.keys(entries)) {
    assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name), label + ' contains invalid icon name: ' + name);
  }
}

await mkdir(outputDir, { recursive: true });
const families = [];
let totalIcons = 0;
for (const spec of EXPECTED) {
  const safe = basename(spec.packageName);
  const packageRoot = join(packagesDir, safe);
  const manifest = JSON.parse(await readFile(join(packageRoot, 'package.json'), 'utf8'));
  const info = JSON.parse(await readFile(join(packageRoot, 'info.json'), 'utf8'));
  const iconSet = JSON.parse(await readFile(join(packageRoot, 'icons.json'), 'utf8'));
  const registry = JSON.parse(await readFile(join(packagesDir, safe + '-registry.json'), 'utf8'));
  const pack = JSON.parse(await readFile(join(packagesDir, safe + '-pack.json'), 'utf8'));
  assert(Array.isArray(pack) && pack[0]?.filename, 'npm pack did not report archive for ' + safe);
  const archive = join(packagesDir, 'downloads', pack[0].filename);

  assert(manifest.name === spec.packageName, 'Package name mismatch for ' + safe);
  assert(manifest.version === spec.version && registry.version === spec.version, 'Package version mismatch for ' + safe);
  assert(manifest.license === 'MIT', 'Expected MIT package license for ' + safe);
  assert(registry.license === 'MIT', 'Registry license mismatch for ' + safe);
  assert(registry.dist?.integrity?.startsWith('sha512-'), 'Registry SHA-512 integrity missing for ' + safe);
  assert(await sha512Integrity(archive) === registry.dist.integrity, 'Archive SHA-512 integrity mismatch for ' + safe);
  assert(iconSet.prefix === spec.prefix, 'Icon set prefix mismatch for ' + safe);
  assert(iconSet.icons && typeof iconSet.icons === 'object', 'Missing icons object for ' + safe);

  const icons = iconSet.icons;
  const aliases = iconSet.aliases ?? {};
  validateNames(icons, spec.prefix);
  validateNames(aliases, spec.prefix + ' aliases');
  for (const name of Object.keys(icons)) {
    assert(!Object.hasOwn(aliases, name), 'Duplicate icon/alias identifier: ' + spec.prefix + ':' + name);
  }
  for (const [name, icon] of Object.entries(icons)) {
    assert(icon && typeof icon.body === 'string' && icon.body.length > 0, 'Missing SVG body for ' + spec.prefix + ':' + name);
    assert(Number.isFinite(icon.width ?? iconSet.width ?? 24) && Number.isFinite(icon.height ?? iconSet.height ?? 24),
      'Invalid dimensions for ' + spec.prefix + ':' + name);
  }
  for (const name of Object.keys(aliases)) resolveAlias(name, aliases, icons);

  let licenseFile = null;
  for (const candidate of ['LICENSE', 'LICENSE.md', 'license']) {
    try { await readFile(join(packageRoot, candidate)); licenseFile = candidate; break; } catch {}
  }
  const licenseEvidence = licenseFile
    ? 'MIT declared by package manifest and npm registry; archive license file: ' + licenseFile
    : 'MIT declared by package manifest and npm registry; no standalone license file is bundled in the archive';
  const iconCount = Object.keys(icons).length;
  const aliasCount = Object.keys(aliases).length;
  assert(iconCount > 0, 'Empty icon family: ' + spec.prefix);
  totalIcons += iconCount;

  const payload = {
    prefix: spec.prefix,
    packageName: spec.packageName,
    version: spec.version,
    license: 'MIT',
    licenseFile,
    licenseEvidence,
    icons,
    aliases,
  };
  const familyFile = spec.prefix + '.json';
  await writeFile(join(outputDir, familyFile), JSON.stringify(payload) + '\n');
  families.push({
    prefix: spec.prefix,
    packageName: spec.packageName,
    version: spec.version,
    license: 'MIT',
    licenseFile,
    licenseEvidence,
    attribution: info.name ?? spec.packageName,
    author: info.author ?? null,
    homepage: info.homepage ?? manifest.homepage ?? null,
    licenseUrl: typeof info.license === 'object' ? info.license.url ?? null : null,
    iconCount,
    aliasCount,
    file: familyFile,
    archiveIntegrity: registry.dist.integrity,
  });
}
assert(totalIcons >= 10000, 'Expected at least 10,000 source icons; found ' + totalIcons);
const index = {
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  sourceSha,
  totalIcons,
  familyCount: families.length,
  families,
};
await writeFile(join(outputDir, 'index.json'), JSON.stringify(index, null, 2) + '\n');
console.log(JSON.stringify({ totalIcons, families }, null, 2));
