#!/usr/bin/env node
/* scripts/check-first-load.mjs — страница темы быстро «оживает» на слабой сети.

   Запуск: pnpm build && pnpm test:first-load

   1. Бюджет первой загрузки (по собранному сайту, без браузера): HTML и
      скрипты страниц тем №12 не вырастают выше порога, а тяжёлое
      (KaTeX, движок задач) в первую загрузку не попадает. На слабой LTE
      (1,5 Мбит/с ≈ 187 КБ/с) каждые 190 КБ — секунда до «оживания».
   2. Нажатие на вкладку до загрузки кода не теряется (Chromium): скрипты
      задерживаются, тап по «Опорным задачам» сразу подсвечивает вкладку и
      показывает ожидание, а когда страница ожила — вкладка открывается
      сама, повторно жать не нужно. */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import { chromium } from 'playwright';
import { APP } from './lib/load-ts.mjs';
import { welcomeSeen } from './lib/onboarding.mjs';
import { bezBanneraCookieVsyudu } from './lib/cookie-notice.mjs';

/* Баннер cookie в этой проверке не нужен: он перекрывает кнопки снизу. */
bezBanneraCookieVsyudu(chromium);

const OUT = path.join(APP, 'out');
if (!fs.existsSync(path.join(OUT, 'index.html'))) {
  console.error('Нет сборки app/out: сначала pnpm build');
  process.exit(1);
}
const failures = [];
let checks = 0;
function check(ok, what) {
  checks += 1;
  if (!ok) {
    failures.push(what);
  }
}
const gz = (buf) => zlib.gzipSync(buf, { level: 6 }).length;
const kb = (n) => Math.round(n / 1024);

/* ── 1. Бюджет ─────────────────────────────────────────────── */
/* Порог — текущее значение с запасом ≈ 20%: выросло сильнее — разбираться. */
/* Скрипты — 205 КБ: в первую загрузку любой страницы входит карта ленивых
   чанков webpack, она растёт с каждым новым разделом сайта (№13: +66 байт
   при запасе ~270 байт). Код самих страниц №12 при этом не менялся.
   206 КБ: «← К карте» (+≈200 байт: сторож метки в NavigationGuard, место
   кнопки в строке вкладок и строчка ленивого куска в карте webpack; сама
   кнопка и код метки — отдельным куском, только пришедшим с карты) при
   запасе ~130 байт.
   207 КБ: main после картинок сюжетов (#473) стоит на самом пороге —
   сборка CI со входом даёт 206 КБ с лишним. Ветка №11/№5 (#475) в той же
   сборке на 28 байт тяжелее main (208 783 против 208 755 байт gz),
   код №11 в первую загрузку не попадает; остальное — перестановка
   модулей.
   Адреса разделов по коду (#478): href() переводит номер хранения в код
   раздела по таблице структуры, этот код лежит в общих кусках (layout
   и ещё два) — +0,47 КБ gz в сборке со входом; вместе с картинками
   сюжетов — 206,41 КБ.
   HTML «Линейной функции» — 62 КБ: адреса разделов по коду
   (/zadaniya/grafiki-funkciy/ вместо /zadaniya/12/, 262 ссылки на
   странице) добавили 0,47 КБ gz — 60,35 КБ при прежнем пороге 60.
   Уведомления (PR 3б): колокольчик и страница — отдельными кусками, в
   первую загрузку идут только их строки в карте webpack: +0,6 КБ gz в
   сборке со входом (210 880 → 211 483 байт), порог прежний. Статический
   импорт колокольчика в AuthLive (его LogoutItem — в меню каждой страницы)
   тянул тексты уведомлений в общий кусок: +2,8 КБ.
   208 КБ: после верхнего меню (#500), аватаров профиля (#481), web push
   (#503) и кабинета 4а (#509) сборка со входом — 212 011 байт gz, на
   43 байта выше прежнего порога (+528 байт к 211 483); в обычной сборке —
   206 КБ. Код страниц №12 не менялся, выросли общие куски кабинета и
   шапки. PR с этими слияниями падали в CI через раз — в зависимости
   от перестановки модулей.
   Тот же порог 208 КБ — этап 4б/4в кабинета (журнал и «В домашку» в общем тренажёре
   и опорных банка). Их код в первую загрузку не попадает — проверено по
   содержимому всех кусков страницы «Линейной функции»; рантайм webpack
   даже меньше (8 501 → 8 473 байт gz). Растут общие куски от
   перераскладки модулей: сборка без кнопки входа в шапке с флагами CI —
   main 211 600 байт, 4б+4в 211 942 (+342) при пороге 211 968; в CI
   сборка 4б уже вышла за порог.
   HTML «Линейной функции» — 63 КБ: баннер cookie теперь в HTML страницы,
   а не после гидрации (иначе на телефоне он становился LCP и тот ждал
   весь JS: −1,7…−2,3 с LCP, perf/REPORT.md), плюс скрипт в <head>,
   прячущий его ответившим, и вопрос об аналитике (Яндекс Метрика). Это
   ≈0,35 КБ gz; сборка со входом — 63 542 байта при прежнем пороге 63 488.
   Код Метрики в первую загрузку не входит — отдельный кусок по согласию
   (lib/metrika/zagruzka.ts): скрипты 212 704 байта, порог прежний.
   Пункт «Лаборатория» (#550) вывел сборку со входом за 208 КБ (213 095);
   адреса вариантов месяца и повышенных переехали в lib/paths.ts, и тексты
   этих разделов ушли из шапки: 211 128 байт, порог прежний.
   Декабрь 2026 (#601: ДЗ в кабинете, сезонный попугайчик): сборка со
   входом перешла 63 КБ — порог 64 КБ.
   209 КБ: раздел ОГЭ 2027 в шапке и бургере (пункт «ОГЭ», карточка ОГЭ
   с «Вариантами ОГЭ», значок-шапочка, ogeHref в lib/paths.ts) — +971 байт
   gz в сборке со входом без кнопки в шапке: main 212 320, ветка 213 291
   при пороге 212 992. Код страниц ОГЭ и №12 в первую загрузку не
   попадает — только строки меню и значок. */
