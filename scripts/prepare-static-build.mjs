import { createHash } from 'node:crypto';
import { access, copyFile, readFile, readdir, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';

const builds = {
  workspace: { outDir: 'dist', entry: 'workspace-entry/index.html' },
  portal: { outDir: 'dist-portal', entry: 'portal-entry/index.html' },
  admin: { outDir: 'dist-admin', entry: 'admin-entry/index.html' },
  finance: { outDir: 'dist-finance', entry: 'finance-entry/index.html' },
  public: { outDir: 'dist-public', entry: 'public-entry/index.html' },
};

const selected = process.argv[2];
const targets = selected ? [[selected, builds[selected]]] : Object.entries(builds);
if (targets.some(([, descriptor]) => !descriptor)) {
  throw new Error(`Unknown build target "${selected}". Expected workspace, portal, admin, finance, or public.`);
}

const pair = JSON.parse(await readFile('docs/shareholder/ARNA_SHAREHOLDER_APP_API_SHA_PAIR.json', 'utf8'));
const sourceSha = process.env.GITHUB_SHA ?? null;
if (sourceSha !== null && !/^[0-9a-f]{40}$/.test(sourceSha)) {
  throw new Error(`GITHUB_SHA must be a full lowercase commit SHA; received "${sourceSha}".`);
}
if (!/^[0-9a-f]{40}$/.test(pair.api_sha ?? '')) {
  throw new Error('The shareholder App/API pair record must contain a full API SHA before release provenance can be written.');
}

async function listFiles(directory, prefix = '') {
  const entries = await readdir(directory, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name, 'en'));
  const files = [];
  for (const entry of entries) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await listFiles(absolute, relative));
    else if (entry.isFile()) files.push(relative);
    else throw new Error(`Unsupported non-file build output entry: ${absolute}`);
  }
  return files;
}

for (const [name, descriptor] of targets) {
  const source = path.join(descriptor.outDir, descriptor.entry);
  const destination = path.join(descriptor.outDir, 'index.html');
  await access(source, constants.R_OK);
  await copyFile(source, destination);

  const root = path.resolve(descriptor.outDir);
  const provenance = {
    schema_version: '1.0.0',
    app_repository: 'akefadaka-git/arna-app',
    app_source_sha: sourceSha,
    api_repository: 'akefadaka-git/arna-api',
    api_sha: pair.api_sha,
    shareholder_pair_validation: pair.pair_validation,
    platform: name,
    output_directory: descriptor.outDir,
    axios_version: '1.23.0',
    generated_by: 'scripts/prepare-static-build.mjs',
    checksum_algorithm: 'SHA-256',
    checksum_file: 'SHA256SUMS',
    deterministic: true,
  };
  await writeFile(path.join(root, 'RELEASE_PROVENANCE.json'), `${JSON.stringify(provenance, null, 2)}\n`);

  const files = (await listFiles(root)).filter(file => file !== 'SHA256SUMS').sort();
  const checksums = [];
  for (const relative of files) {
    const bytes = await readFile(path.join(root, relative));
    const digest = createHash('sha256').update(bytes).digest('hex');
    checksums.push(`${digest}  ${relative}`);
  }
  await writeFile(path.join(root, 'SHA256SUMS'), `${checksums.join('\n')}\n`);
  console.log(`Prepared ${name}: ${destination}; provenance and ${checksums.length} SHA-256 entries written`);
}
