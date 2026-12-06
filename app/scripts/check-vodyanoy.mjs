#!/usr/bin/env node
/* scripts/check-vodyanoy.mjs — водяной знак бесплатных листов
   (lib/tarify/config.ts, VODYANOY) в браузере, на собранном сайте (out/).

     • Посетитель без подписки: в генераторе после «Сгенерировать» —
       плашка «Бесплатный лист печатается с водяным знаком…» со ссылкой
       на тарифы; на печатном листе — data-vodyanoy="1" на <html> и знак
       budetege.ru на каждой странице листа.
     • С полным доступом (ключ проверок budetege:dostup:proverka): плашки
       нет, лист чистый.
     • Обычные страницы сайта знака не получают. */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
import { APP } from './lib/load-ts.mjs';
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
async function posetitel({ proverka = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript((klyuch) => {
    try {
      localStorage.setItem(
        'budetege:cookie-notice:v1',
        JSON.stringify({ seen: true, analytics: false }),
      );
      localStorage.setItem('budetege:onboarding:v1', JSON.stringify({ welcomeSeen: true }));
      if (klyuch) localStorage.setItem('budetege:dostup:proverka', 'true');
    } catch {
      /* без хранилища */
    }
  }, proverka);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`ошибка на странице: ${e}`));
  return { ctx, page };
}

/** Собрать лист в генераторе №1 и вернуть адрес PDF ученика. */
async function sobrat(page) {
  await page.goto(`${BASE}/zadaniya/${kod('1')}/generator/`, { waitUntil: 'networkidle' });
  const go = page.locator('.gen-strip .gen-go');
  await go.waitFor();
  await go.click();
  await page.waitForSelector('.gen-paper.is-live .gen-task', { timeout: 60000 });
  const href = await page.locator('.gen-pv__pdf').first().getAttribute('href');
  return href === null ? null : new URL(href, BASE).href;
}

/** Знак на листе: атрибут на <html> и текст псевдоэлемента страницы. */
async function znakNaListe(page, adres) {
  await page.goto(adres, { waitUntil: 'networkidle' });
  await page.waitForSelector('.sheet-page', { timeout: 60000 });
  /* Доступ проверяется после загрузки: даём ему кадр-другой. */
  await page.waitForTimeout(500);
  return page.evaluate(() => ({
    attr: document.documentElement.dataset.vodyanoy ?? null,
    stranic: document.querySelectorAll('.sheet-page').length,
    znak: getComputedStyle(document.querySelector('.sheet-page'), '::after').content,
  }));
}

/* ── Без подписки ─────────────────────────────────────────────── */
{
  const { ctx, page } = await posetitel();
  const pdf = await sobrat(page);
  const plashka = page.locator('.gen-pv .vodyanoy-plashka');
  check((await plashka.count()) === 1, 'генератор без подписки: нет плашки водяного знака');
  if ((await plashka.count()) === 1) {
    const tekst = await plashka.innerText();
    check(tekst.includes('водяным знаком'), `плашка: «${tekst}»`);
    const ssylka = await plashka.locator('a').getAttribute('href');
    check(ssylka === '/tarify/', `плашка ведёт на «${ssylka}», нужно /tarify/`);
  }
  check(pdf !== null, 'генератор: нет адреса PDF');
  if (pdf !== null) {
    const list = await znakNaListe(page, pdf);
    check(list.attr === '1', `лист без подписки: data-vodyanoy = ${list.attr}`);
    check(list.stranic > 0, 'лист без подписки: нет страниц .sheet-page');
    check(list.znak.includes('budetege.ru'), `лист без подписки: знак «${list.znak}»`);
  }
  /* Обычная страница — без атрибута. */
  await page.goto(`${BASE}/zadaniya/`, { waitUntil: 'networkidle' });
  const attr = await page.evaluate(() => document.documentElement.dataset.vodyanoy ?? null);
  check(attr === null, `банк заданий: data-vodyanoy = ${attr}`);
  await ctx.close();
}

/* ── С полным доступом ────────────────────────────────────────── */
{
  const { ctx, page } = await posetitel({ proverka: true });
  const pdf = await sobrat(page);
  check(
    (await page.locator('.vodyanoy-plashka').count()) === 0,
    'генератор с полным доступом: плашка водяного знака видна',
  );
  if (pdf !== null) {
    const list = await znakNaListe(page, pdf);
    check(list.attr === null, `лист с полным доступом: data-vodyanoy = ${list.attr}`);
    check(!list.znak.includes('budetege.ru'), `лист с полным доступом: знак «${list.znak}»`);
  }
  await ctx.close();
}

await browser.close();
server.close();

if (errors.length > 0) {
  console.error(`Водяной знак: ${errors.length} проблем(ы) из ${checks} проверок:`);
  for (const e of errors) console.error('  — ' + e);
  process.exit(1);
}
console.log(`Водяной знак: ${checks} проверок, всё в порядке.`);
