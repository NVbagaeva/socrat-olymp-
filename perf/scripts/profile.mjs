// Профиль страницы в Chromium через CDP: CPU ×4, сеть «слабый 4G»
// (1,6 Мбит/с, RTT 150 мс — как у Lighthouse mobile).
//
//   node perf/scripts/profile.mjs <база> <путь>... [--nav <откуда> <куда-селектор>]
//
// Первое открытие: FCP, LCP (и элемент), long tasks (сумма и блокировка
// > 50 мс до тихого окна), «оживание» — когда отработал код гидрации
// (первый длинный хвост скриптов стих на 2 с), DOM-узлы, WebGL-контексты.
// Переход: клик по ссылке внутри сайта → время до смены адреса и до
// появления нового <h1>/<main>, сколько байт пришло за переход.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const args = process.argv.slice(2);
const base = args.shift();
const navIdx = args.indexOf('--nav');
const paths = navIdx === -1 ? args : args.slice(0, navIdx);
const nav = navIdx === -1 ? null : { from: args[navIdx + 1], to: args[navIdx + 2] };
const RUNS = Number(process.env.RUNS ?? 3);

const COOKIE_SEEN = process.env.COOKIE_SEEN === '1';

async function session(browser) {
  const context = await browser.newContext({
    viewport: { width: 412, height: 823 },
    ignoreHTTPSErrors: true,
    deviceScaleFactor: 1.75,
    isMobile: true,
    hasTouch: true,
    userAgent:
      'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
  });
  if (COOKIE_SEEN) {
    await context.addInitScript(() => {
      try {
        localStorage.setItem('budetege:cookie-notice:v1', JSON.stringify({ seen: true, analytics: false }));
      } catch {}
    });
  }
  /* Окно «Впервые здесь?» закрывает экран целиком — как у вернувшегося. */
  await context.addInitScript(() => {
    try {
      localStorage.setItem('budetege:onboarding:v1', JSON.stringify({ welcomeSeen: true }));
    } catch {}
  });
  await context.addInitScript(() => {
    window.__lt = [];
    window.__lcp = null;
    window.__gl = 0;
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) window.__lt.push([e.startTime, e.duration]);
    }).observe({ type: 'longtask', buffered: true });
    new PerformanceObserver((l) => {
      const e = l.getEntries().at(-1);
      window.__lcp = {
        t: e.startTime,
        el: e.element ? e.element.tagName + '.' + (e.element.className?.baseVal ?? e.element.className) : '',
      };
    }).observe({ type: 'largest-contentful-paint', buffered: true });
    const gc = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...r) {
      if (/webgl/.test(t)) window.__gl += 1;
      return gc.call(this, t, ...r);
    };
  });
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
  let bytes = 0;
  cdp.on('Network.loadingFinished', (e) => (bytes += e.encodedDataLength));
  const errors = [];
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text().slice(0, 200));
  });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message.slice(0, 200)));
  return { context, page, cdp, getBytes: () => bytes, resetBytes: () => (bytes = 0), errors };
}

/** Ждать, пока long tasks не стихнут на `quiet` мс (не дольше `max`). */
async function tiho(page, quiet = 2500, max = 30000) {
  const t0 = Date.now();
  let last = -1;
  let since = Date.now();
  while (Date.now() - t0 < max) {
    const n = await page.evaluate(() => window.__lt.length);
    if (n !== last) {
      last = n;
      since = Date.now();
    } else if (Date.now() - since > quiet) return;
    await page.waitForTimeout(250);
  }
}

const med = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

const browser = await chromium.launch();
const out = [];
for (const p of paths) {
  const runs = [];
  for (let i = 0; i < RUNS; i++) {
    const s = await session(browser);
    const t0 = Date.now();
    await s.page.goto(base + p, { waitUntil: 'load', timeout: 120000 });
    const load = Date.now() - t0;
    await tiho(s.page);
    const m = await s.page.evaluate(() => {
      const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0;
      const lt = window.__lt;
      const sum = lt.reduce((a, [, d]) => a + d, 0);
      const block = lt.filter(([t]) => t > fcp).reduce((a, [, d]) => a + Math.max(0, d - 50), 0);
      const last = lt.length ? Math.max(...lt.map(([t, d]) => t + d)) : fcp;
      return {
        fcp,
        lcp: window.__lcp?.t ?? 0,
        lcpEl: window.__lcp?.el ?? '',
        ltSum: sum,
        ltN: lt.length,
        block,
        lastLongTask: last,
        dom: document.getElementsByTagName('*').length,
        webgl: window.__gl,
      };
    });
    runs.push({ ...m, load, bytes: s.getBytes(), errors: s.errors.length });
    if (i === 0 && s.errors.length) console.error('console:', p, s.errors.slice(0, 5));
    await s.context.close();
  }
  const r = {
    path: p,
    fcp: med(runs.map((x) => x.fcp)),
    lcp: med(runs.map((x) => x.lcp)),
    lcpEl: runs[0].lcpEl,
    load: med(runs.map((x) => x.load)),
    longTasksMs: med(runs.map((x) => x.ltSum)),
    blockingMs: med(runs.map((x) => x.block)),
    zhivaya: med(runs.map((x) => x.lastLongTask)),
    dom: runs[0].dom,
    webgl: runs[0].webgl,
    kb: Math.round(med(runs.map((x) => x.bytes)) / 1024),
    errors: runs[0].errors,
  };
  out.push(r);
  console.log(JSON.stringify(r));
}

if (nav) {
  const runs = [];
  for (let i = 0; i < RUNS; i++) {
    const s = await session(browser);
    await s.page.goto(base + nav.from, { waitUntil: 'load', timeout: 120000 });
    await tiho(s.page);
    const before = s.page.url();
    s.resetBytes();
    await s.page.evaluate(() => (window.__lt = []));
    const t0 = Date.now();
    await s.page.locator(nav.to).first().click();
    await s.page.waitForURL((u) => u.toString() !== before, { timeout: 60000 });
    const url = Date.now() - t0;
    await s.page.waitForFunction(() => document.readyState === 'complete');
    await tiho(s.page, 1500);
    const lt = await s.page.evaluate(() => window.__lt.reduce((a, [, d]) => a + d, 0));
    runs.push({ url, lt, bytes: s.getBytes(), to: s.page.url() });
    await s.context.close();
  }
  const r = {
    nav: `${nav.from} → ${runs[0].to.replace(base, '')}`,
    doSmenyAdresaMs: med(runs.map((x) => x.url)),
    longTasksMs: med(runs.map((x) => x.lt)),
    kb: Math.round(med(runs.map((x) => x.bytes)) / 1024),
  };
  console.log(JSON.stringify(r));
}
await browser.close();
