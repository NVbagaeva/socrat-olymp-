#!/usr/bin/env node
/* scripts/build-uchitelyu-snimki.mjs — снимки для /dlya-uchitelya/
   (docs/dlya-uchitelya.md): настоящие экраны и листы сайта.

   Запуск после pnpm build: pnpm build:uchitelyu-snimki

   Снимает с собранного сайта:
     list-uchenik  — лист ученика с клеткой для решения (код LID_KOD + .PB);
     list-uchitel  — лист учителя: таблица ответов;
     list-reshenie — лист учителя: пошаговое решение первой задачи;
     sobrat        — экран «Собрать вариант»;
     chertezh-3    — вращаемый чертёж задания №3 (стереометрия).
   Пишет public/images/uchitelyu/<имя>.webp (720 px по ширине) и
   src/content/uchitelyuSnimki.ts с размерами. */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { APP, requireSrc } from './lib/load-ts.mjs';
import { kod } from './lib/adres.mjs';

const OUT = path.join(APP, 'out');
const DIR = path.join(APP, 'public', 'images', 'uchitelyu');
const MANIFEST = path.join(APP, 'src', 'content', 'uchitelyuSnimki.ts');
const SHIRINA = 720;

if (!fs.existsSync(path.join(OUT, 'index.html'))) {
  console.error('Нет папки сборки out: сначала pnpm build');
  process.exit(1);
}
const { LID_KOD } = requireSrc('content/lidMagnit.ts');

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
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const BASE = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();

async function vkladka(width, height) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem(
        'budetege:cookie-notice:v1',
        JSON.stringify({ seen: true, analytics: false }),
      );
      localStorage.setItem('budetege:onboarding:v1', JSON.stringify({ welcomeSeen: true }));
    } catch {
      /* без хранилища */
    }
  });
  return { ctx, page: await ctx.newPage() };
}

/** Ждать текст на странице опросом: страницы печати зовут окно печати. */
async function zhdat(page, re, chto) {
  for (let i = 0; i < 120; i += 1) {
    if (re.test(await page.evaluate(() => document.body.innerText))) return;
    await page.waitForTimeout(500);
  }
  throw new Error(`не дождались: ${chto}`);
}

const SKRYT = '.help-fab, .help-fab *, .site-head, .bnav { visibility: hidden !important; }';

async function sohranit(imya, png) {
  const file = path.join(DIR, `${imya}.webp`);
  const info = await sharp(png).resize({ width: SHIRINA }).webp({ quality: 82 }).toFile(file);
  console.log(`  ${imya}: ${info.width}×${info.height}`);
  return { w: info.width, h: info.height };
}

fs.mkdirSync(DIR, { recursive: true });
const gotovo = {};

/* Листы: верх первой страницы — шапка и первые задания. */
for (const [imya, list, kodNabora, re] of [
  ['list-uchenik', 'uchenik', `${LID_KOD}.PB`, /Вариант\s1/],
  ['list-uchitel', 'uchitel', LID_KOD, /Лист учителя:\sответы\sи\sрешения/],
]) {
  const { ctx, page } = await vkladka(900, 1300);
  await page.goto(`${BASE}/variant/pechat/?list=${list}&kod=${kodNabora}`, {
    waitUntil: 'networkidle',
  });
  await zhdat(page, re, imya);
  await page.waitForTimeout(1500);
  const stranica = page.locator('.page, .sheet-page').first();
  const ramka = await stranica.boundingBox();
  if (ramka === null) throw new Error(`${imya}: нет страницы листа`);
  const png = await page.screenshot({
    clip: {
      x: ramka.x,
      y: ramka.y,
      width: ramka.width,
      height: Math.min(ramka.height, ramka.width * 0.9),
    },
    style: SKRYT,
  });
  gotovo[imya] = await sohranit(imya, png);
  /* У учителя ещё и вторая страница: пошаговое решение первой задачи. */
  if (list === 'uchitel') {
    const vtoraya = page.locator('.page, .sheet-page').nth(1);
    const r2 = await vtoraya.boundingBox();
    if (r2 === null) throw new Error('list-reshenie: нет второй страницы');
    const png2 = await page.screenshot({
      clip: { x: r2.x, y: r2.y, width: r2.width, height: Math.min(r2.height, r2.width * 0.62) },
      fullPage: true,
      style: SKRYT,
    });
    gotovo['list-reshenie'] = await sohranit('list-reshenie', png2);
  }
  await ctx.close();
}

/* «Собрать вариант»: экран настройки целиком в первом окне. */
{
  const { ctx, page } = await vkladka(1280, 900);
  await page.goto(`${BASE}/variant/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  const glavnoe = page.locator('main').first();
  const ramka = await glavnoe.boundingBox();
  if (ramka === null) throw new Error('sobrat: нет экрана');
  const png = await page.screenshot({
    clip: { x: ramka.x, y: ramka.y, width: ramka.width, height: Math.min(ramka.height, 760) },
    style: SKRYT,
  });
  gotovo.sobrat = await sohranit('sobrat', png);
  await ctx.close();
}

/* Вращаемый чертёж №3. */
{
  const { ctx, page } = await vkladka(1280, 900);
  await page.goto(`${BASE}/zadaniya/${kod('3')}/`, { waitUntil: 'networkidle' });
  const chertezh = page.locator('.vr >> visible=true').first();
  await chertezh.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  const png = await chertezh.screenshot({ style: SKRYT });
  gotovo['chertezh-3'] = await sohranit('chertezh-3', png);
  await ctx.close();
}

await browser.close();
server.close();

const stroki = Object.entries(gotovo)
  .map(([imya, r]) => `  '${imya}': { w: ${r.w}, h: ${r.h} },`)
  .join('\n');
fs.writeFileSync(
  MANIFEST,
  `/* Создано scripts/build-uchitelyu-snimki.mjs — не править руками. */

/** Снимки для /dlya-uchitelya/: public/images/uchitelyu/<имя>.webp. */
export const UCHITELYU_SNIMKI = {
${stroki}
} as const;
`,
);
console.log(`Записано: ${path.relative(APP, MANIFEST)}`);
