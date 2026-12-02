#!/usr/bin/env node
/* scripts/check-tarify-tseny.mjs — цены в базе те же, что на сайте.

   Запуск: pnpm test:tarify-tseny

   Цену платежа считает база (tarif_tsena в миграции тарифов), а
   страница тарифов показывает цены из lib/tarify/config.ts. Скрипт
   сверяет их: цена за 30 дней, цена «До ЕГЭ» без флага price_ladder,
   каждая ступень лесенки (с флагом) с датой, дата конца продаж «До
   ЕГЭ» и последний день доступа. Поменяли цену в
   config.ts — поменяйте её новой миграцией, иначе проверка упадёт. */

import fs from 'node:fs';
import path from 'node:path';
import { requireSrc, APP } from './lib/load-ts.mjs';

const C = requireSrc('lib/tarify/config.ts');
const dir = path.join(APP, '..', 'supabase', 'migrations');
/* Действует последняя миграция, где задана tarif_tsena. */
const files = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith('.sql'))
  .sort()
  .filter((f) =>
    fs.readFileSync(path.join(dir, f), 'utf8').includes('function public.tarif_tsena('),
  );
if (files.length === 0) {
  console.error('Нет миграции с tarif_tsena.');
  process.exit(1);
}
const file = files.at(-1);
const sql = fs.readFileSync(path.join(dir, file), 'utf8');
const body = sql.slice(sql.indexOf('function public.tarif_tsena('));
const tsenaSql = body.slice(0, body.indexOf('$$;'));

const problems = [];
const est = (text, what) => {
  if (!tsenaSql.includes(text)) problems.push(`${what}: в ${file} нет «${text}»`);
};

/* Один тариф (миграция …_tarif_odin.sql): за 30 дней и «До ЕГЭ» без
   флага price_ladder — одна цена для всех ролей. */
est(`when p_srok = 'd30' then ${C.TSENA_30}`, 'один тариф, 30 дней');
est(
  `when not public.flag('price_ladder') then ${C.TSENA_DO_EGE}`,
  'один тариф, «До ЕГЭ» без ступеней',
);
for (const rol of ['uchenik', 'repetitor']) {
  if (C.PLATNYE[rol].tsena30 !== C.TSENA_30)
    problems.push(`${rol}: цена за 30 дней на сайте не ${C.TSENA_30}`);
}

/* Лесенка — с флагом price_ladder: ступени базы те же, что LESENKA. */
const SQL_IMYA = { uchenik: 'uchenik', repetitor: 'repetitor' };
for (const [rol, lesenka] of Object.entries(C.LESENKA)) {
  const nazv = C.PLATNYE[rol].nazvanie;
  const vetka = tsenaSql.slice(tsenaSql.indexOf(`when p_tarif = '${SQL_IMYA[rol]}' then case`));
  const konets = vetka.indexOf(' end') + 4;
  const stupeni = vetka.slice(0, konets);
  const [pervaya, ...ostalnye] = lesenka;
  for (const st of ostalnye) {
    if (!stupeni.includes(`when p_data >= date '${st.s}' then ${st.tsena}`))
      problems.push(`${nazv}, лесенка «До ЕГЭ» с ${st.s}: в базе не ${st.tsena}`);
  }
  if (!stupeni.includes(`else ${pervaya.tsena} end`))
    problems.push(`${nazv}, лесенка «До ЕГЭ» с ${pervaya.s}: в базе не ${pervaya.tsena}`);
  const vBaze = (stupeni.match(/when p_data >= date/g) ?? []).length;
  if (vBaze !== ostalnye.length)
    problems.push(`${nazv}: ступеней в базе ${vBaze + 1}, на сайте ${lesenka.length}`);
}
est(`p_data >= date '${C.DO_EGE_KONETS_PRODAZH}' then null`, 'конец продаж «До ЕГЭ»');

const doEge = new Date(`${C.DO_EGE.data}T00:00:00+03:00`);
doEge.setUTCDate(doEge.getUTCDate() + 1);
const sledDen = new Date(doEge.getTime() + 3 * 3600 * 1000).toISOString().slice(0, 10);
/* Конец срока задаёт tarif_do_ege — в любой миграции, где она есть. */
const vseSql = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith('.sql'))
  .map((f) => fs.readFileSync(path.join(dir, f), 'utf8'))
  .join('\n');
if (!vseSql.includes(`timestamptz '${sledDen} 00:00:00+03'`))
  problems.push(`последний день «До ЕГЭ» ${C.DO_EGE.data}: в базе нет конца ${sledDen} 00:00 МСК`);

/* Цены и бесплатные генераторы в письмах (infra/lite/notifier/seriya.mjs). */
{
  const { pathToFileURL } = await import('node:url');
  const seriya = await import(
    pathToFileURL(path.join(APP, '..', 'infra/lite/notifier/seriya.mjs')).href
  );
  if (seriya.TSENY.d30 !== C.TSENA_30)
    problems.push(`письма: 30 дней — ${seriya.TSENY.d30}, на сайте ${C.TSENA_30}`);
  if (seriya.TSENY.ege !== C.TSENA_DO_EGE)
    problems.push(`письма: до ЕГЭ — ${seriya.TSENY.ege}, на сайте ${C.TSENA_DO_EGE}`);
  const nomera = C.nomeraGeneratorov().replace(/\s+/g, ' ');
  const vPismah = seriya.BESPLATNYE_GENERATORY.replace(/^№/, '').replace(' и ', ', ');
  if (nomera.replace(/^№/, '') !== vPismah)
    problems.push(
      `письма: бесплатные генераторы «${seriya.BESPLATNYE_GENERATORY}», на сайте «${nomera}»`,
    );
}

if (problems.length) {
  console.error('Цены базы и сайта расходятся:');
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`Цены базы (${file}) и сайта совпадают.`);
