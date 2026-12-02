#!/usr/bin/env node
/* scripts/check-voronka.mjs — события воронки в браузере
   (src/lib/voronka/track.ts и otpravka.ts, docs/voronka-analitika.md).

   Запуск после сборки со входом (как для check-auth.mjs):
     NEXT_PUBLIC_AUTH_ENABLED=1 NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
     NEXT_PUBLIC_SUPABASE_ANON_KEY=mock-anon-key pnpm build
     node scripts/check-voronka.mjs

   Сервер событий — мок внутри Playwright: запросы к /rest/v1/rpc/track
   перехватываются и складываются в список. Проверяется:
     — без ключа проверок локальная сборка событий не шлёт вовсе;
     — первый визит по ссылке с метками: page_view с UTM, устройством и
       адресом страницы; cookie посетителя и первого касания поставлены;
     — переход на тарифы без перезагрузки: page_view и pricing_view,
       тот же посетитель, те же метки;
     — закрытый генератор: generator_open и paywall_shown с номером ЕГЭ;
     — открытый генератор: generator_open, после «Сгенерировать» —
       generation_trial_used, вторая попытка — paywall_shown;
     — повторный визит с другой меткой первое касание не затирает;
       визит «с улицы», а потом по ссылке с меткой — метка записывается;
     — событие уходит и тем, кто нажал «Только необходимые», а счётчик
       Метрики при этом не загружается;
     — в событиях нет почты и нет полного адреса с параметрами. */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
import { APP } from './lib/load-ts.mjs';
import { nomerRazdela } from '../src/content/struktura.js';
import { kod } from './lib/adres.mjs';

const OUT = path.join(APP, 'out');
if (!fs.existsSync(path.join(OUT, 'index.html'))) {
  console.error('Нет папки сборки out: сначала pnpm build');
  process.exit(1);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.txt': 'text/plain',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};
const server = http.createServer((req, res) => {
  let file = path.join(OUT, decodeURIComponent(req.url.split('?')[0]));
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    file = path.join(file, 'index.html');
  }
  if (!fs.existsSync(file)) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const BASE = 'http://127.0.0.1:' + server.address().port;

let checks = 0;
const errors = [];
function check(ok, text) {
  checks += 1;
  if (!ok) errors.push(text);
}

const browser = await chromium.launch();

/** Посетитель со своим браузером: события складываются в `sobytiya`. */
async function posetitel({ klyuch = true, width = 1280 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const sobytiya = [];
  const metrika = [];
  await ctx.route('**/rest/v1/rpc/track', async (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') {
      await route.fulfill({
        status: 204,
        headers: {
          'access-control-allow-origin': '*',
          'access-control-allow-headers': '*',
          'access-control-allow-methods': 'POST, OPTIONS',
        },
      });
      return;
    }
    sobytiya.push({ ...JSON.parse(req.postData() ?? '{}'), _auth: req.headers().authorization });
    await route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } });
  });
  await ctx.route('**/mc.yandex.ru/**', async (route) => {
    metrika.push(route.request().url());
    await route.abort();
  });
  await ctx.addInitScript((vkl) => {
    try {
      localStorage.setItem(
        'budetege:cookie-notice:v1',
        JSON.stringify({ seen: true, analytics: false }),
      );
      localStorage.setItem('budetege:onboarding:v1', JSON.stringify({ welcomeSeen: true }));
      if (vkl) localStorage.setItem('budetege:voronka:proverka', '1');
    } catch {
      /* без хранилища */
    }
  }, klyuch);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`ошибка на странице ${page.url()}: ${e}`));
  const zhdat = async (event, skolko = 1) => {
    for (let i = 0; i < 50; i++) {
      if (sobytiya.filter((s) => s.p_event === event).length >= skolko) return true;
      await page.waitForTimeout(100);
    }
    return false;
  };
  const cookie = async (imya) => {
    const c = (await ctx.cookies(BASE)).find((x) => x.name === imya);
    return c === undefined ? null : decodeURIComponent(c.value);
  };
  return { ctx, page, sobytiya, metrika, zhdat, cookie };
}

