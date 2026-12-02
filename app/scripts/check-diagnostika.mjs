#!/usr/bin/env node
/* scripts/check-diagnostika.mjs — страница /diagnostika/ (pnpm test:diagnostika).

   Запуск после pnpm build (или --base http://localhost:3000). Проверяется:
   отчёт собирается целиком (устройство, возможности, WebGL, тестовый куб,
   модули сайта, экспорт, кадры), рисование на тестовом холсте попадает в
   отчёт, «Проверить лимит WebGL» отвечает, «Скопировать отчёт» кладёт текст
   в буфер обмена, в модулях сайта нет ошибок загрузки. */
import path from 'node:path';
import { chromium } from 'playwright';
import { APP } from './lib/load-ts.mjs';
import { bezBanneraCookie } from './lib/cookie-notice.mjs';
import { serve } from './lab/server.mjs';

const arg = (name, def) => {
  const i = process.argv.indexOf('--' + name);
  return i > 0 ? process.argv[i + 1] : def;
};
let base = arg('base', '');
let close = () => {};
if (!base) ({ base, close } = await serve(path.resolve(arg('out', path.join(APP, 'out')))));

const browser = bezBanneraCookie(await chromium.launch());
const fails = [];
let passed = 0;
const ok = (cond, what) => {
  if (cond) passed++;
  else {
    fails.push(what);
    console.log('  ✗ ' + what);
  }
};
const context = await browser.newContext({ viewport: { width: 1100, height: 900 } });
await context.grantPermissions(['clipboard-read', 'clipboard-write']);
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`${base}/diagnostika/`);
const h2 = (t) => page.waitForFunction((t) => [...document.querySelectorAll('.diag__section h2')].some((h) => h.textContent === t), t, { timeout: 60000 }).then(() => true, () => false);
ok(await h2('Кадры'), 'отчёт собирается до конца');
const raw = () => page.locator('.diag__raw pre').textContent();
let text = await raw();
for (const s of ['## Устройство', 'devicePixelRatio', '## Возможности JavaScript и CSS', 'просмотр назад', '## WebGL', 'MAX_TEXTURE_SIZE', '## Тестовый рендер', '## Модули сайта', '## Экспорт картинки', '## Ошибки страницы']) ok(text.includes(s), `в отчёте есть «${s}»`);
ok(!/ОШИБКА/.test(text.split('## Модули сайта')[1]?.split('##')[0] ?? 'ОШИБКА'), 'модули чертежей и доски загружаются без ошибок');
const c = await page.locator('.diag-ink').boundingBox();
await page.mouse.move(c.x + 20, c.y + 20);
await page.mouse.down();
for (let i = 1; i <= 15; i++) await page.mouse.move(c.x + 20 + i * 20, c.y + 20 + i * 6);
await page.mouse.up();
ok(await h2('Рисование на тестовом холсте'), 'рисование на тестовом холсте попадает в отчёт');
text = await raw();
ok(/Событий pointermove: [1-9]/.test(text) && /Задержка «точка → кадр»: медиана/.test(text), 'есть число событий и задержка «точка → кадр»');
await page.getByRole('button', { name: 'Проверить лимит WebGL' }).click();
ok(await h2('Лимит WebGL-контекстов'), 'лимит WebGL-контекстов проверяется');
await page.getByRole('button', { name: 'Скопировать отчёт' }).click();
ok(await page.locator('.diag__done').waitFor({ timeout: 5000 }).then(() => true, () => false), 'после «Скопировать отчёт» — подтверждение');
const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
ok(clip.startsWith('Отчёт диагностики budetege.ru') && clip.includes('## Лимит WebGL-контекстов'), 'в буфере обмена — полный отчёт');
ok(errors.length === 0, 'нет ошибок страницы: ' + errors.slice(0, 2).join(' | '));
await browser.close();
close();
console.log(fails.length ? `\nПроблем: ${fails.length}\n` + fails.map((f) => ' — ' + f).join('\n') : `\nДиагностика: все проверки пройдены (${passed}).`);
process.exit(fails.length ? 1 : 0);
