// Съёмка экранов сайта для рилса: мобильный вьюпорт 360×640, deviceScaleFactor 3 → 1080×1920.
//
//   node shoot.mjs            — всё
//   node shoot.mjs home 3d    — только названные группы
//
// Сайт должен быть собран и поднят локально (см. README.md), адрес — SITE.
// Код сайта не трогается: лишние элементы прячутся стилями только в окне съёмки.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); }
catch { ({ chromium } = createRequire('/opt/node-tools/')('playwright')); }

const SITE = process.env.SITE || 'http://localhost:3111';
const DIR = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(DIR, 'shots');
mkdirSync(path.join(OUT, '3d'), { recursive: true });
const only = process.argv.slice(2);
const want = g => only.length === 0 || only.includes(g);
const report = [];

// Что прячем в кадре: плавающую кнопку «?», значок разработки, полосы прокрутки.
const HIDE = `.help-fab, .help-fab__button, nextjs-portal { display: none !important; }
  ::-webkit-scrollbar { display: none; } * { caret-color: transparent !important; }`;

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--force-color-profile=srgb'] });
async function context() {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    colorScheme: 'light', locale: 'ru-RU', timezoneId: 'Europe/Moscow' });
  // Первый визит без приветственного окна и баннера cookie; тема светлая; печать не открывает системное окно.
  await ctx.addInitScript(() => { try {
    localStorage.setItem('budetege:onboarding:v1', JSON.stringify({ welcomeSeen: true, active: null, tours: {} }));
    localStorage.setItem('budetege:cookie-notice:v1', JSON.stringify({ seen: true, analytics: false }));
    window.print = () => {};
  } catch {} });
  return ctx;
}
async function open(ctx, url) {
  const p = await ctx.newPage();
  await p.goto(SITE + url, { waitUntil: 'networkidle' });
  await p.addStyleTag({ content: HIDE });
  await ready(p);
  return p;
}
// Шрифты загружены, формулы KaTeX и чертежи отрисованы.
async function ready(p) {
  await p.evaluate(() => document.fonts.ready);
  await p.waitForFunction(() => [...document.images].every(i => i.complete || i.loading === 'lazy' && i.getBoundingClientRect().top > innerHeight), null, { timeout: 4000 }).catch(() => {});
  await p.waitForTimeout(700);
}
const shot = async (p, name, opts = {}) => { await p.screenshot({ path: path.join(OUT, name + '.png'), ...opts }); console.log('снято', name); };
const scrollTo = async (p, y) => { await p.evaluate(v => window.scrollTo({ top: v, behavior: 'instant' }), y); await p.waitForTimeout(500); };
// Прокрутить так, чтобы верх элемента с текстом оказался на высоте top от верха окна.
async function alignText(p, text, top) {
  const y = await p.evaluate(([t, top]) => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) if (n.textContent.includes(t) && n.parentElement.offsetParent) return n.parentElement.getBoundingClientRect().top + scrollY - top; return null; }, [text, top]);
  if (y === null) throw new Error('нет текста: ' + text);
  await scrollTo(p, Math.max(0, y));
}

/* 1. Главная: первый экран с попугаем на кристалле */
if (want('home')) {
  const ctx = await context(), p = await open(ctx, '/');
  await p.waitForTimeout(2500);
  await shot(p, '01-home-a');
  await scrollTo(p, 110); await shot(p, '01-home-b');
  await scrollTo(p, 215); await shot(p, '01-home-c');
  await ctx.close();
}

/* 2. Стереометрия: фигуру вращаем пальцем, каждый шаг — кадр */
if (want('3d')) {
  const ctx = await context(), p = await open(ctx, '/');
  await alignText(p, 'Покрутите. Это', 372);
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const N = 72, x0 = 98, y0 = 150;
  await shot(p, '02-3d-still');
  await touch('touchStart', x0, y0);
  // первые движения строго по горизонтали — иначе сайт примет жест за прокрутку страницы
  for (let k = 1; k <= 4; k++) { await touch('touchMove', x0 - 14 + k * 3.5, y0); await p.waitForTimeout(30); }
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1), e = u * u * (3 - 2 * u);                // плавный разгон и остановка
    await touch('touchMove', x0 + 190 * e, y0 + 22 * Math.sin(Math.PI * u));
    await p.waitForTimeout(60);
    await p.screenshot({ path: path.join(OUT, '3d', `f${String(i).padStart(3, '0')}.png`) });
  }
  await touch('touchEnd');
  console.log('снято 3d:', N, 'кадров');
  await ctx.close();
}

