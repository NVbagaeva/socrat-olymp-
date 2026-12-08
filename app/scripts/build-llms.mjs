#!/usr/bin/env node
/* scripts/build-llms.mjs — out/llms.txt: краткое описание сайта для
   AI-поисковиков (формат llmstxt.org: заголовок, цитата, разделы ссылок).

   Запускается сам после сборки (postbuild, после карты сайта).
   Отдельно: node scripts/build-llms.mjs [--out <папка>]

   Список заданий не пишется руками: он собирается из заголовков страниц
   разделов в сборке («Задание 1 ЕГЭ профиль: Планиметрия — Будет на
   ЕГЭ»). Сменится структура экзамена или название раздела — файл
   обновится сам. Описания посадочных — тоже из их <meta description>. */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { adresaKarty, siteUrl } from './build-sitemap.mjs';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const raz = (s) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

function meta(out, url) {
  const file = path.join(out, url, 'index.html');
  if (!fs.existsSync(file)) return null;
  const html = fs.readFileSync(file, 'utf8');
  const title = raz(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '').replace(
    / — Будет на ЕГЭ$/,
    '',
  );
  const description = raz(html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '');
  return { title, description };
}

/** Посадочные и разделы верхнего уровня — в порядке важности. */
const GLAVNYE = [
  '/varianty/',
  '/variant/',
  '/varianty/onlayn/',
  '/dlya-uchitelya/',
  '/ezhemesyachnye/',
  '/povyshennye/',
  '/zadaniya/',
  '/baza/',
  '/ustnyy-schet/',
  '/oge/',
  '/oge/prakticheskie-zadachi/',
  '/oge/prakticheskie-zadachi/kvartira/',
  '/oge/prakticheskie-zadachi/listy-bumagi/',
  '/oge/prakticheskie-zadachi/pechi/',
  '/oge/prakticheskie-zadachi/tarify/',
  '/oge/prakticheskie-zadachi/uchastok/',
  '/oge/prakticheskie-zadachi/shiny/',
  '/oge/prakticheskie-zadachi/plan-mestnosti/',
  '/oge/vychisleniya/',
  '/oge/chislovaya-pryamaya/',
  '/oge/stepeni-i-korni/',
  '/oge/varianty/',
  '/about/',
  '/tarify/',
];

export function llmsTxt(out) {
  const site = siteUrl();
  const vKarte = new Set(adresaKarty(out));
  const stroka = (url) => {
    const m = meta(out, url);
    if (m === null || !vKarte.has(url)) return null;
    return `- [${m.title}](${site}${url})${m.description ? `: ${m.description}` : ''}`;
  };

  const zadaniya = [...vKarte]
    .filter((u) => /^\/zadaniya\/[^/]+\/$/.test(u))
    .map((u) => ({ u, m: meta(out, u) }))
    .filter(({ m }) => m !== null && /^Задание \d+ ЕГЭ профиль/.test(m.title))
    .sort((a, b) => Number(a.m.title.match(/\d+/)[0]) - Number(b.m.title.match(/\d+/)[0]))
    .map(({ u, m }) => `- [${m.title}](${site}${u})`);

  return [
    '# Будет на ЕГЭ',
    '',
    '> Подготовка к ЕГЭ по профильной математике: банк заданий по структуре ЕГЭ-2027, теория с живыми чертежами, опорные задачи и тренажёры с подсказками, генератор вариантов с листами ученика и учителя (ответы и решения), варианты для решения онлайн с первичным и тестовым баллом. Есть раздел базовой математики.',
    '',
    'Автор и единственный разработчик — Багаева Наталия Витальевна, учитель математики, эксперт ЕГЭ. Задания построены на прототипах открытого банка ФИПИ и авторских задачах того же типа. Сайт на русском языке.',
    '',
    '## Главное',
    '',
    ...GLAVNYE.map(stroka).filter((s) => s !== null),
    '',
    '## Задания ЕГЭ по профильной математике',
    '',
    ...zadaniya,
    '',
    '## Optional',
    '',
    `- [Карта сайта](${site}/sitemap.xml): все страницы для поиска`,
    '',
  ].join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const out = path.resolve(
    args.includes('--out') ? args[args.indexOf('--out') + 1] : path.join(APP, 'out'),
  );
  const text = llmsTxt(out);
  fs.writeFileSync(path.join(out, 'llms.txt'), text);
  console.log(`llms.txt: ${text.split('\n').filter((s) => s.startsWith('- ')).length} ссылок.`);
}
