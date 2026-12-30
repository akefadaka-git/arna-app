import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const outputs = [
  ['workspace', 'dist'],
  ['shareholder-portal', 'dist-portal'],
  ['admin', 'dist-admin'],
  ['finance', 'dist-finance'],
  ['public', 'dist-public'],
];
const expectedSha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const failures = [];

async function filesBelow(root, current = root) {
  const entries = await readdir(current, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const absolute = path.join(current, entry.name);
    if (entry.isDirectory()) files.push(...await filesBelow(root, absolute));
    else if (entry.isFile()) files.push(absolute);
  }
  return files;
}

for (const [platform, directory] of outputs) {
  const root = path.resolve(directory);
  try {
    const info = JSON.parse(await readFile(path.join(root, 'BUILD_INFO.json'), 'utf8'));
    if (info.schema_version !== 1 || info.repository !== 'akefadaka-git/arna-app') failures.push(`${platform}: invalid provenance schema/repository`);
    if (info.source_commit !== expectedSha) failures.push(`${platform}: source commit mismatch (${info.source_commit} != ${expectedSha})`);
    if (info.platform !== platform || info.output_directory !== directory) failures.push(`${platform}: platform/output directory mismatch`);
    if (info.dependencies?.axios !== '1.23.0') failures.push(`${platform}: Axios provenance is not 1.23.0`);
    const declared = new Map(info.files.map((file) => [file.path, file.sha256]));
    if (declared.size !== info.file_count) failures.push(`${platform}: duplicate or inconsistent payload file count`);
    for (const [relative, digest] of declared) {
      const actual = sha256(await readFile(path.join(root, relative)));
      if (actual !== digest) failures.push(`${platform}: payload checksum mismatch: ${relative}`);
    }
    const all = await filesBelow(root);
    const expected = new Map();
    for (const absolute of all) {
      const relative = path.relative(root, absolute).split(path.sep).join('/');
      if (relative === 'SHA256SUMS') continue;
      expected.set(relative, sha256(await readFile(absolute)));
    }
    const lines = (await readFile(path.join(root, 'SHA256SUMS'), 'utf8')).trim().split('\n').filter(Boolean);
    const actual = new Map(lines.map((line) => {
      const match = line.match(/^([a-f0-9]{64})  (.+)$/);
      if (!match) throw new Error(`Malformed SHA256SUMS line: ${line}`);
      return [match[2], match[1]];
    }));
    if (actual.size !== expected.size) failures.push(`${platform}: SHA256SUMS entry count mismatch`);
    for (const [relative, digest] of expected) if (actual.get(relative) !== digest) failures.push(`${platform}: SHA256SUMS mismatch: ${relative}`);
    for (const relative of actual.keys()) if (!expected.has(relative)) failures.push(`${platform}: unexpected SHA256SUMS entry: ${relative}`);
    console.log(`Verified provenance and SHA256SUMS: ${platform}`);
  } catch (error) {
    failures.push(`${platform}: ${error.message}`);
  }
}
if (failures.length) {
  console.error(failures.map((failure) => `- ${failure}`).join('\n'));
  process.exitCode = 1;
} else {
  console.log('All five release outputs have valid exact-SHA provenance and complete SHA256SUMS.');
}