/* ── Без ключа проверок локальная сборка молчит ───────────────── */
{
  const { ctx, page, sobytiya } = await posetitel({ klyuch: false });
  await page.goto(`${BASE}/?utm_source=telegram`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  check(sobytiya.length === 0, 'без ключа проверок локальная сборка шлёт события');
  await ctx.close();
}

/* ── Первый визит с метками, тарифы, генераторы ───────────────── */
{
  const { ctx, page, sobytiya, metrika, zhdat, cookie } = await posetitel();
  await page.goto(
    `${BASE}/?utm_source=telegram&utm_medium=channel&utm_campaign=2026-12-15-start&utm_content=knopka-1`,
    { waitUntil: 'networkidle' },
  );
  check(await zhdat('page_view'), 'первый визит: нет page_view');
  const pv = sobytiya.find((s) => s.p_event === 'page_view');
  check(/^[a-z0-9]{20}$/.test(pv?.p_anon ?? ''), `anon_id не тот: ${pv?.p_anon}`);
  check(
    pv?.p_utm?.source === 'telegram' &&
      pv?.p_utm?.medium === 'channel' &&
      pv?.p_utm?.campaign === '2026-12-15-start' &&
      pv?.p_utm?.content === 'knopka-1',
    `метки не доехали: ${JSON.stringify(pv?.p_utm)}`,
  );
  check(pv?.p_device === 'desktop', `устройство: ${pv?.p_device}`);
  check(pv?.p_url === '/', `адрес страницы с параметрами: ${pv?.p_url}`);
  check(pv?._auth === 'Bearer mock-anon-key' || /^Bearer \S+$/.test(pv?._auth ?? ''), 'нет ключа');
  check((await cookie('bn_aid')) === pv?.p_anon, 'cookie посетителя не поставлена');
  const ft = JSON.parse((await cookie('bn_ft')) ?? '{}');
  check(ft.source === 'telegram' && ft.campaign === '2026-12-15-start', 'cookie первого касания');
  const srok = (await ctx.cookies(BASE)).find((c) => c.name === 'bn_ft')?.expires ?? 0;
  const dney = (srok - Date.now() / 1000) / 86400;
  check(dney > 89 && dney < 91, `первое касание живёт не 90 дней: ${dney.toFixed(1)}`);
  check(metrika.length === 0, '«Только необходимые», а Метрика загрузилась');

  /* Переход без перезагрузки. */
  await page.locator('a[href="/tarify/"]').first().click();
  await page.waitForURL('**/tarify/');
  check(await zhdat('pricing_view'), 'тарифы: нет pricing_view');
  check(await zhdat('page_view', 2), 'тарифы: нет второго page_view');
  const pr = sobytiya.find((s) => s.p_event === 'pricing_view');
  check(pr?.p_anon === pv?.p_anon, 'тарифы: другой посетитель');
  check(pr?.p_utm?.source === 'telegram' && pr?.p_url === '/tarify/', 'тарифы: метка или адрес');

  /* Закрытый генератор. */
  await page.goto(`${BASE}/zadaniya/${kod('13')}/generator/`, { waitUntil: 'networkidle' });
  check(await zhdat('paywall_shown'), 'закрытый генератор: нет paywall_shown');
  const pw = sobytiya.find((s) => s.p_event === 'paywall_shown');
  const ege13 = String(nomerRazdela(13));
  check(
    pw?.p_props?.nomer === ege13 && pw?.p_props?.vid === 'zakryt',
    `закрытый генератор: ${JSON.stringify(pw?.p_props)}, ждали номер ${ege13}`,
  );
  check(
    sobytiya.some((s) => s.p_event === 'generator_open' && s.p_props?.nomer === ege13),
    'закрытый генератор: нет generator_open',
  );

  /* Открытый генератор: пробная генерация и окно после неё. */
  await page.goto(`${BASE}/zadaniya/${kod('1')}/generator/`, { waitUntil: 'networkidle' });
  check(
    await page
      .waitForFunction(() => document.querySelector('section.gen') !== null, null, {
        timeout: 8000,
      })
      .then(
        () => true,
        () => false,
      ),
    'открытый генератор не показан',
  );
  check(
    sobytiya.some((s) => s.p_event === 'generator_open' && s.p_props?.nomer === '1'),
    'открытый генератор: нет generator_open',
  );
  const knopka = page
    .locator('[data-testid="gen-generate"], .gen__go, button:has-text("Сгенерировать")')
    .first();
  await knopka.click();
  check(await zhdat('generation_trial_used'), 'нет generation_trial_used');
  const tu = sobytiya.find((s) => s.p_event === 'generation_trial_used');
  check(tu?.p_props?.nomer === '1', `пробная генерация: ${JSON.stringify(tu?.p_props)}`);
  await page.waitForTimeout(1500);
  const bylo = sobytiya.filter((s) => s.p_event === 'paywall_shown').length;
  await page
    .locator(
      'button:has-text("Новые задачи"), button:has-text("Перегенерировать"), button:has-text("Сгенерировать")',
    )
    .first()
    .click();
  check(await zhdat('paywall_shown', bylo + 1), 'вторая генерация: нет paywall_shown');
  const pw2 = sobytiya.filter((s) => s.p_event === 'paywall_shown').at(-1);
  check(
    pw2?.p_props?.nomer === '1' && pw2?.p_props?.vid === 'probnaya',
    `вторая генерация: ${JSON.stringify(pw2?.p_props)}`,
  );

  /* Повторный визит с другой меткой первое касание не затирает. */
  await page.goto(`${BASE}/?utm_source=email&utm_campaign=3`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  check(sobytiya.at(-1)?.p_utm?.source === 'telegram', 'первое касание затёрто новой меткой');

  /* Ни почты, ни параметров адреса в событиях. */
  const vse = JSON.stringify(sobytiya.map(({ _auth, ...s }) => s));
  check(
    !vse.includes('@') && !vse.includes('utm_source='),
    'в событиях почта или параметры адреса',
  );
  check(
    sobytiya.every((s) =>
      [
        'page_view',
        'pricing_view',
        'generator_open',
        'generation_trial_used',
        'paywall_shown',
      ].includes(s.p_event),
    ),
    'лишние события',
  );
  await ctx.close();
}

/* ── «С улицы», потом по ссылке с меткой; телефон ─────────────── */
{
  const { ctx, page, sobytiya, zhdat } = await posetitel({ width: 390 });
  await page.goto(`${BASE}/tarify/`, { waitUntil: 'networkidle' });
  check(await zhdat('pricing_view'), 'телефон: нет pricing_view на прямом заходе');
  check(sobytiya[0]?.p_device === 'mobile', `телефон: устройство ${sobytiya[0]?.p_device}`);
  check(sobytiya[0]?.p_utm?.source === undefined, 'визит без метки получил метку');
  const n = sobytiya.length;
  await page.goto(`${BASE}/?utm_source=telegram&utm_campaign=post-2`, { waitUntil: 'networkidle' });
  check(await zhdat('page_view', 2), 'нет page_view второго визита');
  check(
    sobytiya.slice(n).every((s) => s.p_utm?.source === 'telegram'),
    'метка после визита «с улицы» не записалась',
  );
  await ctx.close();
}

await browser.close();
server.close();

if (errors.length > 0) {
  console.error(`События воронки: ${errors.length} из ${checks} проверок не прошли`);
  for (const e of errors) console.error('  — ' + e);
  process.exit(1);
}
console.log(`События воронки: ${checks} проверок прошли`);
