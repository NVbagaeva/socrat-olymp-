#!/usr/bin/env node
/* scripts/build-canonical.mjs — <link rel="canonical"> на каждой странице.

   Запускается сам после сборки (postbuild, до карты сайта):
   pnpm build. Отдельно: node scripts/build-canonical.mjs [--out <папка>]

   Каноничный адрес страницы — её собственный адрес на https://budetege.ru
   с «/» на конце и без ?параметров. Так поисковик склеивает с ним
   копии: /kak-polzovatsya/?dlya=uchenik, адрес с www, адрес с метками
   рекламы.

   Почему не в metadata каждой страницы: страниц больше трёхсот файлов,
   и забытая на новой странице строчка — дубль в выдаче. Здесь правило
   одно на всю сборку. Страница, задавшая canonical сама (главная,
   /baza/, лаборатория, заглушки «Страница переехала»), остаётся как есть.

   Скрипт не трогает и заглушки переезда (<meta http-equiv="refresh">):
   у них canonical на новый адрес уже есть. */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { siteUrl, stranicySborki } from './build-sitemap.mjs';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const CANONICAL = /<link[^>]+rel="canonical"/i;
const REFRESH = /<meta\s+http-equiv="refresh"/i;

/**
 * Дописывает canonical страницам сборки, где его нет.
 * @param {string} out Папка сборки.
 * @returns {{ dopisano: number, uzheBylo: number }}
 */
export function dopisatCanonical(out) {
  const site = siteUrl();
  let dopisano = 0;
  let uzheBylo = 0;
  for (const { url, file } of stranicySborki(out)) {
    const html = fs.readFileSync(file, 'utf8');
    const konecHead = html.indexOf('</head>');
    if (konecHead === -1) continue;
    const head = html.slice(0, konecHead);
    if (CANONICAL.test(head) || REFRESH.test(head)) {
      uzheBylo += 1;
      continue;
    }
    const tag = `<link rel="canonical" href="${site}${encodeURI(url)}"/>`;
    fs.writeFileSync(file, html.slice(0, konecHead) + tag + html.slice(konecHead));
    dopisano += 1;
  }
  return { dopisano, uzheBylo };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const out = path.resolve(
    args.includes('--out') ? args[args.indexOf('--out') + 1] : path.join(APP, 'out'),
  );
  const { dopisano, uzheBylo } = dopisatCanonical(out);
  console.log(`canonical: дописан на ${dopisano} страницах, свой уже был на ${uzheBylo}.`);
}
