#!/usr/bin/env node
/* scripts/check-tarify.mjs — тарифы: единый конфиг и выключенная оплата.

   Часть 1 — конфиг (lib/tarify/config.ts), без сборки:
     — цены за 30 дней и ступени «До ЕГЭ» — утверждённые числа;
     — цена «До ЕГЭ» по ступеням только снижается, а за месяц до
       экзамена срок не продаётся;
     — в каждой плашке 5–7 пунктов «входит» и 1–2 «нет»;
     — в каждой плашке и в таблице сравнения есть методические подсказки.

   Часть 2 — готовый экспорт out/ (после pnpm build), если он есть:
     — /tarify/ собрана, ссылка «Тарифы» есть в шапке и подвале главной;
     — флаг NEXT_PUBLIC_PAYMENTS_ENABLED выключен — значит, во всём
       сайте нет ни одной активной кнопки оплаты: ни ссылки на
       регистрацию с тарифом, ни кнопки data-oplata="vklyuchena";
       кнопки оплаты на /tarify/ все неактивны (disabled);
     — разметки Offer нет (страницу /oferta/ и ссылки на неё проверяет
       scripts/check-oferta.mjs);
     — «мягкой стены» нет нигде, кроме служебной витрины.

   Запуск: node scripts/check-tarify.mjs (после сборки — обе части). */

import fs from 'node:fs';
import path from 'node:path';
import { APP, requireSrc } from './lib/load-ts.mjs';

const problems = [];
const fail = (text) => problems.push(text);

/* ── Часть 1: конфиг ──────────────────────────────────────────── */

const config = requireSrc('lib/tarify/config.ts');
const { PLATNYE, BESPLATNO, PROBNYY, KLASS_MAKS, PODSKAZKI } = config;

/* Один тариф (решение владельца от 02.12.2026): 890 ₽ за 30 дней и
   3 490 ₽ «До ЕГЭ» для ученика и учителя. Лесенка и пробный — за
   флагами, по умолчанию выключены (config.FLAGI). */
if (config.TSENA_30 !== 890 || config.TSENA_DO_EGE !== 3490) {
  fail(`один тариф: ${config.TSENA_30} / ${config.TSENA_DO_EGE}, утверждено 890 / 3490`);
}
if (config.FLAGI.priceLadder || config.FLAGI.trial7Days) {
  fail('флаги price_ladder и trial_7_days должны быть выключены в обычной сборке');
}
for (const rol of ['uchenik', 'repetitor']) {
  const tarif = PLATNYE[rol];
  if (tarif.tsena30 !== 890) fail(`${rol}: цена за 30 дней ${tarif.tsena30}, утверждено 890`);
  if (JSON.stringify(tarif.doEge.map((s) => s.tsena)) !== '[3490]') {
    fail(
      `${rol}: «До ЕГЭ» ${tarif.doEge.map((s) => s.tsena).join(', ')}, утверждено 3490 без ступеней`,
    );
  }
}
/* Лесенка за флагом — прежние утверждённые числа, только снижается. */
const LESENKA_UTV = {
  uchenik: [1990, 1590, 1290, 990, 690],
  repetitor: [4990, 3990, 2990, 2290, 1590],
};
for (const [rol, zhdyom] of Object.entries(LESENKA_UTV)) {
  const l = config.LESENKA[rol];
  if (JSON.stringify(l.map((s) => s.tsena)) !== JSON.stringify(zhdyom)) {
    fail(`${rol}: лесенка ${l.map((s) => s.tsena).join(', ')}, утверждено ${zhdyom.join(', ')}`);
  }
  for (let i = 1; i < l.length; i++) {
    if (l[i].tsena >= l[i - 1].tsena) fail(`${rol}: ступень ${l[i].s} не дешевле предыдущей`);
    if (l[i].s <= l[i - 1].s) fail(`${rol}: ступени лесенки не по порядку дат`);
  }
}

