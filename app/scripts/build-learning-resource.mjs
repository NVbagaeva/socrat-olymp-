#!/usr/bin/env node
/* scripts/build-learning-resource.mjs — разметка LearningResource на
   страницах разделов банка (schema.org, JSON-LD).

   Запускается сам после сборки (postbuild, после canonical и sitemap):
   pnpm build. Отдельно: node scripts/build-learning-resource.mjs [--out <папка>]

   Страница раздела — учебный материал к заданию ЕГЭ: теория, опорные
   задачи, тренажёр, карточки. Поисковику это говорит LearningResource:
   название и описание — те же, что в <title> и description страницы,
   тип материала — по вкладке, автор — Person с /about/ (тот же @id, что
   в content/about.ts), издатель — организация с главной (lib/jsonLd.ts).

   Почему после сборки, а не в page.tsx: страниц разделов больше двухсот
   файлов, у каждого свой способ задать metadata; правило одно на всех.
   Страницы с noindex и заглушки переезда пропускаются.

   dateModified — тот же день, что lastmod в sitemap.xml: дата из
   out/seo-manifest.json, который пишет build-sitemap.mjs. Поэтому скрипт
   идёт после карты сайта; отпечаток страницы (otpechatok) смотрит на
   <title>, description и <main>, а разметка в <head> его не меняет. Нет
   манифеста — разметка без даты. */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MANIFEST, siteUrl, stranicySborki } from './build-sitemap.mjs';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const NOINDEX = /<meta\s+name="robots"\s+content="[^"]*noindex/i;
const REFRESH = /<meta\s+http-equiv="refresh"/i;
const SUFFIKS = / — Будет на ЕГЭ$/;

/** Раздел банка: /zadaniya/<код>/… и /baza/zadaniya/<номер>/…; сам банк — нет. */
const RAZDEL = /^\/(?:baza\/)?zadaniya\/[^/]+\//;

/** Тип материала по вкладке адреса. Остальное — страница раздела. */
const VKLADKI = [
  [/\/teoriya\//, 'Теория'],
  [/\/opornye-zadachi\//, 'Опорные задачи'],
  [/\/trenazher\//, 'Тренажёр'],
  [/\/kartochki\//, 'Карточки'],
  [/\/generator\//, 'Генератор заданий'],
  [/\/dlya-repetitorov\//, 'Материалы для учителя'],
  [/\/razbor\//, 'Разбор решения'],
  [/\/skhemy\//, 'Опорные схемы'],
];

const raz = (s) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

/** Даты изменения страниц из манифеста карты сайта; нет файла — пусто. */
function datyStranic(out) {
  try {
    return JSON.parse(fs.readFileSync(path.join(out, MANIFEST), 'utf8'));
  } catch {
    return {};
  }
}

/**
 * Дописывает LearningResource страницам разделов.
 * @param {string} out Папка сборки.
 * @returns {number} Сколько страниц размечено.
 */
export function dopisatLearningResource(out) {
  const site = siteUrl();
  const daty = datyStranic(out);
  let n = 0;
  for (const { url, file } of stranicySborki(out)) {
    if (!RAZDEL.test(url)) continue;
    const html = fs.readFileSync(file, 'utf8');
    const konecHead = html.indexOf('</head>');
    if (konecHead === -1) continue;
    const head = html.slice(0, konecHead);
    if (NOINDEX.test(head) || REFRESH.test(head) || head.includes('"LearningResource"')) continue;
    const title = raz(head.match(/<title>([^<]*)<\/title>/)?.[1] ?? '').replace(SUFFIKS, '');
    const description = raz(head.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '');
    if (title === '') continue;
    const tip = VKLADKI.find(([re]) => re.test(url))?.[1] ?? 'Учебный раздел';
    const baza = url.startsWith('/baza/');
    const izmeneno = daty[url]?.d;
    const data = {
      '@context': 'https://schema.org',
      '@type': 'LearningResource',
      name: title,
      ...(description ? { description } : {}),
      url: site + encodeURI(url),
      inLanguage: 'ru',
      learningResourceType: tip,
      educationalLevel: baza ? 'ЕГЭ, базовый уровень' : 'ЕГЭ, профильный уровень',
      about: baza ? 'ЕГЭ по базовой математике' : 'ЕГЭ по профильной математике',
      audience: { '@type': 'EducationalAudience', educationalRole: 'student' },
      author: { '@id': `${site}/about/#person` },
      publisher: { '@id': `${site}/#org` },
      ...(/^\d{4}-\d{2}-\d{2}$/.test(izmeneno ?? '') ? { dateModified: izmeneno } : {}),
    };
    const tag = `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
    fs.writeFileSync(file, html.slice(0, konecHead) + tag + html.slice(konecHead));
    n += 1;
  }
  return n;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const out = path.resolve(
    args.includes('--out') ? args[args.indexOf('--out') + 1] : path.join(APP, 'out'),
  );
  console.log(`LearningResource: размечено страниц разделов — ${dopisatLearningResource(out)}.`);
}
