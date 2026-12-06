/* scripts/lib/generator-versions.mjs — версии генераторов листов.

   Код комплекта («7K3F-2B») — seed листа и версия генератора, который
   его собрал. Версия — два знака хеша исходников генератора: файлы
   движка, сборщика листа и его слов. Поменялся хоть один файл —
   поменялась версия, и экран «Мои комплекты» честно говорит, что
   прежний комплект может собраться иначе. Точнее версии сверяет
   отпечаток заданий (lib/komplekt.ts): версия могла поменяться из-за
   правки комментария, а задания — остаться теми же.

   Таблицу { область: версия } считает next.config.ts при каждой
   сборке и отдаёт коду через process.env.GENERATOR_VERSIONS; тот же
   расчёт берёт автотест комплектов. */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/* Разделы базы с банком: папки lib/baza/zNN с прототипами («05», «12»…). */
function razdelyBazy() {
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../src/lib/baza');
  return fs
    .readdirSync(dir)
    .filter((d) => /^z\d\d$/.test(d) && fs.existsSync(path.join(dir, d, 'prototipy.ts')))
    .map((d) => d.slice(1))
    .sort();
}

/* Область комплекта → исходники генератора, от папки app/src. Папка
   берётся целиком. №4 и №5 — один движок вероятностей. */
export const GENERATOR_SOURCES = {
  12: [
    'lib/graph',
    'lib/generatorSheet.ts',
    'lib/generatorQuery.ts',
    'lib/sheetPlan.ts',
    'lib/trainerSession.ts',
    'lib/sheet/answers12.js',
    'lib/sheet/figures12.js',
    'content/sheet12.js',
  ],
  2: ['lib/vektory', 'content/sheet2.ts'],
  3: [
    'lib/zadanie3',
    'lib/chertezh3',
    'lib/solid',
    'lib/variant/data/z03.ts',
    'lib/generator/obshchiy/klyuchi.ts',
    'content/generator3.ts',
  ],
  4: ['lib/veroyatnost', 'lib/sheetPlan.ts', 'lib/generator/obshchiy/bank.ts'],
  5: ['lib/veroyatnost', 'lib/sheetPlan.ts', 'lib/generator/obshchiy/bank.ts'],
  8: ['lib/vychisleniya', 'content/sheet8.js'],
  9: ['lib/proizvodnaya', 'content/sheet9.js', 'lib/sheet/answers9.js'],
  11: ['lib/zadanie11'],
  13: ['lib/zadanie13', 'content/generator13.ts', 'lib/generator/obshchiy/klyuchi.ts'],
  14: ['lib/zadanie14', 'content/generator14.ts', 'lib/generator/obshchiy/klyuchi.ts'],
  16: [
    'lib/zadanie16',
    'content/generator16.ts',
    'content/teoriya16.ts',
    'content/razbory16',
    'content/varianty16',
    'lib/generator/obshchiy/klyuchi.ts',
  ],
  20: ['lib/zadanie20', 'content/zadanie20.ts', 'lib/generator/obshchiy/klyuchi.ts'],
  18: [
    'lib/zadanie18/gen',
    'lib/zadanie18/trenazher',
    'lib/skhemy',
    'content/zadanie18/trenazher.ts',
    'content/generator18.ts',
    'lib/generator/obshchiy/klyuchi.ts',
  ],
  7: [
    'lib/zadanie7',
    'lib/generator/obshchiy/bank.ts',
    'content/teoriya7.ts',
    'content/zadanie7.ts',
  ],
  10: [
    'lib/zadanie10',
    'lib/generator/obshchiy/bank.ts',
    'content/teoriya10.ts',
    'content/zadanie10.ts',
  ],
  6: [
    'lib/zadanie6',
    'lib/generator/obshchiy/bank.ts',
    'content/teoriya6.ts',
    'content/zadanie6.ts',
    'content/uroki6.ts',
  ],
  1: ['lib/planimetriya', 'lib/sheet/sheet.js', 'content/repetitory1.ts', 'content/teoriya1.ts'],
  /* Задания базы с банком (lib/baza/generatorBazy.ts): общий генератор
     базы и прототипы своего раздела. */
  ...Object.fromEntries(
    razdelyBazy().map((no) => [
      `baza-${Number(no)}`,
      [
        `lib/baza/z${no}`,
        `content/baza/z${no}`,
        'lib/baza/bank.ts',
        'lib/baza/generatorBazy.ts',
        'lib/baza/listBazy.ts',
        'lib/baza/sheetBazy.ts',
        'lib/generator/obshchiy/bank.ts',
        'content/baza/generator.ts',
      ],
    ]),
  ),
  /* «Собрать вариант»: сборщик и адаптеры плюс движки всех разделов
     первой части — любая их правка может поменять задачи по коду. */
  variant: [
    'lib/variant',
    'lib/planimetriya',
    'lib/vektory',
    'lib/zadanie3',
    'lib/chertezh3',
    'lib/solid',
    'lib/veroyatnost',
    'lib/zadanie6',
    'lib/zadanie7',
    'lib/vychisleniya',
    'lib/proizvodnaya',
    'lib/zadanie10',
    'lib/zadanie11',
    'lib/graph',
    'lib/ves12',
    'lib/zadanie13',
    'lib/zadanie21',
    'data/zadanie6',
    'data/zadanie7',
    'data/zadanie10',
    'data/zadanie11',
  ],
};

/* Crockford base32: без I, L, O, U — код читают с бумаги. */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

function files(full) {
  if (!fs.existsSync(full)) {
    return [];
  }
  if (!fs.statSync(full).isDirectory()) {
    return [full];
  }
  return fs
    .readdirSync(full)
    .sort()
    .flatMap((name) => files(path.join(full, name)));
}

/** Версия одной области: два знака Crockford base32 из sha256 исходников. */
export function generatorVersion(srcDir, scope) {
  const hash = crypto.createHash('sha256');
  for (const rel of GENERATOR_SOURCES[scope] ?? []) {
    for (const file of files(path.join(srcDir, rel))) {
      hash.update(path.relative(srcDir, file).split(path.sep).join('/'));
      hash.update('\0');
      hash.update(fs.readFileSync(file));
      hash.update('\0');
    }
  }
  const bytes = hash.digest();
  const bits = (bytes[0] << 8) | bytes[1];
  return ALPHABET[(bits >> 11) & 31] + ALPHABET[(bits >> 6) & 31];
}

/** Таблица { '12': '2B', '2': 'K7', … } для всех областей. */
export function generatorVersions(srcDir) {
  const out = {};
  for (const scope of Object.keys(GENERATOR_SOURCES)) {
    out[scope] = generatorVersion(srcDir, scope);
  }
  return out;
}
