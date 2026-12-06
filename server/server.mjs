// Zero-dependency static server for the built SPA in dist/. Render web service entry point.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleApi } from './api.mjs';

const root = resolve(fileURLToPath(new URL('../dist', import.meta.url)));
const port = Number(process.env.PORT) || 10000;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.map': 'application/json' };

// architect-stack.md §6: sent on every response, including errors and /health.
const security = {
  'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
};

function send(res, status, headers = {}, body = '') {
  res.writeHead(status, { ...security, ...headers });
  res.end(body);
}

async function handle(req, res) {
  let path;
  try {
    path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  } catch {
    return send(res, 400, { 'content-type': 'text/plain; charset=utf-8' }, 'bad request');
  }
  if (path.includes('\0')) return send(res, 400, { 'content-type': 'text/plain; charset=utf-8' }, 'bad request');
  if (path === '/health') return send(res, 200, { 'content-type': 'application/json' }, '{"status":"ok"}');

  if (path.startsWith('/api/')) {
    res.writeHead = ((orig) => (status, headers) => orig.call(res, status, { ...security, ...headers }))(res.writeHead);
    return handleApi(req, res, path);
  }

  let file = normalize(join(root, path));
  // Must be root itself or inside root + separator; a sibling like dist-old must not pass.
  if (file !== root && !file.startsWith(root + sep)) return send(res, 403, { 'content-type': 'text/plain; charset=utf-8' }, 'forbidden');

  try { if ((await stat(file)).isDirectory()) file = join(file, 'index.html'); } catch { file = join(root, 'index.html'); }
  const body = await readFile(file);
  send(res, 200, {
    'content-type': types[extname(file)] || 'application/octet-stream',
    'cache-control': file.startsWith(join(root, 'assets') + sep) ? 'public, max-age=31536000, immutable' : 'no-cache',
  }, body);
}

createServer((req, res) => {
  handle(req, res).catch((err) => {
    console.error(err);
    if (!res.headersSent) send(res, 500, { 'content-type': 'text/plain; charset=utf-8' }, 'error');
    else res.end();
  });
}).listen(port, () => console.log(`funfinance listening on ${port}`));
