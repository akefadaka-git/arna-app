/* ARNA self-hosted font cache. Keep paths in sync with src/styles/tokens.css. */
const CACHE_NAME = 'arna-font-assets-v1';
const FONT_ASSETS = [
  '/fonts/noto-sans-ethiopic-variable.ttf',
  '/fonts/inter-variable.woff2',
  '/fonts/jetbrains-mono-variable.ttf',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(FONT_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter((name) => name.startsWith('arna-font-assets-') && name !== CACHE_NAME)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !FONT_ASSETS.includes(url.pathname)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) {
      if (fontCacheDiagnosticsEnabled && event.clientId) {
        const client = await self.clients.get(event.clientId);
        client?.postMessage({ type: 'font-cache-diagnostic', outcome: 'cache-hit', path: url.pathname });
      }
      return cached;
    }
    if (fontCacheDiagnosticsEnabled && event.clientId) {
      const client = await self.clients.get(event.clientId);
      client?.postMessage({ type: 'font-cache-diagnostic', outcome: 'network-fallback', path: url.pathname });
    }
    try {
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    } catch {
      return new Response('Font unavailable offline', { status: 503, statusText: 'Offline' });
    }
  })());
});

/* Opt-in test diagnostics; disabled for normal production clients. */
let fontCacheDiagnosticsEnabled = false;

self.addEventListener('message', (event) => {
  if (event.data?.type !== 'enable-font-cache-diagnostics') return;
  fontCacheDiagnosticsEnabled = true;
  event.ports?.[0]?.postMessage({ enabled: true });
});
