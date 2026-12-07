#!/usr/bin/env node
/**
 * Картинки сюжетов базы №2–21: исходники PNG → файлы сайта.
 *
 *   design-reference/zadachi/b<номер>/<ключ>.png          — исходник (любой размер)
 *   app/public/images/zadachi/b<номер>/<ключ>-560.webp    — для экранов 2x
 *   app/public/images/zadachi/b<номер>/<ключ>-280.webp    — для обычных экранов
 *
 * Ключи и подписи — src/data/kartinkiBazy.json, привязка задач к ключам —
 * src/lib/baza/kartinkiBazy.json. Неквадратный исходник вписывается в
 * квадрат с прозрачными полями. Файл с ключом не из таблицы не берётся.
 * Готовые webp новее исходника не пересобираются.
 *
 *   pnpm build:kartinki-bazy
 */

import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { APP } from './lib/load-ts.mjs';

const ISTOCHNIKI = path.join(APP, '..', 'design-reference', 'zadachi');
const PUBLIC = path.join(APP, 'public', 'images', 'zadachi');
const ALT = JSON.parse(fs.readFileSync(path.join(APP, 'src/data/kartinkiBazy.json'), 'utf8'));

let gotovo = 0;
let propuskov = 0;
const chuzhie = [];
for (const nomer of Object.keys(ALT).sort()) {
  const dir = path.join(ISTOCHNIKI, nomer);
  if (!fs.existsSync(dir)) continue;
  for (const fail of fs.readdirSync(dir).sort()) {
    if (!fail.endsWith('.png')) continue;
    const klyuch = fail.slice(0, -4);
    if (ALT[nomer][klyuch] === undefined) {
      chuzhie.push(`${nomer}/${fail}`);
      continue;
    }
    const src = path.join(dir, fail);
    const out = path.join(PUBLIC, nomer);
    fs.mkdirSync(out, { recursive: true });
    const celi = [560, 280].map((r) => [r, path.join(out, `${klyuch}-${r}.webp`)]);
    const vremya = fs.statSync(src).mtimeMs;
    if (celi.every(([, f]) => fs.existsSync(f) && fs.statSync(f).mtimeMs >= vremya)) {
      propuskov += 1;
      continue;
    }
    for (const [r, f] of celi) {
      await sharp(src)
        .resize(r, r, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .webp({ quality: 86, effort: 6 })
        .toFile(f);
    }
    gotovo += 1;
    console.log(`${nomer}/${klyuch}: ${ALT[nomer][klyuch]}`);
  }
}
console.log(`Картинки базы: собрано ${gotovo}, уже готовы ${propuskov}.`);
if (chuzhie.length > 0) {
  console.error(
    `Имя файла не совпадает ни с одним ключом (src/data/kartinkiBazy.json):\n  ${chuzhie.join('\n  ')}`,
  );
  process.exit(1);
}