const BUDGET = [
  { page: 'zadaniya/grafiki-funkciy/rational', htmlGz: 200 * 1024, scriptsGz: 209 * 1024 },
  { page: 'zadaniya/grafiki-funkciy/quadratic', htmlGz: 260 * 1024, scriptsGz: 209 * 1024 },
  { page: 'zadaniya/grafiki-funkciy/linear', htmlGz: 64 * 1024, scriptsGz: 209 * 1024 },
  /* «Как пользоваться сайтом»: мини-задача (KaTeX, тренажёр), демо
     генератора и окно со снимком — отдельными кусками, при появлении. */
  { page: 'kak-polzovatsya', htmlGz: 40 * 1024, scriptsGz: 208 * 1024 },
];
/* Признаки тяжёлого кода внутри скриптов первой загрузки. */
const HEAVY = [
  ['KaTeX', (text) => text.includes('KaTeX parse error')],
  /* Банк прототипов задач: в нём сотни вхождений идентификаторов наборов
     («12R.A» …); в мелких файлах это просто id навыков. */
  ['банк прототипов задач', (text) => (text.match(/12R\./g) ?? []).length >= 50],
];

for (const budget of BUDGET) {
  const html = fs.readFileSync(path.join(OUT, budget.page, 'index.html'), 'utf8');
  const htmlGz = gz(Buffer.from(html));
  /* polyfills — только для очень старых браузеров (noModule), их не качают. */
  const srcs = [
    ...new Set([...html.matchAll(/<script[^>]*\ssrc="([^"]+)"[^>]*>/g)].map((m) => m[1])),
  ].filter((src) => !src.includes('polyfills'));
  let scriptsGz = 0;
  const heavy = new Set();
  for (const src of srcs) {
    const file = path.join(OUT, decodeURIComponent(src.split('?')[0]));
    const buf = fs.readFileSync(file);
    scriptsGz += gz(buf);
    const text = buf.toString('utf8');
    for (const [name, isHeavy] of HEAVY) {
      if (isHeavy(text)) {
        heavy.add(name);
      }
    }
  }
  check(
    htmlGz <= budget.htmlGz,
    `${budget.page}: HTML ${kb(htmlGz)} КБ gz, порог ${kb(budget.htmlGz)} КБ`,
  );
  check(
    scriptsGz <= budget.scriptsGz,
    `${budget.page}: скрипты ${kb(scriptsGz)} КБ gz, порог ${kb(budget.scriptsGz)} КБ`,
  );
  check(
    heavy.size === 0,
    `${budget.page}: в первую загрузку попало тяжёлое: ${[...heavy].join(', ')}`,
  );
  console.log(
    `  ${budget.page.padEnd(24)} HTML ${String(kb(htmlGz)).padStart(4)} КБ gz | скрипты ${String(kb(scriptsGz)).padStart(4)} КБ gz`,
  );
}

/* ── 2. Тап до «оживания» ─────────────────────────────────── */
const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.txt': 'text/x-component',
  '.svg': 'image/svg+xml',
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

const browser = await chromium.launch({
  args: ['--no-sandbox'],
  ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
    : {}),
});
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
await welcomeSeen(context);
const page = await context.newPage();
/* Код страницы «едет по сети»: каждый скрипт задержан на 2,5 с. */
await page.route('**/_next/static/chunks/**', async (route) => {
  await new Promise((resolve) => setTimeout(resolve, 2500));
  await route.continue();
});
await page.goto(`${BASE}/zadaniya/grafiki-funkciy/rational/`, { waitUntil: 'commit' });
await page.waitForFunction(() => window.__tabTapInit === 1);
const tab = page.getByRole('tab', { name: /Опорные задачи/ });
await tab.tap();
const before = await page.evaluate(() => ({
  selected: document.querySelector('[role="tab"][aria-selected="true"]')?.textContent ?? '',
  busy: document.querySelector('[role="tab"][data-busy="true"]')?.textContent ?? '',
  pending: document.documentElement.hasAttribute('data-tabs-pending'),
  url: location.pathname,
}));
check(/Опорные задачи/.test(before.selected), 'до оживания: нажатая вкладка сразу выбрана');
check(/Опорные задачи/.test(before.busy), 'до оживания: на нажатой вкладке ожидание');
check(before.pending, 'до оживания: панель приглушена (метка на странице)');
check(before.url === '/zadaniya/grafiki-funkciy/rational/', 'до оживания: адрес ещё прежний');

