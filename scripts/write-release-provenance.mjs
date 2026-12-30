import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const outputs = [
  ['workspace', 'dist'],
  ['shareholder-portal', 'dist-portal'],
  ['admin', 'dist-admin'],
  ['finance', 'dist-finance'],
  ['public', 'dist-public'],
];
const sourceSha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
if (!/^[0-9a-f]{40}$/.test(sourceSha)) throw new Error('Unable to resolve exact 40-character source commit SHA.');
const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const compareCodepoints = (left, right) => left < right ? -1 : left > right ? 1 : 0;

async function filesBelow(root, current = root) {
  const entries = await readdir(current, { withFileTypes: true });
  const files = [];
  for (const entry of entries.sort((a, b) => compareCodepoints(a.name, b.name))) {
    const absolute = path.join(current, entry.name);
    if (entry.isDirectory()) files.push(...await filesBelow(root, absolute));
    else if (entry.isFile()) files.push(absolute);
    else throw new Error(`Unsupported filesystem entry in release output: ${absolute}`);
  }
  return files;
}

for (const [platform, directory] of outputs) {
  const root = path.resolve(directory);
  const existing = await filesBelow(root);
  const payload = [];
  for (const absolute of existing) {
    const relative = path.relative(root, absolute).split(path.sep).join('/');
    if (relative === 'BUILD_INFO.json' || relative === 'SHA256SUMS') continue;
    payload.push({ path: relative, sha256: sha256(await readFile(absolute)) });
  }
  payload.sort((a, b) => compareCodepoints(a.path, b.path));
  const info = {
    schema_version: 1,
    repository: 'akefadaka-git/arna-app',
    source_commit: sourceSha,
    package_version: pkg.version,
    dependencies: { axios: pkg.dependencies.axios },
    platform,
    output_directory: directory,
    file_count: payload.length,
    files: payload,
  };
  await writeFile(path.join(root, 'BUILD_INFO.json'), JSON.stringify(info, null, 2) + '\n');
  const checksumFiles = await filesBelow(root);
  const lines = [];
  for (const absolute of checksumFiles) {
    const relative = path.relative(root, absolute).split(path.sep).join('/');
    if (relative === 'SHA256SUMS') continue;
    lines.push(`${sha256(await readFile(absolute))}  ${relative}`);
  }
  lines.sort((a, b) => compareCodepoints(a, b));
  await writeFile(path.join(root, 'SHA256SUMS'), lines.join('\n') + '\n');
  console.log(`Wrote deterministic provenance for ${platform}: ${payload.length} payload files.`);
}
