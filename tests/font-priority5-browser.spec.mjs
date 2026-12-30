import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { expect, test } from '@playwright/test';

const root = process.cwd();
const assets = {
  '/src/styles/tokens.css': 'src/styles/tokens.css',
  '/font-cache-sw.js': 'public/font-cache-sw.js',
  '/fonts/noto-sans-ethiopic-variable.ttf': 'public/fonts/noto-sans-ethiopic-variable.ttf',
  '/fonts/inter-variable.woff2': 'public/fonts/inter-variable.woff2',
  '/fonts/jetbrains-mono-variable.ttf': 'public/fonts/jetbrains-mono-variable.ttf',
};
const mime = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const html = [
'<!doctype html><html lang="am"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
'<link rel="stylesheet" href="/src/styles/tokens.css"><style>',
'body{margin:24px;font-family:var(--mases-font-family-am);font-size:20px;line-height:1.7}.specimen{margin:16px 0;padding:12px;border:1px solid #999}',
'.am{font-family:var(--mases-font-family-am)}.en{font-family:var(--mases-font-family-en)}.mono{font-family:var(--mases-font-family-mono)}',
'</style><script>if ("serviceWorker" in navigator) { navigator.serviceWorker.register("/font-cache-sw.js", { scope: "/" }).then(() => navigator.serviceWorker.ready).then(() => { if (navigator.serviceWorker.controller) return; return new Promise((resolve) => navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true })); }).then(() => { document.documentElement.dataset.fontCacheSw = "ready"; }).catch((error) => { document.documentElement.dataset.fontCacheSw = "error: " + error; }); }</script></head><body><h1>ARNA የፊደል ሙከራ — Ethiopic / Latin</h1>',
'<p id="am" class="specimen am">ሀሁሂሃሄህሆ ለሉሊላሌልሎ መሙሚማሜምሞ ረሩሪራሬርሮ ሰሱሲሳሴስሶ ሸሹሺሻሼሽሾ ቀቁቂቃቄቅቆ በቡቢባቤብቦ ተቱቲታቴትቶ ቸቹቺቻቼችቾ ኀኁኂኃኄኅኆ ነኑኒናኔንኖ አኡኢኣኤእኦ ወዉዊዋዌውዎ ዐዑዒዓዔዕዖ ዘዙዚዛዜዝዞ የዩዪያዬይዮ ደዱዲዳዴድዶ ጀጁጂጃጄጅጆ ገጉጊጋጌግጎ ጠጡጢጣጤጥጦ ጨጩጪጫጬጭጮ ጰጱጲጳጴጵጶ ጸጹጺጻጼጽጾ ፀፁፂፃፄፅፆ ፈፉፊፋፌፍፎ ፐፑፒፓፔፕፖ ፡።፣፤፥፦፧፨ ፩፪፫፬፭፮፯፰፱፲፳፴፵፶፷፸፹፺፻፼</p>',
'<p id="mixed" class="specimen am">ማሌ ዓርና — ARNA Smart System — 2019 ዓ.ም. — Addis Ababa — 12345</p>',
'<p id="latin" class="specimen en">ARNA Smart System · Shareholder Portal · 2019 · Addis Ababa</p>',
'<p id="mono" class="specimen mono">const arna = { locale: "am", year: 2019 };</p></body></html>',
].join('');

