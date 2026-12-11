#!/usr/bin/env node
/* scripts/check-seo.mjs — SEO-проверка готовой сборки (out/).

   pnpm test:seo после LEGAL_DRAFT=1 pnpm build. Смотрит HTML, который
   получает поисковый робот, на каждой странице без noindex (заглушки
   переезда пропускаются):

   - <title> есть и не повторяется на другой странице;
   - description есть, не общий из layout, от 70 знаков, не повторяется;
   - canonical ведёт на адрес самой страницы;
   - ровно один <h1>;
   - каждый JSON-LD разбирается; BreadcrumbList есть везде, кроме главной;
   - страница есть в sitemap.xml, а страниц с noindex в карте нет;
   - HTML не тяжелее 2 МБ: Google читает только первые 2 МБ страницы.
     Уже известные тяжёлые страницы — в seo-tyazhelye.json; страница
     оттуда, ставшая легче порога, — тоже ошибка: убрать её из списка.

   Нарушение — код выхода 1 и список. Длинные title (больше 70 знаков)
   только считаются: шаблоны заголовков укорачиваются отдельно. */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { siteUrl, stranicySborki } from './build-sitemap.mjs';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const OUT = path.resolve(
  args.includes('--out') ? args[args.indexOf('--out') + 1] : path.join(APP, 'out'),
);

const NOINDEX = /<meta\s+name="robots"\s+content="[^"]*noindex/i;
const REFRESH = /<meta\s+http-equiv="refresh"/i;
const MIN_OPISANIE = 70;
const DLINNYY_TITLE = 70;
const MAKS_VES = 2 * 1024 * 1024;
const TYAZHELYE = new Set(
  JSON.parse(fs.readFileSync(path.join(APP, 'scripts/seo-tyazhelye.json'), 'utf8')),
);

/** Общее описание из src/app/layout.tsx: на странице оно значит «своего нет». */
function obshcheeOpisanie() {
  const layout = fs.readFileSync(path.join(APP, 'src/app/layout.tsx'), 'utf8');
  return layout.match(/^\s*description: '([^']+)'/m)?.[1] ?? '';
}

const raz = (s) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

const site = siteUrl();
const OBSHCHEE = obshcheeOpisanie();
const karta = new Set(
  [...fs.readFileSync(path.join(OUT, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (m) => decodeURI(m[1].slice(site.length)),
  ),
);

const oshibki = [];
const poTitle = new Map();
const poOpisaniyu = new Map();
let dlinnyh = 0;
let provereno = 0;

for (const { url, file } of stranicySborki(OUT)) {
  const html = fs.readFileSync(file, 'utf8');
  const head = html.slice(0, html.indexOf('</head>'));
  if (REFRESH.test(head)) continue;
  if (NOINDEX.test(head)) {
    if (karta.has(url)) oshibki.push(`${url}: noindex, но есть в sitemap.xml`);
    continue;
  }
  provereno += 1;
  const oshibka = (s) => oshibki.push(`${url}: ${s}`);

  const title = raz(head.match(/<title>([^<]*)<\/title>/)?.[1] ?? '').trim();
  if (title === '') oshibka('нет <title>');
  else {
    if (title.length > DLINNYY_TITLE) dlinnyh += 1;
    poTitle.set(title, [...(poTitle.get(title) ?? []), url]);
  }

  const opisanie = raz(head.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '').trim();
  if (opisanie === '') oshibka('нет description');
  else if (opisanie === OBSHCHEE) oshibka('description — общий из layout, своего нет');
  else {
    if (opisanie.length < MIN_OPISANIE)
      oshibka(`description короче ${MIN_OPISANIE} знаков: «${opisanie}»`);
    poOpisaniyu.set(opisanie, [...(poOpisaniyu.get(opisanie) ?? []), url]);
  }

  const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
  if (!canonical) oshibka('нет canonical');
  else if (decodeURI(canonical) !== site + url) oshibka(`canonical ведёт на ${canonical}`);

  const h1 = (html.match(/<h1[\s>]/g) ?? []).length;
  if (h1 !== 1) oshibka(`<h1> на странице: ${h1}, нужен один`);

  const tipy = [];
  for (const m of html.matchAll(
    /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g,
  )) {
    try {
      const j = JSON.parse(m[1]);
      for (const x of Array.isArray(j) ? j : (j['@graph'] ?? [j])) tipy.push(x['@type']);
    } catch (e) {
      oshibka(`JSON-LD не разбирается: ${e.message}`);
    }
  }
  if (url !== '/' && !tipy.includes('BreadcrumbList')) oshibka('нет BreadcrumbList');

  if (!karta.has(url)) oshibka('нет в sitemap.xml');

  const ves = Buffer.byteLength(html);
  if (ves > MAKS_VES && !TYAZHELYE.has(url))
    oshibka(`HTML ${(ves / 1024 / 1024).toFixed(1)} МБ — больше 2 МБ`);
  if (ves <= MAKS_VES && TYAZHELYE.has(url))
    oshibka('стала легче 2 МБ — убрать из scripts/seo-tyazhelye.json');
}

for (const [title, adresa] of poTitle)
  if (adresa.length > 1) oshibki.push(`одинаковый title «${title}»: ${adresa.join(', ')}`);
for (const [opisanie, adresa] of poOpisaniyu)
  if (adresa.length > 1)
    oshibki.push(`одинаковый description «${opisanie.slice(0, 60)}…»: ${adresa.join(', ')}`);

console.log(
  `SEO: проверено страниц — ${provereno}; title длиннее ${DLINNYY_TITLE} знаков — ${dlinnyh}.`,
);
if (oshibki.length > 0) {
  console.error(`Проблем: ${oshibki.length}`);
  for (const s of oshibki) console.error(`  ${s}`);
  process.exit(1);
}
console.log('Проблем нет.');
