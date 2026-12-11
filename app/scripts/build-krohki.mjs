#!/usr/bin/env node
/* scripts/build-krohki.mjs — разметка хлебных крошек (schema.org
   BreadcrumbList) там, где её не дала сама страница.

   Запускается сам после сборки (postbuild). Отдельно:
   node scripts/build-krohki.mjs [--out <папка>]

   Большинство страниц выводят крошки компонентом Breadcrumbs, и разметка
   у них своя. Хабы (/povyshennye/, /tarify/, /about/ …) и разборы
   графиков визуальных крошек не показывают — им цепочка строится по
   адресу: главная → каждая родительская страница, которая есть в сборке
   и открыта для поиска → текущая. Название пункта — H1 страницы, без
   H1 — <title> без «— Будет на ЕГЭ». Страницы с noindex, заглушки
   переезда и главная пропускаются. */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { siteUrl, stranicySborki } from './build-sitemap.mjs';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const NOINDEX = /<meta\s+name="robots"\s+content="[^"]*noindex/i;
const REFRESH = /<meta\s+http-equiv="refresh"/i;
const SUFFIKS = /\s+[—–-]\s+Будет на ЕГЭ$/;

const raz = (s) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');

/** Название страницы для крошки: текст H1 (без формул KaTeX-разметки) или title. */
function nazvanie(html) {
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1];
  if (h1) {
    const tekst = raz(
      h1
        .replace(/<annotation[\s\S]*?<\/annotation>/g, '')
        .replace(/<span class="katex-html"[\s\S]*?<\/span><\/span><\/span>/g, '')
        .replace(/<[^>]+>/g, ' '),
    )
      .replace(/\s+/g, ' ')
      .trim();
    if (tekst !== '' && tekst.length <= 110) return tekst;
  }
  return raz(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '')
    .replace(SUFFIKS, '')
    .trim();
}

/** Название, отличное от предыдущей крошки: H1 вкладки бывает тем же, что
    у раздела (Задание №11. Графики функций), — тогда берётся <title>. */
function razlichnoe(html, cep) {
  const imya = nazvanie(html);
  if (imya !== cep.at(-1)?.name) return imya;
  return raz(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '')
    .replace(SUFFIKS, '')
    .trim();
}

/**
 * Дописывает BreadcrumbList страницам без него.
 * @param {string} out Папка сборки.
 * @returns {number} Сколько страниц размечено.
 */
export function dopisatKrohki(out) {
  const site = siteUrl();
  const stranicy = new Map();
  for (const { url, file } of stranicySborki(out)) {
    const html = fs.readFileSync(file, 'utf8');
    const konecHead = html.indexOf('</head>');
    if (konecHead === -1) continue;
    const head = html.slice(0, konecHead);
    if (NOINDEX.test(head) || REFRESH.test(head)) continue;
    stranicy.set(url, { file, html });
  }
  let n = 0;
  for (const [url, { file, html }] of stranicy) {
    if (url === '/' || html.includes('"BreadcrumbList"')) continue;
    const chasti = url.split('/').filter(Boolean);
    const cep = [{ name: 'Главная', item: `${site}/` }];
    for (let i = 1; i < chasti.length; i += 1) {
      const roditel = `/${chasti.slice(0, i).join('/')}/`;
      const r = stranicy.get(roditel);
      if (r) cep.push({ name: razlichnoe(r.html, cep), item: site + encodeURI(roditel) });
    }
    const svoe = razlichnoe(html, cep);
    if (svoe === '') continue;
    cep.push({ name: svoe });
    const data = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: cep.map((c, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: c.name,
        ...(c.item ? { item: c.item } : {}),
      })),
    };
    const tag = `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
    const konecHead = html.indexOf('</head>');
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
  console.log(`BreadcrumbList: дописан на ${dopisatKrohki(out)} страницах.`);
}