let server;
let baseUrl;
test.beforeAll(async () => {
  server = createServer(async (req, res) => {
    const pathname = new URL(req.url ?? '/', 'http://localhost').pathname;
    if (pathname === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      res.end(html);
      return;
    }
    const relative = assets[pathname];
    if (!relative) { res.writeHead(404); res.end('not found'); return; }
    try {
      const body = await readFile(resolve(root, relative));
      const isFont = pathname.startsWith('/fonts/');
      res.writeHead(200, {
        'content-type': mime[extname(pathname)] ?? 'application/octet-stream',
        'content-length': body.length,
        'cache-control': isFont ? 'public, max-age=31536000, immutable' : 'no-cache',
        'access-control-allow-origin': '*',
      });
      res.end(body);
    } catch { res.writeHead(500); res.end('asset read failed'); }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  baseUrl = 'http://127.0.0.1:' + server.address().port + '/';
});
test.afterAll(async () => {
  if (server) await new Promise((done) => server.close(done));
});

test('self-hosted variable fonts render Ethiopic and Amharic/English mixed script', async ({ page }, testInfo) => {
  const responses = new Map();
  page.on('response', (response) => {
    const pathname = new URL(response.url()).pathname;
    if (pathname.startsWith('/fonts/')) responses.set(pathname, response.status());
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await expect(page.locator('html')).toHaveAttribute('data-font-cache-sw', 'ready');
  const result = await page.evaluate(async () => {
    const probes = [
      { family: 'Noto Sans Ethiopic', sample: document.querySelector('#am').textContent, weights: [400, 500, 600, 700] },
      { family: 'Inter', sample: document.querySelector('#latin').textContent, weights: [100, 400, 700, 900] },
      { family: 'JetBrains Mono', sample: document.querySelector('#mono').textContent, weights: [100, 400, 700, 800] },
    ];
    const loaded = [];
    for (const probe of probes) for (const weight of probe.weights) {
      const descriptor = weight + ' 18px "' + probe.family + '"';
      const faces = await document.fonts.load(descriptor, probe.sample);
      loaded.push({ family: probe.family, weight, count: faces.length, statuses: faces.map((face) => face.status), check: document.fonts.check(descriptor, probe.sample) });
    }
    await document.fonts.ready;
    const specimens = ['#am', '#mixed', '#latin', '#mono'].map((selector) => {
      const element = document.querySelector(selector);
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return { selector, text: element.textContent, family: style.fontFamily, width: rect.width, height: rect.height, lineHeight: style.lineHeight };
    });
    return { loaded, specimens };
  });
  expect(result.loaded).toHaveLength(12);
  for (const face of result.loaded) {
    expect(face.count, face.family + ' weight ' + face.weight).toBeGreaterThan(0);
    expect(face.statuses.every((status) => status === 'loaded')).toBe(true);
    expect(face.check).toBe(true);
  }
  expect(responses.get('/fonts/noto-sans-ethiopic-variable.ttf')).toBe(200);
  expect(responses.get('/fonts/inter-variable.woff2')).toBe(200);
  expect(responses.get('/fonts/jetbrains-mono-variable.ttf')).toBe(200);
  for (const specimen of result.specimens) {
    expect(specimen.width, specimen.selector + ' width').toBeGreaterThan(0);
    expect(specimen.height, specimen.selector + ' height').toBeGreaterThan(0);
  }
  await page.screenshot({ path: testInfo.outputPath('arna-font-mixed-script.png'), fullPage: true });
});

test('all three font assets remain available when the fixture origin is unavailable', async ({ page }) => {
  const fontPaths = Object.keys(assets).filter((path) => path.startsWith('/fonts/'));
  const originRequests = [];
  const cacheDiagnostics = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/fonts/')) originRequests.push(request.url());
  });
  page.on('console', (message) => {
    if (message.type() === 'error') cacheDiagnostics.push('console: ' + message.text());
  });
  page.on('pageerror', (error) => cacheDiagnostics.push('pageerror: ' + String(error)));

  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await expect(page.locator('html')).toHaveAttribute('data-font-cache-sw', 'ready');
  const beforeShutdown = await page.evaluate(async (paths) => {
    const registration = await navigator.serviceWorker.ready;
    const controller = navigator.serviceWorker.controller;
    if (!controller) throw new Error('No active service-worker controller');
    const cacheNames = await caches.keys();
    const cacheName = 'arna-font-assets-v1';
    const cache = await caches.open(cacheName);
    const entries = [];
    for (const path of paths) {
      const response = await cache.match(new URL(path, location.origin).href);
      if (!response) {
        entries.push({ path, present: false, bytes: 0 });
        continue;
      }
      const bytes = await response.clone().arrayBuffer();
      entries.push({ path, present: true, bytes: bytes.byteLength });
    }
    const channel = new MessageChannel();
    const acknowledged = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Service-worker diagnostic acknowledgement timed out')), 3000);
      channel.port1.onmessage = (event) => {
        clearTimeout(timeout);
        resolve(event.data);
      };
    });
    controller.postMessage({ type: 'enable-font-cache-diagnostics' }, [channel.port2]);
    const diagnosticAck = await acknowledged;
    return {
      online: navigator.onLine,
      controller: { scriptURL: controller.scriptURL, state: registration.active?.state ?? null },
      cacheNames,
      cacheName,
      entries,
      diagnosticAck,
    };
  }, fontPaths);
  expect(beforeShutdown.online).toBe(true);
  expect(beforeShutdown.controller.scriptURL).toContain('/font-cache-sw.js');
  expect(beforeShutdown.controller.state).toBe('activated');
  expect(beforeShutdown.cacheNames).toContain('arna-font-assets-v1');
  expect(beforeShutdown.entries).toHaveLength(3);
  for (const entry of beforeShutdown.entries) {
    expect(entry.present, entry.path + ' precached').toBe(true);
    expect(entry.bytes, entry.path + ' cached bytes').toBeGreaterThan(0);
  }
  expect(beforeShutdown.diagnosticAck).toEqual({ enabled: true });

  const requestsAtShutdown = originRequests.length;
  const fixture = server;
  await new Promise((resolve, reject) => {
    fixture.close((error) => error ? reject(error) : resolve());
    fixture.closeAllConnections?.();
  });
  server = null;

  const afterShutdown = await page.evaluate(async (paths) => {
    const intercepted = [];
    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data?.type === 'font-cache-diagnostic') intercepted.push(event.data);
    });
    const results = [];
    for (const path of paths) {
      try {
        const response = await fetch(path, { cache: 'reload' });
        const bytes = await response.arrayBuffer();
        results.push({ path, ok: response.ok, status: response.status, bytes: bytes.byteLength });
      } catch (error) {
        results.push({ path, ok: false, error: String(error), bytes: 0 });
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
    return { online: navigator.onLine, results, intercepted };
  }, fontPaths);
  expect(afterShutdown.online).toBe(true);
  expect(afterShutdown.results).toHaveLength(3);
  for (const item of afterShutdown.results) {
    expect(item.ok, item.path + ' served with fixture origin stopped').toBe(true);
    expect(item.status, item.path + ' response status').toBe(200);
    expect(item.bytes, item.path + ' response bytes').toBeGreaterThan(0);
  }
  expect(afterShutdown.intercepted.filter((item) => item.outcome === 'cache-hit').map((item) => item.path).sort()).toEqual([...fontPaths].sort());
  expect(originRequests.length, 'no font-origin requests after shutdown').toBe(requestsAtShutdown);
  expect(cacheDiagnostics, 'no page-level runtime errors').toEqual([]);
});
