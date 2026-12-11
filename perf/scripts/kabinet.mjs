// Замер экранов личного кабинета под троттлингом (как profile.mjs):
// CPU ×4, сеть 1,6 Мбит/с / RTT 150 мс, телефон 412×823.
//
//   node perf/scripts/kabinet.mjs <сайт> <api> <сценарии.json> [--only имя,имя]
//
// Сценарий: { "name", "user": "<uuid>", "path", "ready": "<css>" }. Вход —
// готовая сессия со стенда (<api>/__stand/session?id=…, perf/kabinet-stand),
// кладётся в localStorage до загрузки, как после настоящего входа.
//
// Для каждой страницы (медиана RUNS прогонов, по умолчанию 3):
//   fcp    — первое содержимое;
//   ready  — «данные на экране»: появился селектор ready (не скелетон);
//   js     — КБ скриптов по сети до ready;
//   api    — запросов к API до ready (без OPTIONS) и их КБ; preflight — OPTIONS;
//   waves  — последовательных волн запросов к API до ready: следующая волна
//            начинается, когда все запросы предыдущей уже закончились;
//   lt     — long tasks до ready: сумма мс и число.
// Плюс водопад первого прогона: каждый запрос к API — старт, конец, КБ.
// $ИМЯ в сценарии — из окружения (например, HW1 — id ДЗ со стенда).
// RUNS=1 WATERFALL=1 — печатать водопады. NAV=1 — после ready пройти по
// ссылкам сценария nav (переходы внутри кабинета) и посчитать запросы.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const [base, api, scenFile, ...rest] = process.argv.slice(2);
const onlyIdx = rest.indexOf('--only');
const only = onlyIdx === -1 ? null : rest[onlyIdx + 1].split(',');
const RUNS = Number(process.env.RUNS ?? 3);
const scenarios = JSON.parse(fs.readFileSync(scenFile, 'utf8').replace(/\$([A-Z0-9_]+)/g, (_, k) => process.env[k] ?? ''))
  .filter((s) => !only || only.includes(s.name));
const apiOrigin = new URL(api).origin;

const sessions = new Map();
async function sessionFor(id) {
  if (!sessions.has(id)) sessions.set(id, await (await fetch(`${api}/__stand/session?id=${id}`)).text());
  return sessions.get(id);
}

