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
// Пауза между линиями не должна занижать частоту кадров: считаются только кадры, пока палец на экране
await page.waitForTimeout(2000);
await page.mouse.move(c.x + 20, c.y + 120);
await page.mouse.down();
for (let i = 1; i <= 30; i++) {
  await page.mouse.move(c.x + 20 + i * 10, c.y + 120 + i * 3);
  await page.waitForTimeout(16);
}
await page.mouse.up();
await page.waitForTimeout(300);
text = await raw();
const fps = Number(/Кадров в секунду при рисовании \(пока палец или перо на экране\): ([\d.]+)/.exec(text)?.[1] ?? 0);
ok(fps > 20, `частота кадров считается без пауз между линиями (получилось ${fps})`);
ok(/Время рисования: [\d.]+ с из [\d.]+ с/.test(text), 'в отчёте — время рисования отдельно от паузы');
await page.getByRole('button', { name: 'Проверить лимит WebGL' }).click();
ok(await h2('Лимит WebGL-контекстов'), 'лимит WebGL-контекстов проверяется');
await page.getByRole('button', { name: 'Скопировать отчёт' }).click();
ok(await page.locator('.diag__done').waitFor({ timeout: 5000 }).then(() => true, () => false), 'после «Скопировать отчёт» — подтверждение');
const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
ok(clip.startsWith('Отчёт диагностики budetege.ru') && clip.includes('## Лимит WebGL-контекстов'), 'в буфере обмена — полный отчёт');
ok(errors.length === 0, 'нет ошибок страницы: ' + errors.slice(0, 2).join(' | '));
// iPhone и iPad с «Версией для компьютера» называют себя Mac — различаем по экрану
for (const [w, h, want] of [[390, 844, 'iPhone, iOS'], [820, 1180, 'iPad, iPadOS']]) {
  const ctx = await browser.newContext({
    viewport: { width: w, height: h },
    screen: { width: w, height: h },
    hasTouch: true,
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15',
  });
  await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => 5 }));
  const p2 = await ctx.newPage();
  await p2.goto(`${base}/diagnostika/`);
  // Отчёт собирается после загрузки страницы: в готовом HTML он пустой — ждём строку про iOS
  await p2.waitForFunction(() => /Версия iOS \/ iPadOS/.test(document.querySelector('.diag__raw pre')?.textContent ?? ''), null, { timeout: 60000 });
  const t = await p2.locator('.diag__raw pre').textContent();
  ok(t.includes(`${want} (Safari 18.2, включена «Версия для компьютера»)`), `${want.split(',')[0]} в режиме «Версия для компьютера» определяется верно`);
  await ctx.close();
}
await browser.close();
close();
console.log(fails.length ? `\nПроблем: ${fails.length}\n` + fails.map((f) => ' — ' + f).join('\n') : `\nДиагностика: все проверки пройдены (${passed}).`);
process.exit(fails.length ? 1 : 0);
