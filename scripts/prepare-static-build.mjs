import { copyFile, access, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const builds = {
  workspace: { outDir: 'dist', entry: 'workspace-entry/index.html' },
  portal: { outDir: 'dist-portal', entry: 'portal-entry/index.html' },
  admin: { outDir: 'dist-admin', entry: 'admin-entry/index.html' },
  finance: { outDir: 'dist-finance', entry: 'finance-entry/index.html' },
  public: { outDir: 'dist-public', entry: 'public-entry/index.html' },
};

const platformNames = {
  workspace: 'ወርክስፔስ',
  portal: 'ባለአክሲዮን ፖርታል',
  admin: 'አድሚንስትሬሽን',
  finance: 'ፋይናንስ',
  public: 'የድርጅት ድረ-ገጽ',
};
const expectedHosts = {
  workspace: 'app.maalearna.com.et',
  portal: 'portal.maalearna.com.et',
  admin: 'admin.maalearna.com.et',
  finance: 'finance.maalearna.com.et',
  public: 'www.maalearna.com.et',
};
const sourceSha = (
  process.env.SOURCE_COMMIT_SHA
  ?? execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
).trim().toLowerCase();
if (!/^[0-9a-f]{40}$/.test(sourceSha)) {
  throw new Error('A full source commit SHA is required to produce a deployable static artifact.');
}

const selected = process.argv[2];
const targets = selected ? [[selected, builds[selected]]] : Object.entries(builds);
if (targets.some(([, descriptor]) => !descriptor)) {
  throw new Error(`Unknown build target "${selected}". Expected workspace, portal, admin, finance, or public.`);
}

for (const [name, descriptor] of targets) {
  const source = path.join(descriptor.outDir, descriptor.entry);
  const destination = path.join(descriptor.outDir, 'index.html');
  await access(source, constants.R_OK);
  await copyFile(source, destination);
  const manifest = {
    application: 'ARNA',
    app_name: 'ዓርና',
    build_target: name,
    platform_name: platformNames[name],
    expected_host: expectedHosts[name],
    source_sha: sourceSha,
    source_entry: descriptor.entry,
  };
  const manifestPath = path.join(descriptor.outDir, 'deployment-manifest.json');
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  console.log(`Prepared ${name}: ${destination} from ${source}`);
  console.log(`Release manifest: ${manifestPath} (source SHA ${sourceSha})`);
}