/* 3, 6, 7. Тренажёр: задача с иллюстрацией; для №4 — ещё и подсказка-вопрос */
async function trainer(prefix, url, start, wanted, { hint = false, tries = 60 } = {}) {
  const found = new Set();
  for (let i = 0; i < tries && found.size < wanted.length; i++) {
    const ctx = await context(), p = await open(ctx, url);
    await p.getByText(start).first().click();
    await p.getByText('Проверить').first().waitFor({ timeout: 15000 });
    await ready(p);
    const text = await p.evaluate(() => document.body.innerText);
    const k = wanted.findIndex((re, j) => !found.has(j) && re.test(text));
    const hasPic = await p.evaluate(() => [...document.querySelectorAll('main img, main picture')].some(e => e.getBoundingClientRect().width > 40));
    if (k >= 0 && hasPic) {
      found.add(k);
      const top = await p.evaluate(() => { const e = [...document.querySelectorAll('main img, main picture')].find(e => e.getBoundingClientRect().width > 40); return e.getBoundingClientRect().top + scrollY; });
      await scrollTo(p, Math.max(0, top - 150));
      await shot(p, `${prefix}-${String.fromCharCode(97 + k)}`);
      if (hint && found.size === 1) {
        await p.getByText('Подсказка', { exact: true }).first().click();
        await p.getByText('Подсказка — вопросами').first().waitFor({ timeout: 8000 });
        await ready(p);
        await alignText(p, 'Подсказка — вопросами', 250); await shot(p, '07-hint-a');
        await alignText(p, 'Подсказка — вопросами', 120); await shot(p, '07-hint-b');
      }
    }
    await ctx.close();
  }
  if (found.size < wanted.length) report.push(`${prefix}: найдено ${found.size} из ${wanted.length} задач с иллюстрацией`);
}
if (want('v4')) await trainer('03-v4', '/zadaniya/veroyatnost/trenazher/', 'Все методы вперемешку', [/./, /./, /./], { hint: true });
if (want('v5')) await trainer('03-v5', '/zadaniya/slozhnaya-veroyatnost/trenazher/', 'вперемешку', [/тестировании по математике/, /онлайн-игру/, /Интернет-магазин|посыл/]);
if (want('t10')) await trainer('06-t10', '/zadaniya/tekstovye-zadachi/trenazher/', 'Все типы вперемешку', [/./, /./, /./]);

/* 4, 5. «Собрать вариант»: плитки и кнопка, затем готовые листы */
if (want('variant')) {
  const ctx = await context(), p = await open(ctx, '/variant/');
  await shot(p, '04-variant-a');
  await alignText(p, 'Состав', 84); await shot(p, '04-variant-b');
  await alignText(p, 'Состав', 150); await shot(p, '04-variant-c');
  await p.getByText('Сформировать').first().click();
  await p.getByText('PDF: учитель', { exact: true }).first().waitFor({ timeout: 30000 });
  await ready(p);
  for (const [name, label] of [['uchenik', 'PDF: ученик'], ['uchitel', 'PDF: учитель'], ['razbor', 'PDF: разбор для ученика']]) {
    const [pop] = await Promise.all([ctx.waitForEvent('page'), p.getByText(label, { exact: true }).first().click()]);
    await pop.waitForLoadState('networkidle').catch(() => {});
    await pop.addStyleTag({ content: HIDE });
    await pop.waitForSelector('.sheet-page'); await ready(pop); await pop.waitForTimeout(1500);
    const pages = pop.locator('.sheet-page'), n = await pages.count();
    console.log(name, 'страниц:', n);
    for (let i = 0; i < Math.min(n, name === 'uchenik' ? 2 : 6); i++) {
      await pages.nth(i).scrollIntoViewIfNeeded();
      await pages.nth(i).screenshot({ path: path.join(OUT, `05-list-${name}-${i + 1}.png`) });
    }
    await pop.close();
  }
  await ctx.close();
}

/* 8. «Сложные варианты»: список из 36 вариантов (на телефоне это список, не сетка) */
if (want('hard')) {
  const ctx = await context(), p = await open(ctx, '/povyshennye/');
  await shot(p, '08-hard-a');
  await alignText(p, 'Вариант 1', 96); await shot(p, '08-hard-b');
  await ctx.close();
  // длинный кадр для прокрутки в ролике: высокое окно, чтобы закреплённые панели остались наверху, а не посреди списка
  const tall = await browser.newContext({ viewport: { width: 360, height: 3400 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, colorScheme: 'light', locale: 'ru-RU' });
  await tall.addInitScript(() => { try { localStorage.setItem('budetege:onboarding:v1', JSON.stringify({ welcomeSeen: true, active: null, tours: {} })); localStorage.setItem('budetege:cookie-notice:v1', JSON.stringify({ seen: true, analytics: false })); } catch {} });
  const q = await open(tall, '/povyshennye/');
  await shot(q, '08-hard-long');
  await tall.close();
}

await browser.close();
if (report.length) console.log('\nНЕ СНЯТО:\n' + report.join('\n'));
