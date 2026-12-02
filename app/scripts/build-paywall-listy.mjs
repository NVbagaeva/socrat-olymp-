#!/usr/bin/env node
/* scripts/build-paywall-listy.mjs — снимки листа учителя для окна тарифов
   в генераторе (components/generator/GenZamok.tsx, docs/registraciya.md).

   Запуск после pnpm build: pnpm build:paywall-listy

   Для каждого платного генератора профиля (все, кроме бесплатных
   BESPLATNO.generatorNomera, скрытых и тех, у кого нет страницы
   генератора) открывает собранный сайт с ключом проверок (полный доступ:
   пробная не тратится), нажимает «Сгенерировать», переключает лист на
   «Учитель» и снимает верх листа. Пишет:
     public/images/paywall/list-uchitelya-<номер хранения>.webp (720 px);
     src/content/paywallListy.ts — список снимков с размерами.

   Снимки — настоящий лист этого задания: числа случайные, поэтому после
   перезапуска картинки другие, это нормально. */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { APP, requireSrc } from './lib/load-ts.mjs';
import { RAZDELY, skryt } from '../src/content/struktura.js';

const OUT = path.join(APP, 'out');
const DIR = path.join(APP, 'public', 'images', 'paywall');
const MANIFEST = path.join(APP, 'src', 'content', 'paywallListy.ts');
const SHIRINA = 720;
/** Высота снимка при ширине SHIRINA: верх листа — шапка, «Повторяем», первые задачи. */
const VYSOTA = 1100;

if (!fs.existsSync(path.join(OUT, 'index.html'))) {
  console.error('Нет папки сборки out: сначала pnpm build');
  process.exit(1);
}
const { BESPLATNO } = requireSrc('lib/tarify/config.ts');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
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

const razdely = RAZDELY.filter(
  (r) =>
    !skryt(r.kod) &&
    !BESPLATNO.generatorNomera.includes(String(r.hranenie)) &&
    fs.existsSync(path.join(OUT, 'zadaniya', r.kod, 'generator', 'index.html')),
);

fs.mkdirSync(DIR, { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1280, height: 1100 },
  deviceScaleFactor: 2,
});
await ctx.addInitScript(() => {
  try {
    localStorage.setItem(
      'budetege:cookie-notice:v1',
      JSON.stringify({ seen: true, analytics: false }),
    );
    localStorage.setItem('budetege:onboarding:v1', JSON.stringify({ welcomeSeen: true }));
    localStorage.setItem('budetege:dostup:proverka', 'true');
  } catch {
    /* без хранилища */
  }
});

const gotovo = {};
const problemy = [];
for (const r of razdely) {
  const page = await ctx.newPage();
  const scope = String(r.hranenie);
  try {
    await page.goto(`${BASE}/zadaniya/${r.kod}/generator/`, { waitUntil: 'networkidle' });
    /* Вкладка генератора ещё заглушка (№15, 16, 19) — снимать нечего. */
    const go = page.locator('.gen-go').first();
    if (!(await go.isVisible({ timeout: 5000 }).catch(() => false))) {
      console.log(`№${scope} (${r.kod}): генератора ещё нет — пропуск`);
      continue;
    }
    await go.click({ timeout: 15000 });
    await page.locator('.gen-segm button', { hasText: 'Учитель' }).click({ timeout: 20000 });
    await page.waitForTimeout(1200);
    await page.evaluate(() => document.fonts.ready);
    const list = page.locator('.gen-paper').first();
    await list.waitFor({ timeout: 15000 });
    /* Снимок самого листа: плавающие панели и шапка не попадают. */
    const vesList = await list.screenshot({
      style:
        '.help-fab, .site-head, .gen-strip, .bottom-nav, .cookie-notice, [class*="sticky"] { visibility: hidden !important; }',
    });
    const { width: w0, height: h0 } = await sharp(vesList).metadata();
    const png = await sharp(vesList)
      .extract({
        left: 0,
        top: 0,
        width: w0,
        height: Math.min(h0, Math.round((w0 * VYSOTA) / SHIRINA)),
      })
      .toBuffer();
    const file = path.join(DIR, `list-uchitelya-${scope}.webp`);
    const { width, height } = await sharp(png)
      .resize({ width: SHIRINA })
      .webp({ quality: 78 })
      .toFile(file);
    gotovo[scope] = { w: width, h: height };
    console.log(
      `№${scope} (${r.kod}): ${width}×${height}, ${Math.round(fs.statSync(file).size / 1024)} КБ`,
    );
  } catch (e) {
    problemy.push(`№${scope} (${r.kod}): ${String(e).split('\n')[0]}`);
  } finally {
    await page.close();
  }
}
await browser.close();
server.close();

const stroki = Object.entries(gotovo)
  .sort(([a], [b]) => Number(a) - Number(b))
  .map(([k, v]) => `  '${k}': { w: ${v.w}, h: ${v.h} },`)
  .join('\n');
const tekst = fs
  .readFileSync(MANIFEST, 'utf8')
  .replace(
    /export const LISTY_UCHITELYA[^=]*= \{[\s\S]*?\};/,
    `export const LISTY_UCHITELYA: Readonly<Record<string, { w: number; h: number }>> = {\n${stroki}\n};`,
  );
fs.writeFileSync(MANIFEST, tekst);
console.log(`Снимков: ${Object.keys(gotovo).length}`);
if (problemy.length > 0) {
  console.error('Не снялись:\n  ' + problemy.join('\n  '));
  process.exit(1);
}
