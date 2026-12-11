// Шлюз стенда: как Caddy на api.* — CORS, /rest/v1 → PostgREST,
// /auth/v1 → заглушка GoTrue (user, token refresh, logout).
import http from 'node:http';
import http2 from 'node:http2';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
const SECRET = 'stand-jwt-secret-stand-jwt-secret-0123456789';
const PORT = Number(process.env.GW_PORT ?? 4400);
const LOG = process.env.GW_LOG === '1';
const rows = execFileSync('psql', ['-h', '127.0.0.1', '-p', '55432', '-U', 'postgres', '-Atc',
  "select json_agg(json_build_object('id', id, 'email', email, 'meta', raw_user_meta_data, 'created_at', created_at)) from auth.users"], { encoding: 'utf8' });
const users = new Map(JSON.parse(rows).map((u) => [u.id, u]));
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
export function sign(claims) {
  const h = b64({ alg: 'HS256', typ: 'JWT' }), p = b64(claims);
  return `${h}.${p}.${crypto.createHmac('sha256', SECRET).update(`${h}.${p}`).digest('base64url')}`;
}
function verify(tok) {
  const [h, p, s] = (tok ?? '').split('.');
  if (!s || crypto.createHmac('sha256', SECRET).update(`${h}.${p}`).digest('base64url') !== s) return null;
  const c = JSON.parse(Buffer.from(p, 'base64url'));
  return c.exp * 1000 > Date.now() ? c : null;
}
const userJson = (u) => ({ id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email,
  email_confirmed_at: u.created_at, confirmed_at: u.created_at, user_metadata: u.meta ?? {}, app_metadata: { provider: 'email' },
  created_at: u.created_at, updated_at: u.created_at, is_anonymous: false, identities: [] });
export function session(id) {
  const u = users.get(id); const now = Math.floor(Date.now() / 1000);
  const access_token = sign({ sub: id, role: 'authenticated', aud: 'authenticated', email: u.email, exp: now + 3600, iat: now,
    user_metadata: u.meta, session_id: crypto.randomUUID() });
  return { access_token, token_type: 'bearer', expires_in: 3600, expires_at: now + 3600, refresh_token: 'r-' + id, user: userJson(u) };
}
const cors = (req, res) => {
  const o = req.headers.origin; if (!o) return;
  res.setHeader('Access-Control-Allow-Origin', o);
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Content-Location, X-Supabase-Api-Version');
};
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const body = (req) => new Promise((r) => { const b = []; req.on('data', (c) => b.push(c)); req.on('end', () => r(Buffer.concat(b))); });
const handler = async (req, res) => {
  const t0 = Date.now();
  const url = new URL(req.url, 'http://x');
  if (LOG) res.on('finish', () => console.log(req.method, url.pathname + url.search, res.statusCode, Date.now() - t0 + 'ms'));
  cors(req, res);
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Apikey, Content-Type, Accept, Accept-Profile, Content-Profile, Prefer, Range, X-Client-Info, X-Supabase-Api-Version, X-Retry-Count',
      'Access-Control-Max-Age': '3600' }).end(); return;
  }
  if (url.pathname === '/__stand/session') {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(session(url.searchParams.get('id')))); return;
  }
  if (url.pathname.startsWith('/auth/v1/')) {
    await delay(8); // GoTrue: проверка токена и чтение пользователя из базы
    const p = url.pathname.slice(8);
    res.setHeader('Content-Type', 'application/json');
    if (p === '/user') {
      const c = verify((req.headers.authorization ?? '').replace(/^Bearer /, ''));
      if (!c) { res.writeHead(401).end(JSON.stringify({ code: 401, msg: 'invalid JWT' })); return; }
      res.end(JSON.stringify(userJson(users.get(c.sub)))); return;
    }
    if (p === '/token') {
      const b = JSON.parse((await body(req)).toString() || '{}');
      const id = String(b.refresh_token ?? '').slice(2);
      if (!users.has(id)) { res.writeHead(400).end('{"error":"invalid_grant"}'); return; }
      res.end(JSON.stringify(session(id))); return;
    }
    if (p === '/logout') { res.writeHead(204).end(); return; }
    res.writeHead(404).end('{}'); return;
  }
  if (url.pathname.startsWith('/rest/v1/')) {
    const b = await body(req);
    const h = Object.fromEntries(Object.entries(req.headers).filter(([k]) => !k.startsWith(':'))); delete h.host; delete h.origin; delete h.connection;
    const up = http.request({ host: '127.0.0.1', port: 3000, method: req.method, path: url.pathname.slice(8) + url.search, headers: h }, (r) => {
      const hh = { ...r.headers }; delete hh['access-control-allow-origin']; delete hh.connection; delete hh['transfer-encoding']; delete hh['keep-alive'];
      res.writeHead(r.statusCode, hh); r.pipe(res);
    });
    up.end(b); return;
  }
  res.writeHead(404).end();
};
// HTTPS_KEY/HTTPS_CERT — HTTP/2 по TLS, как Caddy на проде.
const srv = process.env.HTTPS_KEY
  ? http2.createSecureServer({ key: fs.readFileSync(process.env.HTTPS_KEY), cert: fs.readFileSync(process.env.HTTPS_CERT), allowHTTP1: true }, handler)
  : http.createServer(handler);
srv.listen(PORT, () => console.log('gateway on', PORT, process.env.HTTPS_KEY ? 'h2' : 'http/1.1'));
