// Статический сервер для замеров: как хостинг — gzip, index.html в папках,
// годовой кеш для /_next/static, no-cache для HTML.
// node perf/scripts/serve.mjs <папка> <порт>
import http from 'node:http';
import http2 from 'node:http2';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
const root = path.resolve(process.argv[2] ?? 'app/out');
const port = Number(process.argv[3] ?? 4300);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.txt': 'text/plain' };
const cache = new Map();
const handler = (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = path.join(root, p);
  if (!f.startsWith(root)) { res.writeHead(403).end(); return; }
  try { if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); } catch { f = path.join(root, '404.html'); res.statusCode = 404; }
  if (!fs.existsSync(f)) { f = path.join(root, '404.html'); res.statusCode = 404; }
  const ext = path.extname(f);
  res.setHeader('Content-Type', types[ext] ?? 'application/octet-stream');
  res.setHeader('Cache-Control', p.startsWith('/_next/static/') ? 'max-age=31536000' : 'no-cache, must-revalidate');
  let body = fs.readFileSync(f);
  if (/gzip/.test(req.headers['accept-encoding'] ?? '') && /html|javascript|css|json|svg|plain/.test(res.getHeader('Content-Type'))) {
    const k = f; let z = cache.get(k); if (!z) { z = zlib.gzipSync(body, { level: 6 }); cache.set(k, z); }
    res.setHeader('Content-Encoding', 'gzip'); res.setHeader('Vary', 'Accept-Encoding'); body = z;
  }
  res.end(body);
};
// HTTPS_KEY/HTTPS_CERT заданы — HTTP/2 по TLS, как на хостинге; иначе HTTP/1.1.
const key = process.env.HTTPS_KEY;
const server = key
  ? http2.createSecureServer({ key: fs.readFileSync(key), cert: fs.readFileSync(process.env.HTTPS_CERT), allowHTTP1: true }, handler)
  : http.createServer(handler);
server.listen(port, () => console.log('serving', root, 'on', port, key ? 'h2' : 'http/1.1'));
