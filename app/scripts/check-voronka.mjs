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
     — платный генератор: generator_open, после «Сгенерировать» —
       generation_trial_used и generation_done, вторая попытка —
       paywall_shown, номер — ЕГЭ; бесплатный (№1) пробную не тратит, а
       generation_done пишет;
     — тренажёр гостя: неверный ответ события не даёт, верный —
       task_solved с номером ЕГЭ, один раз на задачу;
     — /admin/funnel/ у администратора: главная цепочка из ТЗ (визит,
       регистрация, первый результат, тарифы, начало оплаты, оплата,
       продление), подробные шаги, разбивка по источнику; телефон 360 без
       горизонтальной прокрутки страницы;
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
/* Папка для снимков /admin/funnel/: node scripts/check-voronka.mjs <папка>. */
const SNIMKI = process.argv[2] ?? null;
if (SNIMKI !== null) fs.mkdirSync(SNIMKI, { recursive: true });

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

  /* Платный генератор (№13 хранения): открыт, одна пробная генерация,
     вторая — окно тарифов. Номер в событиях — номер ЕГЭ. */
  const ege13 = String(nomerRazdela(13));
  await page.goto(`${BASE}/zadaniya/${kod('13')}/generator/`, { waitUntil: 'networkidle' });
  check(
    await page
      .waitForFunction(() => document.querySelector('section.gen') !== null, null, {
        timeout: 8000,
      })
      .then(
        () => true,
        () => false,
      ),
    'платный генератор не показан',
  );
  check(await zhdat('generator_open'), 'платный генератор: нет generator_open');
  check(
    sobytiya.some((s) => s.p_event === 'generator_open' && s.p_props?.nomer === ege13),
    `платный генератор: generator_open не с номером ${ege13}`,
  );
  await page.locator('.gen-go').first().click();
  check(await zhdat('generation_trial_used'), 'нет generation_trial_used');
  const tu = sobytiya.find((s) => s.p_event === 'generation_trial_used');
  check(tu?.p_props?.nomer === ege13, `пробная генерация: ${JSON.stringify(tu?.p_props)}`);
  check(await zhdat('generation_done'), 'нет generation_done');
  const gd = sobytiya.find((s) => s.p_event === 'generation_done');
  check(
    gd?.p_props?.nomer === ege13 && gd?.p_props?.probnaya === true,
    `generation_done: ${JSON.stringify(gd?.p_props)}`,
  );
  await page.waitForSelector('.gen-paper.is-live .gen-task', { timeout: 60000 });
  await page.locator('.gen-go').first().click();
  check(await zhdat('paywall_shown'), 'вторая генерация: нет paywall_shown');
  const pw = sobytiya.find((s) => s.p_event === 'paywall_shown');
  check(
    pw?.p_props?.nomer === ege13 && pw?.p_props?.vid === 'probnaya',
    `вторая генерация: ${JSON.stringify(pw?.p_props)}`,
  );

  /* Бесплатный генератор (№1): без счётчика — пробная не тратится. */
  const bylo = sobytiya.filter((s) => s.p_event === 'generation_trial_used').length;
  await page.goto(`${BASE}/zadaniya/${kod('1')}/generator/`, { waitUntil: 'networkidle' });
  await page.locator('.gen-go').first().click();
  await page.waitForSelector('.gen-paper.is-live .gen-task', { timeout: 60000 });
  check(
    sobytiya.filter((s) => s.p_event === 'generation_trial_used').length === bylo,
    'бесплатный генератор потратил пробную',
  );
  check(
    sobytiya.some((s) => s.p_event === 'generator_open' && s.p_props?.nomer === '1'),
    'бесплатный генератор: нет generator_open',
  );
  check(
    sobytiya.some((s) => s.p_event === 'generation_done' && s.p_props?.nomer === '1'),
    'бесплатный генератор: нет generation_done',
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
        'generation_done',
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

/* ── Тренажёр гостя: task_solved только за верный ответ ───────── */
{
  const { ctx, page, sobytiya, zhdat } = await posetitel({ width: 390 });
  await page.goto(`${BASE}/zadaniya/${kod('1')}/trenazher/`, { waitUntil: 'networkidle' });
  await page.locator('button.trn-rezhim').first().click();
  const pole = page.locator('input[inputmode], input[type="text"]').first();
  await pole.waitFor({ timeout: 15000 });
  await pole.fill('123456');
  await page.getByRole('button', { name: 'Проверить' }).click();
  await page.waitForTimeout(500);
  check(!sobytiya.some((s) => s.p_event === 'task_solved'), 'неверный ответ дал task_solved');
  await page.getByRole('button', { name: 'Решение' }).click();
  const tekst = await page.locator('main').innerText();
  const m = [...tekst.matchAll(/Ответ[:.]?\s*(-?\d+(?:[.,]\d+)?)/g)].at(-1);
  check(m !== undefined, 'в решении не нашёлся ответ');
  if (m !== undefined) {
    await pole.fill(m[1]);
    await page.getByRole('button', { name: 'Проверить' }).click();
    check(await zhdat('task_solved'), 'верный ответ: нет task_solved');
    const ts = sobytiya.find((s) => s.p_event === 'task_solved');
    check(ts?.p_props?.nomer === '1', `task_solved: ${JSON.stringify(ts?.p_props)}`);
    await page
      .getByRole('button', { name: 'Проверить' })
      .click()
      .catch(() => {});
    await page.waitForTimeout(400);
    check(
      sobytiya.filter((s) => s.p_event === 'task_solved').length === 1,
      'task_solved дважды за одну задачу',
    );
  }
  await ctx.close();
}

/* ── /admin/funnel/ у администратора ──────────────────────────── */
{
  const OTCHET = {
    s: '2026-12-01',
    po: '2026-12-07',
    shagi: {
      page_view: { lyudi: 1000, sobytiy: 4200 },
      signup_done: { lyudi: 80, sobytiy: 80 },
      pervyy_rezultat: { lyudi: 300, sobytiy: 300 },
      pricing_view: { lyudi: 150, sobytiy: 210 },
      checkout_start: { lyudi: 30, sobytiy: 34 },
      payment_success: { lyudi: 12, sobytiy: 12 },
      renewal: { lyudi: 2, sobytiy: 2 },
      generator_open: { lyudi: 400, sobytiy: 900 },
      generation_done: { lyudi: 260, sobytiy: 700 },
      task_solved: { lyudi: 90, sobytiy: 500 },
    },
    utm: [
      {
        utm_source: 'telegram',
        shagi: {
          page_view: 600,
          signup_done: 50,
          pervyy_rezultat: 200,
          payment_success: 9,
          renewal: 2,
        },
        oplat: 9,
        summa: 24810,
      },
      {
        utm_source: '',
        shagi: { page_view: 400, pervyy_rezultat: 100, payment_success: 3 },
        oplat: 3,
        summa: 6160,
      },
    ],
    nomera: [{ nomer: 'variant', otkryli: 200, probnaya: 150, pokazov: 90, lyudi: 70 }],
    oplat: 12,
    summa: 30970,
    prodleniy: 2,
  };
  for (const width of [1440, 360]) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    let zaprosov = 0;
    await ctx.route('http://127.0.0.1:54321/**', async (route) => {
      const req = route.request();
      const cors = {
        'access-control-allow-origin': '*',
        'access-control-allow-headers': '*',
        'access-control-allow-methods': 'GET, POST, PATCH, OPTIONS',
      };
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      if (req.url().includes('/rpc/admin_voronka')) {
        zaprosov += 1;
        return route.fulfill({
          status: 200,
          headers: cors,
          contentType: 'application/json',
          body: JSON.stringify(OTCHET),
        });
      }
      return route.fulfill({
        status: 200,
        headers: cors,
        contentType: 'application/json',
        body: '[]',
      });
    });
    await ctx.addInitScript(() => {
      localStorage.setItem(
        'budetege:cookie-notice:v1',
        JSON.stringify({ seen: true, analytics: false }),
      );
      localStorage.setItem('budetege:onboarding:v1', JSON.stringify({ welcomeSeen: true }));
      const user = {
        id: 'a0000000-0000-0000-0000-000000000001',
        email: 'admin@example.ru',
        user_metadata: { role: 'admin', name: 'Админ' },
      };
      localStorage.setItem(
        'budetege-auth',
        JSON.stringify({
          access_token: 'mock',
          refresh_token: 'mock',
          token_type: 'bearer',
          expires_in: 3600,
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          user,
        }),
      );
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`ошибка на /admin/funnel/: ${e}`));
    await page.goto(`${BASE}/admin/funnel/`, { waitUntil: 'networkidle' });
    const shagi = page.locator('[data-testid="voronka-shagi"] tbody tr');
    check(
      await shagi
        .first()
        .waitFor({ timeout: 10000 })
        .then(
          () => true,
          () => false,
        ),
      `воронка ${width}: таблица не показана`,
    );
    const eventy = await shagi.evaluateAll((rows) => rows.map((r) => r.getAttribute('data-event')));
    check(
      JSON.stringify(eventy) ===
        JSON.stringify([
          'page_view',
          'signup_done',
          'pervyy_rezultat',
          'pricing_view',
          'checkout_start',
          'payment_success',
          'renewal',
        ]),
      `воронка: шаги ${JSON.stringify(eventy)}`,
    );
    const rez = await page.locator('[data-event="pervyy_rezultat"]').first().innerText();
    check(/300/.test(rez) && /30\s?%/.test(rez), `первый результат: ${rez}`);
    const dengi = await page.locator('[data-testid="voronka-dengi"]').innerText();
    check(/продлений: 2/.test(dengi), `деньги: ${dengi}`);
    check(
      (await page.locator('[data-testid="voronka-podrobno"] tbody tr').count()) >= 8,
      'нет подробных шагов',
    );
    const utm = await page.locator('[data-testid="voronka-utm"]').innerText();
    check(
      /telegram/.test(utm) && /Первый результат/.test(utm) && /Продление/.test(utm),
      'разбивка по источнику',
    );
    check(zaprosov >= 1, 'отчёт не запрошен');
    const shire = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    check(!shire, `воронка ${width}: горизонтальная прокрутка страницы`);
    if (SNIMKI !== null)
      await page.screenshot({ path: path.join(SNIMKI, `voronka-${width}.png`), fullPage: true });
    await ctx.close();
  }
}

await browser.close();
server.close();

if (errors.length > 0) {
  console.error(`События воронки: ${errors.length} из ${checks} проверок не прошли`);
  for (const e of errors) console.error('  — ' + e);
  process.exit(1);
}
console.log(`События воронки: ${checks} проверок прошли`);
