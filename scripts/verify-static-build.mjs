import { access, readFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';

const builds = [
  ['workspace', 'dist'],
  ['portal', 'dist-portal'],
  ['admin', 'dist-admin'],
  ['finance', 'dist-finance'],
  ['public', 'dist-public'],
];
const requiredApiOrigin = 'https://api.maalearna.com.et';
const forbiddenBrand = ['MA', 'SES'].join('');
const expectedBuilds = {
  workspace: { host: 'app.maalearna.com.et', platform: 'ወርክስፔስ' },
  portal: { host: 'portal.maalearna.com.et', platform: 'ባለአክሲዮን ፖርታል' },
  admin: { host: 'admin.maalearna.com.et', platform: 'አድሚንስትሬሽን' },
  finance: { host: 'finance.maalearna.com.et', platform: 'ፋይናንስ' },
  public: { host: 'www.maalearna.com.et', platform: 'የድርጅት ድረ-ገጽ' },
};
const failures = [];

async function readable(file) {
  try {
    await access(file, constants.R_OK);
    return true;
  } catch {
    return false;
  }
}

for (const [name, outDir] of builds) {
  const root = path.resolve(outDir);
  const htmlPath = path.join(root, 'index.html');
  if (!(await readable(htmlPath))) {
    failures.push(`${name}: missing root entry point ${path.relative(process.cwd(), htmlPath)}`);
    continue;
  }

  const html = await readFile(htmlPath, 'utf8');
  if (html.toLowerCase().includes(forbiddenBrand.toLowerCase())) {
    failures.push(`${name}: built HTML contains a legacy product identity`);
  }

  for (const asset of ['logo.png', 'favicon.png']) {
    if (!(await readable(path.join(root, asset)))) {
      failures.push(`${name}: required ARNA brand asset is missing: ${asset}`);
    }
  }

  const manifestPath = path.join(root, 'deployment-manifest.json');
  if (!(await readable(manifestPath))) {
    failures.push(`${name}: deployment-manifest.json is missing; source provenance cannot be verified`);
  } else {
    try {
      const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
      if (manifest.application !== 'ARNA' || manifest.app_name !== 'ዓርና') {
        failures.push(`${name}: release manifest does not identify the canonical ARNA application`);
      }
      if (manifest.build_target !== name) {
        failures.push(`${name}: release manifest build_target does not match this output directory`);
      }
      if (manifest.expected_host !== expectedBuilds[name].host || manifest.platform_name !== expectedBuilds[name].platform) {
        failures.push(`${name}: release manifest host/platform does not match the selected application target`);
      }
      if (!/^[0-9a-f]{40}$/.test(manifest.source_sha ?? '')) {
        failures.push(`${name}: release manifest source_sha is missing or invalid`);
      }
    } catch {
      failures.push(`${name}: deployment-manifest.json is not valid JSON`);
    }
  }
  if (!/<script\b[^>]*\bsrc=["'][^"']+\.js(?:[?#][^"']*)?["'][^>]*>/i.test(html)) {
    failures.push(`${name}: root index.html has no generated JavaScript entry reference`);
  }
  if (!/<link\b(?=[^>]*\brel=["']stylesheet["'])[^>]*\bhref=["'][^"']+\.css(?:[?#][^"']*)?["'][^>]*>/i.test(html)) {
    failures.push(`${name}: root index.html has no generated stylesheet reference`);
  }

  const refs = [...html.matchAll(/\b(?:src|href)=["']([^"']+)["']/gi)].map(match => match[1]);
  for (const ref of refs) {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#|data:|mailto:|tel:)/i.test(ref)) continue;
    const clean = ref.split(/[?#]/, 1)[0];
    if (!/\.(?:js|mjs|css|png|jpe?g|gif|webp|svg|ico|webmanifest|woff2?|ttf|otf)$/i.test(clean)) continue;
    const relative = clean.startsWith('/') ? clean.slice(1) : clean;
    const assetPath = path.resolve(root, relative);
    if (!assetPath.startsWith(root + path.sep) && assetPath !== root) {
      failures.push(`${name}: resource reference escapes output root: ${ref}`);
      continue;
    }
    if (!(await readable(assetPath))) failures.push(`${name}: referenced asset is missing: ${ref}`);
  }

  const htaccessPath = path.join(root, '.htaccess');
  if (!(await readable(htaccessPath))) {
    failures.push(`${name}: missing deployed .htaccess`);
  } else {
    const config = await readFile(htaccessPath, 'utf8');
    const policies = [...config.matchAll(/Header always set Content-Security-Policy "([^"]+)"/g)].map(match => match[1]);
    const policy = policies.find(value => value.includes("default-src"));
    const csp = policy?.match(/(?:^|;\s*)connect-src\s+([^;]+)/i)?.[1] ?? '';
    const actualConnectSources = csp.trim().split(/\s+/).sort().join(' ');
    const expectedConnectSources = ["'self'", requiredApiOrigin].sort().join(' ');
    if (actualConnectSources !== expectedConnectSources) {
      failures.push(`${name}: CSP connect-src must equal the approved allow-list; found "${csp.trim()}"`);
    }
    if (!/RewriteRule\s+\^\s+\/index\.html\s+\[L\]/.test(config)) {
      failures.push(`${name}: SPA fallback must target the root /index.html`);
    }
  }

  console.log(`Verified ${name}: root index, generated JS/CSS, referenced local assets, and deployment configuration`);
}

if (failures.length) {
  console.error('\nStatic build verification failed:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log('\nAll five static build outputs satisfy the deployment preflight contract.');
}
