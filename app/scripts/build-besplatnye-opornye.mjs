#!/usr/bin/env node
/* scripts/build-besplatnye-opornye.mjs — бесплатные блоки опорных задач.

   Запуск: pnpm build:besplatnye-opornye   (проверка: pnpm test:besplatnye-opornye)

   Без тарифа в опорных задачах открыт первый блок каждого навыка
   (lib/tarify/config.ts, плашка «Бесплатно»). Навыки раздела — те же,
   что выводит вкладка «Опорные задачи» (lib/shapka/opornyeRazdela.ts).
   Разделы без навыков (№8, №14: блок и есть тема) открыты целиком — их в
   списке нет. Пишет src/content/tarify/besplatnyeOpornye.json:
   { "<номер хранения>": ["<id блока>", …] } — id блока, как в журнале
   решения задач (place_ref опорной задачи). Список маленький: его читает
   lib/tarify/limity.ts на страницах опорных задач. */

import fs from 'node:fs';
import path from 'node:path';
import { requireSrc, SRC } from './lib/load-ts.mjs';

const B = (mod, name) => {
  const v = requireSrc(mod)[name];
  if (!Array.isArray(v)) throw new Error(`${mod}: нет списка ${name}`);
  return v;
};
const pervye = (navyki, najti) =>
  navyki.map((n, i) => {
    const id = najti(n.bloki[0]);
    if (typeof id !== 'string') throw new Error(`навык ${i + 1}: не нашёл первый блок`);
    return id;
  });
const poSlugu = (bloki) => (b) => {
  const x = bloki.find((y) => y.slug === (b?.slug ?? b));
  /* У блоков общего экрана банка (№7, 10, 21) id нет — в журнале их slug. */
  return x === undefined ? undefined : (x.id ?? x.slug);
};

const itog = {
  1: pervye(
    B('content/planimetriya1.ts', 'NAVYKI1'),
    poSlugu(B('lib/planimetriya/prep/bloki.ts', 'BLOKI')),
  ),
  2: pervye(B('content/vektory2.ts', 'NAVYKI2'), poSlugu(B('lib/vektory/prep/bloki.ts', 'BLOKI'))),
  3: pervye(
    B('content/zadanie3/navyki.ts', 'NAVYKI3'),
    poSlugu(B('lib/stereo/opornye3/bloki.ts', 'BLOKI_3')),
  ),
  4: pervye(B('content/veroyatnost4.ts', 'NAVYKI4'), (id) => id),
  5: pervye(B('content/veroyatnost5.ts', 'NAVYKI5'), (b) => b.id),
  7: pervye(
    B('content/uravneniya7.ts', 'NAVYKI7'),
    poSlugu(B('lib/zadanie7/opornye.ts', 'BLOKI_OPORNYH')),
  ),
  9: pervye(
    B('content/proizvodnaya9.ts', 'NAVYKI9'),
    poSlugu(B('lib/proizvodnaya/prep/blocks.ts', 'PREP_BLOCKS')),
  ),
  10: pervye(
    B('content/prikladnye10.ts', 'NAVYKI10'),
    poSlugu(B('lib/zadanie10/opornye.ts', 'BLOKI_OPORNYH')),
  ),
  11: pervye(
    B('content/tekstovye11.ts', 'NAVYKI11'),
    poSlugu(B('lib/zadanie11/prep/bloki.ts', 'BLOKI')),
  ),
  13: (() => {
    const bloki = B('lib/zadanie13/opornye/bloki.ts', 'BLOKI_13');
    return requireSrc('content/zadanie13.ts').OPORNYE_13.gruppy.map(
      (g) =>
        bloki.find((b) => b.no === g.bloki[0])?.id ??
        (() => {
          throw new Error('№13: нет блока');
        })(),
    );
  })(),
  21: pervye(
    B('content/naibolshee21.ts', 'NAVYKI21'),
    poSlugu(B('lib/zadanie21/opornye.ts', 'BLOKI_OPORNYH21')),
  ),
};

const file = path.join(SRC, 'content', 'tarify', 'besplatnyeOpornye.json');
const text = `${JSON.stringify(itog, null, 2)}\n`;
if (process.argv.includes('--check')) {
  const was = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  if (was !== text) {
    console.error(`${path.relative(process.cwd(), file)} устарел: pnpm build:besplatnye-opornye`);
    process.exit(1);
  }
  console.log('Бесплатные блоки опорных задач: список свежий.');
} else {
  fs.writeFileSync(file, text);
  console.log(
    `Бесплатные блоки опорных задач: ${Object.values(itog).flat().length} в ${Object.keys(itog).length} разделах.`,
  );
}