const SLUCHAI = [
  ['uchenik', '2026-11-11', 3490],
  ['uchenik', '2027-05-31', 3490],
  ['uchenik', '2027-06-01', null],
  ['repetitor', '2026-12-15', 3490],
  ['repetitor', '2027-06-30', null],
];
for (const [rol, data, zhdyom] of SLUCHAI) {
  const est = config.tsenaDoEge(rol, data);
  if (est !== zhdyom) fail(`tsenaDoEge(${rol}, ${data}) = ${est}, ждали ${zhdyom}`);
}
if (config.tsena('uchenik', 'd30', '2027-06-15') !== 890) {
  fail('30 дней должны продаваться и после окончания продаж «До ЕГЭ»');
}
if (config.rubli(1990) !== '1 990 ₽') fail(`rubli(1990) = ${config.rubli(1990)}`);

if (
  BESPLATNO.trenazherVDen !== 10 ||
  BESPLATNO.variantovOnlayn !== 1 ||
  BESPLATNO.generatorProbnyh !== 1
) {
  fail('лимиты бесплатного доступа не совпадают с утверждёнными (10 / 1 / 1)');
}
/* Бесплатные навсегда — по кодам разделов (решение владельца от 02.12.2026):
   планиметрия, стереометрия, вероятность, текстовые задачи. Номера хранения
   выводятся из кодов, а не пишутся отдельно. */
const UTVERZHDENO = ['planimetriya', 'stereometriya', 'veroyatnost', 'tekstovye-zadachi'];
if (JSON.stringify(BESPLATNO.generatorKody) !== JSON.stringify(UTVERZHDENO)) {
  fail(`бесплатные генераторы: ${BESPLATNO.generatorKody.join(', ')}, утверждено ${UTVERZHDENO.join(', ')}`);
}
if (JSON.stringify(BESPLATNO.generatorNomera) !== JSON.stringify(['1', '3', '4', '11'])) {
  fail(`номера хранения бесплатных генераторов (${BESPLATNO.generatorNomera.join(', ')}) не выводятся из кодов разделов`);
}
if (PROBNYY.dney !== 7 || PROBNYY.raz !== 1) fail('пробный доступ — 7 дней, один раз');
if (KLASS_MAKS !== 30) fail('класс репетитора — до 30 учеников');

for (const rol of ['uchenik', 'repetitor']) {
  for (const plashka of config.plashki(rol)) {
    const kto = `${rol}/${plashka.id}`;
    if (plashka.vhodit.length < 5 || plashka.vhodit.length > 7) {
      fail(`${kto}: пунктов «входит» ${plashka.vhodit.length}, нужно 5–7`);
    }
    if (plashka.net.length < 1 || plashka.net.length > 2) {
      fail(`${kto}: серых пунктов ${plashka.net.length}, нужно 1–2`);
    }
    if (!plashka.vhodit.some((punkt) => /подсказ/i.test(punkt))) {
      fail(`${kto}: нет пункта про методические подсказки`);
    }
  }
}
/* Три колонки страницы (KOLONKI): 5–7 пунктов, подсказки в каждой, 1–2 серых. */
const ids = config.KOLONKI.map((k) => k.id).join(',');
if (ids !== 'besplatno,d30,ege') fail(`колонки тарифов: ${ids}, ждали besplatno,d30,ege`);
for (const k of config.KOLONKI) {
  if (k.vhodit.length < 5 || k.vhodit.length > 7)
    fail(`колонка ${k.id}: пунктов ${k.vhodit.length}, нужно 5–7`);
  if (k.net.length < 1 || k.net.length > 2)
    fail(`колонка ${k.id}: серых пунктов ${k.net.length}, нужно 1–2`);
  if (!k.vhodit.some((punkt) => /подсказ/i.test(punkt)))
    fail(`колонка ${k.id}: нет пункта про подсказки`);
  if (!k.vhodit.some((punkt) => /№\d/.test(punkt)) && k.id !== 'ege') {
    fail(`колонка ${k.id}: не названы номера заданий`);
  }
}
if (PODSKAZKI.primery.length !== 3) fail('блок подсказок — три пункта');

