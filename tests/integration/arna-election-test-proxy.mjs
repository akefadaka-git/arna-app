import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';

const keyPath = process.env.ARNA_TEST_TLS_KEY;
const certPath = process.env.ARNA_TEST_TLS_CERT;
if (!keyPath || !certPath || !fs.existsSync(keyPath) || !fs.existsSync(certPath)) {
  throw new Error('ARNA_TEST_TLS_KEY and ARNA_TEST_TLS_CERT must reference generated test certificates.');
}

const port = Number(process.env.ARNA_TEST_TLS_PORT ?? 8443);
const apiHost = 'api.maalearna.com.et';

function targetFor(host, requestPath = '') {
  const hostname = host.split(':')[0].toLowerCase();
  if (hostname === apiHost) return { port: 8000, api: true };
  if (hostname === 'app.maalearna.com.et' && requestPath.startsWith('/__api/')) {
    return { port: 8000, api: true, stripPrefix: '/__api' };
  }
  if (hostname === 'app.maalearna.com.et') return { port: 4190, api: false };
  return null;
}

function forward(req, res) {
  const host = String(req.headers.host ?? '');
  const target = targetFor(host, req.url ?? '');
  if (!target) {
    res.writeHead(421, { 'content-type': 'text/plain' });
    res.end('Unknown isolated ARNA election test host');
    return;
  }

  const headers = { ...req.headers };
  if (target.stripPrefix && !headers.origin) headers.origin = 'https://'+host;
  headers.host = '127.0.0.1:'+target.port;
  headers['x-forwarded-proto'] = 'https';
  headers['x-forwarded-host'] = host;
  if (!target.api && headers.origin) headers.origin = 'http://127.0.0.1:'+target.port;

  const upstream = http.request({
    hostname: '127.0.0.1',
    port: target.port,
    method: req.method,
    path: target.stripPrefix ? req.url.replace(/^\/__api(?=\/|\?)/, '') : req.url,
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
  const target = targetFor(String(req.headers.host ?? ''), req.url ?? '');
  if (!target || target.api) {
    socket.destroy();
    return;
  }
  const headers = { ...req.headers, host: '127.0.0.1:'+target.port };
  if (headers.origin) headers.origin = 'http://127.0.0.1:'+target.port;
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
      .flatMap(([name, value]) => Array.isArray(value)
        ? value.map((item) => name+': '+item+'\r\n')
        : [name+': '+value+'\r\n'])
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
  process.stdout.write('Isolated ARNA election HTTPS proxy listening on '+port+'.\n');
});
