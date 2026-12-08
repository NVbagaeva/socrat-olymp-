#!/usr/bin/env node
/**
 * Картинки шапок заданий базы: стеклянные плашки (tools/plashki_bazy.py)
 * в двух размерах шапки — как у разделов профиля.
 *
 *   design-reference/plashki-bazy/<NN>.png          — исходник 1024
 *   app/public/images/shapki/baza-<NN>-560.webp     — компьютер и 2x
 *   app/public/images/shapki/baza-<NN>-280.webp     — телефон
 *
 * Готовые webp новее исходника не пересобираются.
 *
 *   pnpm build:shapki-bazy
 */

import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { APP } from './lib/load-ts.mjs';

const ISTOCHNIKI = path.join(APP, '..', 'design-reference', 'plashki-bazy');
const OUT = path.join(APP, 'public', 'images', 'shapki');

let gotovo = 0;
for (const fail of fs.readdirSync(ISTOCHNIKI).sort()) {
  const m = /^(\d\d)\.png$/.exec(fail);
  if (m === null) continue;
  const src = path.join(ISTOCHNIKI, fail);
  const vremya = fs.statSync(src).mtimeMs;
  for (const r of [560, 280]) {
    const f = path.join(OUT, `baza-${m[1]}-${r}.webp`);
    if (fs.existsSync(f) && fs.statSync(f).mtimeMs >= vremya) continue;
    await sharp(src)
      .resize(r, r, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 86, effort: 6 })
      .toFile(f);
    gotovo += 1;
  }
}
console.log(`Шапки базы: собрано файлов ${gotovo}.`);
