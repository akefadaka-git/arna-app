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
  const failureCountBefore = failures.length;
  const root = path.resolve(outDir);
  const htmlPath = path.join(root, 'index.html');
  if (!(await readable(htmlPath))) {
    failures.push(`${name}: missing root entry point ${path.relative(process.cwd(), htmlPath)}`);
    continue;
  }

  const html = await readFile(htmlPath, 'utf8');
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

  if (name === 'public') {
    const nestedEntryPath = path.join(root, 'public-entry', 'index.html');
    if (!(await readable(nestedEntryPath))) {
      failures.push('public: missing compiled public-entry/index.html');
    } else {
      const nestedEntry = await readFile(nestedEntryPath, 'utf8');
      if (html !== nestedEntry) {
        failures.push('public: root index.html does not match the compiled public-entry/index.html');
      }
    }

    if (/የድረ ገጹን ሙሉ ይዘት እያዘጋጀን ነው|ARNA ይዘጋጃል|coming soon|under construction|website is being prepared/i.test(html)) {
      failures.push('public: root index.html contains obsolete placeholder copy');
    }
    if (!/rel=["']manifest["'][^>]*href=["']\/manifest\.webmanifest["']|href=["']\/manifest\.webmanifest["'][^>]*rel=["']manifest["']/i.test(html)) {
      failures.push('public: root index.html must link /manifest.webmanifest');
    }

    const manifestPath = path.join(root, 'manifest.webmanifest');
    if (!(await readable(manifestPath))) {
      failures.push('public: missing manifest.webmanifest');
    } else {
      try {
        const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
        if (manifest.name !== 'ዓርና' || manifest.short_name !== 'ዓርና') {
          failures.push('public: manifest name and short_name must both be ዓርና');
        }
        if (/\x4d\x41\x53\x45\x53|\u121b\u1234\u1235/i.test(JSON.stringify(manifest))) {
          failures.push('public: manifest contains a prohibited legacy brand marker');
        }
        if (!Array.isArray(manifest.icons) || manifest.icons.length === 0) {
          failures.push('public: manifest must declare at least one icon');
        } else {
          for (const icon of manifest.icons) {
            if (typeof icon.src !== 'string' || !icon.src.startsWith('/')) {
              failures.push('public: manifest icon paths must be root-relative');
              continue;
            }
            const iconPath = path.resolve(root, icon.src.slice(1));
            if (!iconPath.startsWith(root + path.sep) || !(await readable(iconPath))) {
              failures.push(`public: manifest icon is missing or escapes output root: ${icon.src}`);
            }
          }
        }
      } catch {
        failures.push('public: manifest.webmanifest is not valid JSON');
      }
    }
  }

  if (failures.length === failureCountBefore) {
    console.log(`Verified ${name}: root index, generated JS/CSS, referenced local assets, and deployment configuration`);
  }
}

if (failures.length) {
  console.error('\nStatic build verification failed:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log('\nAll five static build outputs satisfy the deployment preflight contract.');
}
