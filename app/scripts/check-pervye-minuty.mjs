#!/usr/bin/env node
/* scripts/check-pervye-minuty.mjs — первые две минуты гостя на телефоне
   (docs/pervye-minuty.md).

   Запуск после сборки со входом (как test:auth):
     node scripts/check-pervye-minuty.mjs [папка-для-снимков]

   Регистрацию, мастер учителя и первую задачу ученика проверяет
   check-auth.mjs (там мок службы входа). Здесь — то, что видит гость
   без аккаунта, на ширинах 360, 390 и 430:
     — главная: кнопка первого экрана видна без прокрутки;
     — баннер cookie компактный: не выше 22% экрана, кнопки ≥ 40 px,
       в одну строку, ссылка на политику на месте;
     — «Собрать вариант»: после «Сформировать» экран сам прокручен к
       листу, над листом «Что дальше» — не больше двух действий, одно
       из них — регистрация с возвратом на /variant/;
     — второй лист «Что дальше» не показывает;
     — нигде нет горизонтальной прокрутки. */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
import { APP } from './lib/load-ts.mjs';
import { COOKIE_NOTICE_KEY, DOSTUP_PROVERKA_KEY, ONBOARDING_KEY } from './lib/cookie-notice.mjs';

const OUT = path.join(APP, 'out');
if (!fs.existsSync(path.join(OUT, 'index.html'))) {
  console.error('Нет папки сборки out: сначала pnpm build');
  process.exit(1);
}
const SHOTS = process.argv[2] ? path.resolve(process.argv[2]) : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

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
  '.pdf': 'application/pdf',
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

let checks = 0;
const errors = [];
function check(ok, text) {
  checks += 1;
  if (!ok) errors.push(text);
}

const VYSOTA = { 360: 740, 390: 844, 430: 932 };
const browser = await chromium.launch();

async function shot(page, name) {
  if (SHOTS === null) return;
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}

async function noHorizontalScroll(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}

/** Телефон гостя. С баннером — первый визит; без — баннер уже прочитан. */
async function phone(width, { banner }) {
  const context = await browser.newContext({
    viewport: { width, height: VYSOTA[width] },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  });
  /* Служба входа в этой проверке не поднята: гость без сессии. */
  await context.route(/127\.0\.0\.1:54321/, (route) => route.abort());
  await context.addInitScript(
    ([cookieKey, onboardingKey, dostupKey, banner]) => {
      try {
        if (!banner) {
          window.localStorage.setItem(cookieKey, JSON.stringify({ seen: true, analytics: false }));
        }
        window.localStorage.setItem(onboardingKey, JSON.stringify({ welcomeSeen: true }));
        window.localStorage.setItem(dostupKey, 'true');
      } catch {
        /* about:blank */
      }
    },
    [COOKIE_NOTICE_KEY, ONBOARDING_KEY, DOSTUP_PROVERKA_KEY, banner],
  );
  const page = await context.newPage();
  return { context, page };
}

for (const width of [360, 390, 430]) {
  /* Главная, первый визит: кнопка первого экрана и баннер cookie. */
  {
    const { context, page } = await phone(width, { banner: true });
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.cookie-notice');
    const m = await page.evaluate(() => {
      const r = (el) => el?.getBoundingClientRect() ?? null;
      const banner = r(document.querySelector('.cookie-notice'));
      const knopki = [
        ...document.querySelectorAll('.cookie-notice__a button, .cookie-notice__a a'),
      ].map((b) => b.getBoundingClientRect());
      const start = r(document.querySelector('.sm-start, .hero__start'));
      return {
        vh: window.innerHeight,
        banner: banner && { top: banner.top, h: banner.height },
        knopki: knopki.map((b) => ({ h: b.height, top: b.top })),
        policy: document.querySelectorAll('.cookie-notice__t a').length,
        start: start && { top: start.top, bottom: start.bottom },
      };
    });
    check(
      m.banner !== null && m.banner.h <= m.vh * 0.22,
      `баннер cookie ${width}: не выше 22% экрана (${Math.round(m.banner?.h ?? 0)} из ${m.vh})`,
    );
    check(
      m.knopki.length > 0 && m.knopki.every((k) => k.h >= 40),
      `баннер cookie ${width}: кнопки не ниже 40 px`,
    );
    check(
      new Set(m.knopki.map((k) => Math.round(k.top))).size === 1,
      `баннер cookie ${width}: кнопки в одну строку`,
    );
    check(m.policy === 1, `баннер cookie ${width}: ссылка на документ одна`);
    check(
      m.start !== null && m.start.bottom <= m.vh,
      `главная ${width}: кнопка первого экрана видна без прокрутки (низ ${Math.round(m.start?.bottom ?? -1)} из ${m.vh})`,
    );
    check(await noHorizontalScroll(page), `главная ${width}: горизонтальной прокрутки нет`);
    await shot(page, `glavnaya-cookie-${width}`);
    await context.close();
  }

  /* «Собрать вариант» гостем: прокрутка к листу и «Что дальше». */
  {
    const { context, page } = await phone(width, { banner: false });
    await page.goto(`${BASE}/variant/`, { waitUntil: 'networkidle' });
    await page.click('.var-btn--tyoplyy');
    await page.waitForSelector('[data-testid="chto-dalshe"]');
    await page
      .waitForFunction(
        () => {
          const r = document.querySelector('[data-testid="chto-dalshe"]')?.getBoundingClientRect();
          return r !== undefined && r.top >= 0 && r.top < window.innerHeight / 2;
        },
        null,
        { timeout: 5000 },
      )
      .then(
        () => check(true, ''),
        () => check(false, `вариант ${width}: после «Сформировать» экран не прокручен к листу`),
      );
    const dejstviya = await page
      .locator('[data-testid="chto-dalshe"] button, [data-testid="chto-dalshe"] a')
      .count();
    check(dejstviya <= 2, `«Что дальше» ${width}: не больше двух действий (${dejstviya})`);
    const reg = page.locator('[data-testid="chto-dalshe-registraciya"]');
    check((await reg.count()) === 1, `«Что дальше» ${width}: гостю — регистрация`);
    if ((await reg.count()) === 1) {
      const href = (await reg.getAttribute('href')) ?? '';
      check(
        href.includes('vkladka=registraciya') && href.includes(encodeURIComponent('/variant/')),
        `«Что дальше» ${width}: регистрация вернёт на /variant/ (${href})`,
      );
    }
    check(await noHorizontalScroll(page), `вариант ${width}: горизонтальной прокрутки нет`);
    await shot(page, `chto-dalshe-gost-${width}`);

    await page.click('.var-btn--tyoplyy');
    await page.waitForTimeout(300);
    check(
      (await page.locator('[data-testid="chto-dalshe"]').count()) === 1,
      `вариант ${width}: «Что дальше» не пропадает при новом листе в том же визите`,
    );
    await page.reload({ waitUntil: 'networkidle' });
    await page.click('.var-btn--tyoplyy');
    await page.waitForSelector('.var-kit');
    check(
      (await page.locator('[data-testid="chto-dalshe"]').count()) === 0,
      `вариант ${width}: «Что дальше» — только после первого листа`,
    );
    await context.close();
  }
}

await browser.close();
server.close();

if (errors.length > 0) {
  console.error(`Первые минуты: ${errors.length} из ${checks} проверок не прошли:`);
  for (const e of errors) console.error(`  ✗ ${e}`);
  process.exit(1);
}
console.log(`Первые минуты: все ${checks} проверок прошли.`);