async function open(browser, sc) {
  const context = await browser.newContext({
    ignoreHTTPSErrors: true,
    viewport: { width: 412, height: 823 },
    deviceScaleFactor: 1.75,
    isMobile: true,
    hasTouch: true,
    userAgent:
      'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
  });
  const sess = await sessionFor(sc.user);
  await context.addInitScript(
    ([s, ready]) => {
      try {
        localStorage.setItem('budetege-auth', s);
        localStorage.setItem('budetege:cookie-notice:v1', JSON.stringify({ seen: true, analytics: false }));
        localStorage.setItem('budetege:onboarding:v1', JSON.stringify({ welcomeSeen: true }));
      } catch {}
      window.__lt = [];
      window.__ready = null;
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) window.__lt.push([e.startTime, e.duration]);
      }).observe({ type: 'longtask', buffered: true });
      const check = () => {
        if (window.__ready === null && document.querySelector(ready)) window.__ready = performance.now();
      };
      new MutationObserver(check).observe(document, { childList: true, subtree: true, characterData: true });
    },
    [sess, sc.ready],
  );
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  });
  const reqs = new Map();
  let t0 = null;
  cdp.on('Network.requestWillBeSent', (e) => {
    if (t0 === null) t0 = e.timestamp;
    reqs.set(e.requestId, { url: e.request.url, method: e.request.method, type: e.type, start: e.timestamp, end: null, bytes: 0 });
  });
  cdp.on('Network.loadingFinished', (e) => {
    const r = reqs.get(e.requestId);
    if (r) { r.end = e.timestamp; r.bytes = e.encodedDataLength; }
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
  return { context, page, reqs, t0: () => t0, errors };
}

function apiName(u) {
  const url = new URL(u);
  const p = url.pathname.replace('/rest/v1/', '').replace('/auth/v1/', 'auth/');
  return p + (url.search && !p.startsWith('rpc/') ? '?' + decodeURIComponent(url.search.slice(1)).slice(0, 60) : '');
}

function waves(list) {
  const sorted = [...list].sort((a, b) => a.start - b.start);
  let n = 0;
  let end = -Infinity;
  for (const r of sorted) {
    if (r.start >= end) { n += 1; end = r.end ?? r.start; } else end = Math.max(end, r.end ?? r.start);
  }
  return n;
}

const med = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

const browser = await chromium.launch();
const out = [];
for (const sc of scenarios) {
  const runs = [];
  let fall = null;
  for (let i = 0; i < RUNS; i++) {
    const s = await open(browser, sc);
    await s.page.goto(base + sc.path, { waitUntil: 'load', timeout: 120000 });
    await s.page.waitForFunction(() => window.__ready !== null, null, { timeout: 60000, polling: 100 }).catch(() => {});
    await s.page.waitForTimeout(1500);
    const m = await s.page.evaluate(() => {
      const nav = performance.timeOrigin / 1000;
      const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0;
      return { fcp, ready: window.__ready, lt: window.__lt, origin: nav };
    });
    const t0 = s.t0();
    const readyAt = m.ready === null ? Infinity : t0 + m.ready / 1000; // CDP-секунды (приближённо: старт навигации)
    const all = [...s.reqs.values()].map((r) => ({ ...r, s: (r.start - t0) * 1000, e: r.end === null ? null : (r.end - t0) * 1000 }));
    const before = all.filter((r) => r.start <= readyAt);
    const apiReq = before.filter((r) => r.url.startsWith(apiOrigin));
    const apiMain = apiReq.filter((r) => r.method !== 'OPTIONS' && r.type !== 'Preflight');
    const ltBefore = m.lt.filter(([t]) => m.ready === null || t < m.ready);
    runs.push({
      fcp: m.fcp,
      ready: m.ready ?? NaN,
      js: before.filter((r) => r.type === 'Script').reduce((a, r) => a + r.bytes, 0) / 1024,
      api: apiMain.length,
      apiKb: apiMain.reduce((a, r) => a + r.bytes, 0) / 1024,
      preflight: apiReq.length - apiMain.length,
      waves: waves(apiMain.map((r) => ({ start: r.s, end: r.e }))),
      ltMs: ltBefore.reduce((a, [, d]) => a + d, 0),
      ltN: ltBefore.length,
      apiAll: all.filter((r) => r.url.startsWith(apiOrigin) && r.method !== 'OPTIONS' && r.type !== 'Preflight').length,
    });
    if (i === 0) {
      fall = all
        .filter((r) => r.url.startsWith(apiOrigin))
        .sort((a, b) => a.s - b.s)
        .map((r) => ({ m: r.method, n: apiName(r.url), s: Math.round(r.s), e: r.e === null ? null : Math.round(r.e), kb: +(r.bytes / 1024).toFixed(1) }));
      if (s.errors.length) console.error('errors:', sc.name, s.errors.slice(0, 3));
    }
    await s.context.close();
  }
  const r = {
    name: sc.name,
    fcp: Math.round(med(runs.map((x) => x.fcp))),
    ready: Math.round(med(runs.map((x) => x.ready))),
    jsKb: Math.round(med(runs.map((x) => x.js))),
    api: med(runs.map((x) => x.api)),
    apiKb: +med(runs.map((x) => x.apiKb)).toFixed(1),
    preflight: med(runs.map((x) => x.preflight)),
    waves: med(runs.map((x) => x.waves)),
    ltMs: Math.round(med(runs.map((x) => x.ltMs))),
    ltN: med(runs.map((x) => x.ltN)),
    apiTotal: med(runs.map((x) => x.apiAll)),
  };
  out.push({ ...r, waterfall: fall });
  console.log(JSON.stringify(r));
  if (process.env.WATERFALL === '1') {
    for (const w of fall) console.log(`   ${String(w.s).padStart(6)}–${String(w.e ?? '…').padStart(6)} ms ${w.m.padEnd(7)} ${String(w.kb).padStart(6)} КБ  ${w.n}`);
  }
}
if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(out, null, 1));
await browser.close();
