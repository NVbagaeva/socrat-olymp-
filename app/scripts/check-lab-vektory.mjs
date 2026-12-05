#!/usr/bin/env node
/* scripts/check-lab-vektory.mjs — векторы на онлайн-доске (pnpm test:lab-vektory).

   Запуск: после сборки (pnpm build) или с --base http://localhost:3000
   для dev-сервера.

   Объекты доски рисуются внутри <foreignObject>. Правило styles/base.css
   «foreignObject .katex svg { width: 100% !important }» перебивало
   ширину, которую KaTeX задаёт стрелке \vec (style="width:0.471em"):
   стрелка получала ширину 0 и пропадала. Проверяется:
     1) фикстуры — реальные задачи №2 из «Задачи из банка» (6 типов,
        с координатами, длинами, скалярным произведением, рисунком):
        вставлены на доску, текст условия виден, у каждой стрелки над
        вектором ненулевая ширина;
     2) формулы \vec{a}, \overrightarrow{AB}, \sqrt{2} и вектор внутри
        обычного текста в <foreignObject> на той же странице: стрелки
        и черта корня не нулевой ширины (корень — то, ради чего правило
        вводили, его ломать нельзя). */
import path from 'node:path';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import { APP } from './lib/load-ts.mjs';
import { bezBanneraCookie } from './lib/cookie-notice.mjs';
import { serve } from './lab/server.mjs';

const require = createRequire(import.meta.url);
const katex = require('katex');

const arg = (name, def) => {
  const i = process.argv.indexOf('--' + name);
  return i > 0 ? (process.argv[i + 1] ?? true) : def;
};
let base = arg('base', '');
let close = () => {};
if (!base) ({ base, close } = await serve(path.resolve(arg('out', path.join(APP, 'out')))));
base = base.replace(/\/$/, '');

/** Фикстуры: тип задачи №2 в окне «Задача из банка». */
const FIKSTURY = [
  'Длина вектора по координатам',
  'Длина суммы или разности',
  'Длина с десятичными коэффициентами',
  'Длина по рисунку: два вектора',
  'Скалярное произведение по координатам',
  'Косинус по координатам',
];

const problems = [];
const browser = bezBanneraCookie(await chromium.launch());
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error' && !/favicon|404|Failed to load resource/.test(m.text())) errors.push(m.text());
});

/** Ширины всех svg KaTeX внутри узла. */
const shiriny = (sel) =>
  page.evaluate(
    (s) =>
      [...document.querySelectorAll(s)].map((root) => ({
        text: root.innerText.replace(/\s+/g, ' ').trim(),
        svg: [...root.querySelectorAll('.katex-html svg')].map((el) => {
          const r = el.getBoundingClientRect();
          return { w: r.width, h: r.height, vec: el.closest('.accent-body') !== null };
        }),
      })),
    sel,
  );

await page.goto(`${base}/lab/`, { waitUntil: 'networkidle' });
await page.keyboard.press('Escape');

for (const podtip of FIKSTURY) {
  await page.locator('.lab-bkk').click();
  await page.locator('[aria-label^="Задание 2."]').click();
  await page.getByRole('button', { name: podtip, exact: true }).first().click();
  const kartochka = page.locator('.lab-bk-kartochka').first();
  const vstavit = kartochka.getByRole('button', { name: 'Вставить' });
  await vstavit.waitFor();
  await page.waitForFunction((el) => !el.disabled, await vstavit.elementHandle(), { timeout: 30000 });
  const do_ = await page.locator('.lab-canvas .lab-bank').count();
  await vstavit.click();
  await page.waitForFunction((n) => document.querySelectorAll('.lab-canvas .lab-bank__q').length > n, do_);
  await page.waitForTimeout(300);
  const [z] = (await shiriny('.lab-canvas .lab-bank')).slice(-1);
  const strelki = z.svg.filter((s) => s.vec);
  console.log(`${podtip}: «${z.text.slice(0, 90)}» — стрелок ${strelki.length}, ширина/высота ${strelki.map((s) => (s.w / s.h).toFixed(2)).join(', ')}`);
  if (z.text.length < 20) problems.push(`${podtip}: условие пустое («${z.text}»)`);
  if (strelki.length === 0) problems.push(`${podtip}: в условии нет ни одной стрелки \\vec`);
  /* Доска могла быть отдалена — меряем не пиксели, а форму: у стрелки \vec
     ширина ≈ 0,66 высоты, у сплющенной — ноль. */
  for (const s of z.svg) if (s.h > 0 && s.w / s.h < 0.3) problems.push(`${podtip}: svg формулы сплющен: ${s.w.toFixed(2)}×${s.h.toFixed(2)}px (${s.vec ? 'стрелка вектора' : 'другой знак'})`);
  /* Следующую задачу вставляем в пустое место. */
  await page.keyboard.press('Escape');
  await page.mouse.wheel(0, 500);
}

/* Формулы в foreignObject — та же страница, те же стили сайта и доски. */
const FORMULY = {
  'вектор \\vec{a}': '\\vec{a}',
  'вектор \\overrightarrow{AB}': '\\overrightarrow{AB}',
  'вектор в формуле': '\\lvert 2\\vec{a}-3\\vec{b}\\rvert=\\sqrt{13}',
  'корень \\sqrt{2}': '\\sqrt{2}',
};
await page.evaluate((formuly) => {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', '600');
  svg.setAttribute('height', '400');
  svg.id = 'fikstury-formul';
  svg.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;background:#fff';
  formuly.forEach(([name, html], i) => {
    const fo = document.createElementNS(ns, 'foreignObject');
    fo.setAttribute('x', '10');
    fo.setAttribute('y', String(10 + i * 60));
    fo.setAttribute('width', '580');
    fo.setAttribute('height', '56');
    fo.innerHTML = `<div xmlns="http://www.w3.org/1999/xhtml" data-f="${name}" style="font-size:22px">Текст ${html} и дальше текст.</div>`;
    svg.append(fo);
  });
  document.body.append(svg);
}, Object.entries(FORMULY).map(([name, tex]) => [name, katex.renderToString(tex, { throwOnError: true })]));
for (const z of await shiriny('#fikstury-formul [data-f]')) {
  const name = await page.evaluate((t) => [...document.querySelectorAll('#fikstury-formul [data-f]')].find((e) => e.innerText.replace(/\s+/g, ' ').trim() === t)?.dataset.f, z.text);
  console.log(`${name}: ширины svg ${z.svg.map((s) => s.w.toFixed(1)).join(', ')}`);
  if (z.svg.length === 0) problems.push(`${name}: нет svg`);
  for (const s of z.svg) if (s.w < 1) problems.push(`${name}: svg шириной ${s.w}px`);
}
if (arg('shot', '')) await page.screenshot({ path: arg('shot') });

for (const e of errors) problems.push(`ошибка на странице: ${e}`);
await browser.close();
close();
if (problems.length) {
  console.error('\nПроблемы:\n  ' + problems.join('\n  '));
  process.exit(1);
}
console.log('\nВекторы на доске: стрелки видны, условия целиком.');
