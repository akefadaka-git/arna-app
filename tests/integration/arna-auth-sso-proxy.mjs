import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';

const keyPath = process.env.ARNA_TEST_TLS_KEY;
const certPath = process.env.ARNA_TEST_TLS_CERT;
if (!keyPath || !certPath || !fs.existsSync(keyPath) || !fs.existsSync(certPath)) {
  throw new Error('ARNA_TEST_TLS_KEY and ARNA_TEST_TLS_CERT must reference generated test certificates.');
}

const apiHost = 'api.maalearna.com.et';
const port = Number(process.env.ARNA_TEST_TLS_PORT ?? 8443);

function targetFor(host) {
  const hostname = host.split(':')[0].toLowerCase();
  if (hostname === apiHost) return { port: 8000, api: true };
  if ([
    'app.maalearna.com.et',
    'admin.maalearna.com.et',
    'finance.maalearna.com.et',
    'portal.maalearna.com.et',
  ].includes(hostname)) return { port: 4180, api: false };
  return null;
}

function forward(req, res) {
  const host = String(req.headers.host ?? '');
  const target = targetFor(host);
  if (!target) {
    res.writeHead(421, { 'content-type': 'text/plain' });
    res.end('Unknown isolated ARNA test host');
    return;
  }

  const headers = { ...req.headers };
  headers.host = target.api ? host : '127.0.0.1:4180';
  headers['x-forwarded-proto'] = 'https';
  headers['x-forwarded-host'] = host;
  if (!target.api && headers.origin) headers.origin = 'http://127.0.0.1:4180';

  const upstream = http.request({
    hostname: '127.0.0.1',
    port: target.port,
    method: req.method,
    path: req.url,
    headers,
  }, (upstreamResponse) => {
    res.writeHead(upstreamResponse.statusCode ?? 502, upstreamResponse.headers);
    upstreamResponse.pipe(res);
  });

  upstream.on('error', (error) => {
    if (!res.headersSent) res.writeHead(502, { 'content-type': 'text/plain' });
    res.end('Isolated upstream unavailable: '+error.message);
  });
  req.pipe(upstream);
}

const server = https.createServer({
  key: fs.readFileSync(keyPath),
  cert: fs.readFileSync(certPath),
}, forward);

server.on('upgrade', (req, socket, head) => {
  const host = String(req.headers.host ?? '');
  const target = targetFor(host);
  if (!target || target.api) {
    socket.destroy();
    return;
  }

  const headers = { ...req.headers, host: '127.0.0.1:4180' };
  if (headers.origin) headers.origin = 'http://127.0.0.1:4180';
  const upstream = http.request({
    hostname: '127.0.0.1',
    port: target.port,
    method: req.method,
    path: req.url,
    headers,
  });

  upstream.on('upgrade', (response, upstreamSocket, upstreamHead) => {
    const statusLine = 'HTTP/1.1 '+response.statusCode+' '+response.statusMessage+'\r\n';
    const responseHeaders = Object.entries(response.headers)
      .flatMap(([name, value]) => (Array.isArray(value) ? value.map((item) => name+': '+item+'\r\n') : [name+': '+value+'\r\n']))
      .join('');
    socket.write(statusLine+responseHeaders+'\r\n');
    if (upstreamHead.length) socket.write(upstreamHead);
    if (head.length) upstreamSocket.write(head);
    upstreamSocket.pipe(socket);
    socket.pipe(upstreamSocket);
  });
  upstream.on('error', () => socket.destroy());
  upstream.end();
});

server.listen(port, '0.0.0.0', () => {
  process.stdout.write('Isolated ARNA HTTPS proxy listening on '+port+'.\n');
});