/* ── Часть 2: готовый экспорт ─────────────────────────────────── */

const OUT = path.join(APP, 'out');

function htmlFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...htmlFiles(full));
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

let proverenoStranic = 0;
if (!fs.existsSync(path.join(OUT, 'index.html'))) {
  console.log('out/ нет — проверен только конфиг (для полной проверки сначала pnpm build).');
} else {
  if (process.env.NEXT_PUBLIC_PAYMENTS_ENABLED === '1') {
    fail(
      'проверка ждёт сборку с выключенной оплатой: NEXT_PUBLIC_PAYMENTS_ENABLED не должен быть 1',
    );
  }
  const tarify = path.join(OUT, 'tarify', 'index.html');
  if (!fs.existsSync(tarify)) {
    fail('нет out/tarify/index.html');
  } else {
    const html = fs.readFileSync(tarify, 'utf8');
    const knopki = [...html.matchAll(/<(button|a|span)\b[^>]*data-oplata="([a-z]+)"[^>]*>/g)];
    if (knopki.length === 0) fail('/tarify/: не найдено ни одной кнопки оплаты');
    /* Оплата выключена: кнопка — ссылка «Узнать об открытии» на
       Telegram-канал (или старая неактивная кнопка). Ни одной ссылки на
       оплату и ни одного поля почты. */
    for (const [tag, el, sostoyanie] of knopki) {
      const neaktivnaya = el === 'button' && /\sdisabled(=""|\s|>)/.test(tag);
      const vKanal = el === 'a' && /\shref="https:\/\/t\.me\/[^"]+"/.test(tag);
      if (sostoyanie !== 'vyklyuchena' || !(neaktivnaya || vKanal)) {
        fail(`/tarify/: активная кнопка оплаты: ${tag.slice(0, 120)}`);
      }
    }
    if (!html.includes('Узнать об открытии')) fail('/tarify/: нет кнопки «Узнать об открытии»');
    if (!html.includes('Начать заниматься')) fail('/tarify/: нет кнопки «Начать заниматься»');
    if (/<input[^>]+type="email"/.test(html)) fail('/tarify/: на странице есть поле почты');
  }

  const index = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
  const ssylok = (index.match(/href="\/tarify\/"/g) ?? []).length;
  if (ssylok < 2) fail(`главная: ссылок «Тарифы» ${ssylok}, ждали в шапке и подвале`);
  if (!index.includes('Начать бесплатно')) fail('главная: пропала кнопка «Начать бесплатно»');

  for (const file of htmlFiles(OUT)) {
    proverenoStranic++;
    const rel = path.relative(OUT, file);
    const html = fs.readFileSync(file, 'utf8');
    if (html.includes('data-oplata="vklyuchena"')) fail(`${rel}: активная кнопка оплаты`);
    if (/href="\/voyti\/\?[^"]*tarif=/.test(html)) fail(`${rel}: ссылка на оплату тарифа`);
    if (/href="\/oplata\/\?srok=/.test(html)) fail(`${rel}: ссылка на оплату тарифа`);
    if (/"@type":"Offer"/.test(html)) fail(`${rel}: разметка Offer при выключенной оплате`);
    if (html.includes('tf-stena') && !rel.startsWith(`styleguide${path.sep}tarify`)) {
      fail(`${rel}: «мягкая стена» на боевой странице`);
    }
  }
}

if (problems.length > 0) {
  console.error(`Тарифы: ${problems.length} проблем(ы):`);
  for (const p of problems) console.error(`  — ${p}`);
  process.exit(1);
}
console.log(
  `Тарифы: конфиг в порядке${proverenoStranic ? `; страниц проверено: ${proverenoStranic}, активных кнопок оплаты нет` : ''}.`,
);
