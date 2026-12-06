/* scripts/check-zadanie20.mjs — задачи раздела «Задачи на числа и их
   свойства» (задание 19, номер хранения 20) проверены перебором.

   Задачи на числа легко испортить, поменяв одно число: пример перестаёт
   подходить, оценка — быть точной. Поэтому у каждой задачи раздела
   (разборы глав, задачи тренажёра, опорные задачи, вариации генератора)
   есть решатель в scripts/verify_chisla/: он заново находит ответ
   каждого пункта перебором и проверяет пример из решения.

   Что проверяется:
   - у каждой задачи есть решатель, у каждого решателя — задача;
   - ответ каждого пункта (да/нет, число, список) совпадает с перебором;
   - пример из решения (поле primer) удовлетворяет условию и даёт
     заявленное значение; пример обязателен у ответа «да» и у пунктов
     «наибольшее/наименьшее»;
   - у каждого из 12 методов не меньше пяти задач тренажёра;
   - у каждого пункта есть подсказки, «Как догадаться» и запись;
   - опорные задачи: ответ совпадает с пересчётом; в блоке 10 задач;
   - вариации генератора: каждая прошла свой решатель.

   pnpm test:zadanie20            — проверка, код 1 при расхождениях;
   pnpm test:zadanie20 --otchet   — ещё и таблица в docs/zadanie20-proverka.md. */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireSrc } from './lib/load-ts.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..', '..');

const { GLAVY_20: VSE_GLAVY } = requireSrc('content/teoriya20');

/* --glava m01,m02 — проверить только эти главы (пока пишутся остальные). */
const iGlava = process.argv.indexOf('--glava');
const TOLKO = iGlava === -1 ? null : new Set(process.argv[iGlava + 1].split(','));
const GLAVY_20 = TOLKO === null ? VSE_GLAVY : VSE_GLAVY.filter((g) => TOLKO.has(g.id));
const { BLOKI_OPORNYH20 } = requireSrc('lib/zadanie20/opornye');
const { SEMEYSTVA_20 } = requireSrc('lib/zadanie20/semeystva');

const RESHATELI = {};
const papka = path.join(HERE, 'verify_chisla');
for (const f of fs.readdirSync(papka).sort()) {
  if (!/^m\d\d\.mjs$|^oformlenie\.mjs$/.test(f)) continue;
  const mod = await import(path.join(papka, f));
  for (const [id, r] of Object.entries(mod.default)) {
    if (RESHATELI[id] !== undefined) throw new Error(`Решатель ${id} задан дважды`);
    RESHATELI[id] = { ...r, fail: f };
  }
}
const { default: OPORNYE_RESH } = await import(path.join(papka, 'opornye.mjs'));
const { default: SEMEYSTVA_RESH } = await import(path.join(papka, 'semeystva.mjs'));

const oshibki = [];
const fail = (msg) => oshibki.push(msg);
const otchet = [];

/* ── Сравнение ответов ─────────────────────────────────────────────── */

const kanon = (v) => JSON.stringify(v);
const sortKanon = (arr) => [...arr].map(kanon).sort();