/* Страница ожила — вкладка открывается сама, второго тапа не было. */
await page.waitForURL('**/opornye-zadachi/', { timeout: 30000 }).catch(() => {});
await page.waitForSelector('a.prep-card', { timeout: 30000 }).catch(() => {});
const after = await page.evaluate(() => ({
  url: location.pathname,
  cards: document.querySelectorAll('a.prep-card').length,
  busy: document.querySelectorAll('[data-busy="true"]').length,
  pending: document.documentElement.hasAttribute('data-tabs-pending'),
}));
check(
  after.url === '/zadaniya/grafiki-funkciy/rational/opornye-zadachi/',
  'после оживания: нажатие исполнилось, вкладка открыта сама',
);
check(after.cards > 0, 'после оживания: карточки навыков на экране');
check(after.busy === 0 && !after.pending, 'после оживания: ожидание снято');
await context.close();

/* Нажатие на вкладку, которая открывается на месте (теория): тоже не теряется. */
const context2 = await browser.newContext({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
await welcomeSeen(context2);
const page2 = await context2.newPage();
await page2.route('**/_next/static/chunks/**', async (route) => {
  await new Promise((resolve) => setTimeout(resolve, 2500));
  await route.continue();
});
await page2.goto(`${BASE}/zadaniya/grafiki-funkciy/rational/`, { waitUntil: 'commit' });
await page2.waitForFunction(() => window.__tabTapInit === 1);
await page2.getByRole('tab', { name: /Теория/ }).tap();
await page2.waitForFunction(
  () =>
    document.querySelector('[role="tab"][aria-selected="true"]')?.textContent?.includes('Теория') &&
    !document.documentElement.hasAttribute('data-tabs-pending'),
  undefined,
  { timeout: 30000 },
);
check(
  (await page2.locator('[role="tab"][data-busy="true"]').count()) === 0,
  'теория: после оживания ожидание снято, вкладка открыта',
);
await context2.close();

await browser.close();
server.close();

console.log('Проверок первой загрузки: ' + checks);
if (failures.length > 0) {
  console.error('Не прошло:\n - ' + failures.join('\n - '));
  process.exit(1);
}
console.log('Расхождений нет.');