function nod(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

/** Ответ пункта из данных → значение для сравнения с решателем. */
function znachenieOtveta(o) {
  if (o.vid === 'danet') return o.da;
  if (o.vid === 'chislo') return o.q === undefined || o.q === 1 ? o.p : [o.p, o.q];
  return o.znachenie;
}

function sovpadaet(o, r) {
  if (o.vid === 'danet') return r === o.da;
  if (o.vid === 'chislo') {
    const q = o.q ?? 1;
    if (typeof r === 'number') return q === 1 && r === o.p;
    if (Array.isArray(r) && r.length === 2) return r[0] * q === o.p * r[1];
    return false;
  }
  if (!Array.isArray(r) || r.length !== o.znachenie.length) return false;
  return kanon(sortKanon(r)) === kanon(sortKanon(o.znachenie));
}

const pokaz = (v) => (typeof v === 'boolean' ? (v ? 'да' : 'нет') : kanon(v));

/* ── Задачи глав ──────────────────────────────────────────────────── */

const vseZadachi = [];
for (const g of GLAVY_20) {
  if (g.razbor !== undefined) vseZadachi.push({ z: g.razbor, gde: `${g.id} · разбор` });
  for (const z of g.zadachi ?? []) vseZadachi.push({ z, gde: `${g.id} · тренажёр` });
}

const ids = new Set();
for (const { z, gde } of vseZadachi) {
  if (ids.has(z.id)) fail(`${z.id}: id повторяется`);
  ids.add(z.id);
  if (z.punkty.length !== 3) fail(`${z.id}: пунктов не три`);
  const r = RESHATELI[z.id];
  if (r === undefined) {
    fail(`${z.id} (${gde}): нет решателя в scripts/verify_chisla/`);
    continue;
  }
  let reshenie;
  try {
    reshenie = r.reshit();
  } catch (e) {
    fail(`${z.id}: решатель упал — ${e.message}`);
    continue;
  }
  const stroka = { id: z.id, gde, nazvanie: z.nazvanie, otvety: [], proverka: r.proverka };
  for (const p of z.punkty) {
    const b = p.bukva;
    if (p.podskazki.length === 0) fail(`${z.id} ${b}): нет подсказок`);
    if (p.dogadatsya.length === 0) fail(`${z.id} ${b}): нет «Как догадаться»`);
    if (p.zapis.length === 0) fail(`${z.id} ${b}): нет записи решения`);
    if (!(b in reshenie)) fail(`${z.id} ${b}): решатель не дал ответа`);
    else if (!sovpadaet(p.otvet, reshenie[b])) {
      fail(
        `${z.id} ${b}): в задаче ${pokaz(znachenieOtveta(p.otvet))}, перебор даёт ${pokaz(reshenie[b])}`,
      );
    }
    if (p.otvet.vid === 'chislo' && p.otvet.q !== undefined) {
      if (p.otvet.q <= 0 || nod(p.otvet.p, p.otvet.q) !== 1)
        fail(`${z.id} ${b}): дробь не несократимая`);
    }
    const nuzhenPrimer = (p.otvet.vid === 'danet' && p.otvet.da) || p.otvet.vid === 'chislo';
    if (nuzhenPrimer && p.primer === undefined) fail(`${z.id} ${b}): нет примера (primer)`);
    if (p.primer !== undefined) {
      const pr = r.primer?.[b];
      if (pr === undefined) fail(`${z.id} ${b}): у решателя нет проверки примера`);
      else {
        let ok = false;
        try {
          ok = pr(p.primer, znachenieOtveta(p.otvet));
        } catch (e) {
          fail(`${z.id} ${b}): проверка примера упала — ${e.message}`);
        }
        if (!ok) fail(`${z.id} ${b}): пример ${kanon(p.primer)} не подходит`);
      }
    }
    stroka.otvety.push(`${b}) ${p.otvetTekst}`);
  }
  otchet.push(stroka);
}

for (const id of Object.keys(RESHATELI)) {
  if (TOLKO !== null && !TOLKO.has(id.split('-')[0])) continue;
  if (!ids.has(id)) fail(`Решатель ${id} (${RESHATELI[id].fail}) без задачи`);
}

/* Минимум пять задач тренажёра на метод (по главному методу задачи). */
for (let m = 1; m <= 12 && TOLKO === null; m += 1) {
  const n = GLAVY_20.filter((g) => g.metod === m).flatMap((g) => g.zadachi).length;
  if (n < 5) fail(`Метод ${m}: задач тренажёра ${n}, нужно не меньше 5`);
}

/* Схема ответов не угадывается: в каждой главе метода среди задач
   тренажёра пункт а) хотя бы дважды отвечается «нет», и схем «а/б»
   не меньше трёх. Иначе ученик выучит «а — да, б — нет». */
const danet = (p) => (p.otvet.vid === 'danet' ? (p.otvet.da ? 'да' : 'нет') : p.otvet.vid);
for (const g of GLAVY_20) {
  if (g.metod === undefined || (TOLKO !== null && !TOLKO.has(g.id))) continue;
  const aNet = g.zadachi.filter((z) => danet(z.punkty[0]) === 'нет').length;
  const skhemy = new Set(g.zadachi.map((z) => `${danet(z.punkty[0])}/${danet(z.punkty[1])}`));
  if (aNet < 2) fail(`Глава ${g.id}: пункт а) с ответом «нет» у ${aNet} задач, нужно не меньше 2`);
  if (skhemy.size < 3)
    fail(
      `Глава ${g.id}: схем ответов а/б ${skhemy.size} (${[...skhemy].join(', ')}), нужно не меньше 3`,
    );
}

/* ── Опорные ─────────────────────────────────────────────────────── */

let opornyh = 0;
for (const b of TOLKO === null || TOLKO.has('opornye') ? BLOKI_OPORNYH20 : []) {
  if (b.zadachi.length !== 10) fail(`Опорные ${b.slug}: задач ${b.zadachi.length}, нужно 10`);
  for (const z of b.zadachi) {
    opornyh += 1;
    const r = OPORNYE_RESH[z.id];
    if (r === undefined) {
      fail(`Опорная ${z.id}: нет пересчёта в verify_chisla/opornye.mjs`);
      continue;
    }
    const v = r();
    if (Math.abs(v - z.answer) > 1e-9) fail(`Опорная ${z.id}: ответ ${z.answer}, пересчёт ${v}`);
  }
}

/* ── Генератор ───────────────────────────────────────────────────── */

let variacij = 0;
/* Семейства, где пункт а) хотя бы в одной вариации отвечается «нет». */
const sANet = new Set();
for (const s of TOLKO === null || TOLKO.has('semeystva') ? SEMEYSTVA_20 : []) {
  const rs = SEMEYSTVA_RESH[s.id];
  if (rs === undefined) {
    fail(`Генератор ${s.id}: нет решателя в verify_chisla/semeystva.mjs`);
    continue;
  }
  if (s.params.length === 0) fail(`Генератор ${s.id}: нет ни одной вариации`);
  for (const params of s.params) {
    variacij += 1;
    const z = s.sobrat(params);
    if (z.metody[0] !== s.metod) fail(`Генератор ${s.id}: главный метод задачи не ${s.metod}`);
    const r = rs.reshit(params);
    if (danet(z.punkty[0]) === 'нет') sANet.add(s.id);
    for (const p of z.punkty) {
      if (!sovpadaet(p.otvet, r[p.bukva])) {
        fail(
          `Генератор ${s.id} ${kanon(params)} ${p.bukva}): ответ ${pokaz(znachenieOtveta(p.otvet))}, перебор ${pokaz(r[p.bukva])}`,
        );
      }
      const nuzhen = (p.otvet.vid === 'danet' && p.otvet.da) || p.otvet.vid === 'chislo';
      if (nuzhen && p.primer === undefined)
        fail(`Генератор ${s.id} ${kanon(params)} ${p.bukva}): нет примера`);
      if (
        p.primer !== undefined &&
        !rs.primer[p.bukva](p.primer, znachenieOtveta(p.otvet), params)
      ) {
        fail(`Генератор ${s.id} ${kanon(params)} ${p.bukva}): пример не подходит`);
      }
    }
  }
}

if (TOLKO === null || TOLKO.has('semeystva')) {
  if (sANet.size < 8)
    fail(
      `Генератор: пункт а) с ответом «нет» есть только в ${sANet.size} семействах из ${SEMEYSTVA_20.length}, нужно не меньше 8`,
    );
}

/* ── Итог ────────────────────────────────────────────────────────── */

if (process.argv.includes('--otchet')) {
  const strok = [
    '# Задание 19: проверка ответов перебором',
    '',
    'Собрано скриптом `pnpm test:zadanie20 --otchet` (app/scripts/check-zadanie20.mjs).',
    'Каждая строка — задача раздела, её ответы и чем они подтверждены.',
    '',
    '| Задача | Где | Сюжет | Ответы | Чем проверено |',
    '|---|---|---|---|---|',
    ...otchet.map(
      (s) =>
        `| ${s.id} | ${s.gde} | ${s.nazvanie} | ${s.otvety.join('; ').replace(/\|/g, '\\|')} | ${s.proverka} |`,
    ),
    '',
    `Опорных задач: ${opornyh}, у каждой ответ пересчитан (scripts/verify_chisla/opornye.mjs).`,
    '',
    `Вариаций генератора: ${variacij}, каждая прошла решатель своего семейства (lib/zadanie20/semeystva.ts).`,
    '',
  ];
  fs.writeFileSync(path.join(ROOT, 'docs', 'zadanie20-proverka.md'), strok.join('\n'));
}

if (oshibki.length > 0) {
  console.error(`check-zadanie20: ${oshibki.length} расхождений`);
  for (const o of oshibki) console.error(`  ${o}`);
  process.exit(1);
}
console.log(
  `check-zadanie20: задач ${otchet.length}, опорных ${opornyh}, вариаций генератора ${variacij} — всё сходится с перебором`,
);
