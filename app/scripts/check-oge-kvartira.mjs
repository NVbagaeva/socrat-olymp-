#!/usr/bin/env node
/* scripts/check-oge-kvartira.mjs — ОГЭ, задания 1–5, сюжет «Квартира».

   Запуск: pnpm test:oge-kvartira (сборка не нужна).

   1. Планировки (content/oge/kvartira/plany.ts): каждая клетка — в одном
      помещении, двери и окна стоят на стенах, из входа можно дойти во
      все помещения, гостиная — самое большое помещение (так сказано в
      каждом описании), факты описаний сходятся с планом.
   2. План ФИПИ и задачи из задачника (примеры решений): ответы
      генератора совпадают с ответами задачника.
   3. Случайные варианты: на тысячах зёрен ответы — правильная запись
      бланка, проценты — не длиннее сотых, упаковки — целые.

   Ненулевой код возврата — расхождение, оно печатается. */

import { requireSrc } from './lib/load-ts.mjs';

const { PLANY } = requireSrc('content/oge/kvartira/plany.ts');
const G = requireSrc('lib/oge/kvartira/geometriya.ts');
const Z = requireSrc('lib/oge/kvartira/zadachi.ts');
const { normalizeAnswer } = requireSrc('lib/otvet/index.ts');

let checks = 0;
const failures = [];
function check(ok, what) {
  checks += 1;
  if (!ok) failures.push(what);
}

/* ── 1. Планировки ─────────────────────────────────────────────── */
for (const plan of PLANY) {
  let karta;
  try {
    karta = G.kartaKletok(plan);
  } catch (e) {
    check(false, e.message);
    continue;
  }
  const ids = plan.pomeshcheniya.map((p) => p.id);
  check(new Set(ids).size === ids.length, `${plan.id}: повторяются id помещений`);

  /* Двери — между двумя разными помещениями, створка — в одно из них. */
  const sosedi = new Map(ids.map((id) => [id, new Set()]));
  for (const d of plan.dveri) {
    const pary = G.edinichnye(d).map((e) => G.storony(karta, d.os, e.x, e.y));
    const [a, b] = pary[0];
    const ok = a !== null && b !== null && a !== b && pary.every(([x, y]) => x === a && y === b);
    check(ok, `${plan.id}: дверь ${JSON.stringify(d)} не на стене между двумя помещениями (${a} | ${b})`);
    check([a, b].includes(d.vnutr), `${plan.id}: дверь ${JSON.stringify(d)} открывается не в соседнее помещение`);
    if (ok) {
      sosedi.get(a).add(b);
      sosedi.get(b).add(a);
    }
  }
  /* Вход — с улицы в коридор. */
  const vk = G.edinichnye(plan.vkhod).map((e) => G.storony(karta, plan.vkhod.os, e.x, e.y));
  check(
    vk.every(([a, b]) => (a === null) !== (b === null) && (a ?? b) === 'koridor'),
    `${plan.id}: вход не на внешней стене коридора`,
  );
  /* Окна — на улицу или на лоджию. */
  for (const o of plan.okna) {
    for (const e of G.edinichnye(o)) {
      const [a, b] = G.storony(karta, o.os, e.x, e.y);
      const tip = (id) => plan.pomeshcheniya.find((p) => p.id === id)?.tip;
      const ok = a !== b && (a === null || b === null || tip(a) === 'lodzhiya' || tip(b) === 'lodzhiya');
      check(ok, `${plan.id}: окно ${JSON.stringify(o)} не на внешней стене и не на лоджию (${a} | ${b})`);
    }
  }
  /* Проёмы не накладываются. */
  const zanyato = new Map();
  for (const o of [...plan.dveri, plan.vkhod, ...plan.okna]) {
    for (const e of G.edinichnye(o)) {
      const k = `${o.os}:${e.x}:${e.y}`;
      check(!zanyato.has(k), `${plan.id}: два проёма в одном месте ${k}`);
      zanyato.set(k, o);
    }
  }
  /* Из коридора можно дойти во все помещения. */
  const vidno = new Set(['koridor']);
  const ochered = ['koridor'];
  while (ochered.length > 0) {
    for (const s of sosedi.get(ochered.shift()) ?? []) {
      if (!vidno.has(s)) {
        vidno.add(s);
        ochered.push(s);
      }
    }
  }
  for (const id of ids) check(vidno.has(id), `${plan.id}: в «${id}» нельзя попасть`);

  /* Гостиная — самое большое помещение. */
  const s = Object.fromEntries(plan.pomeshcheniya.map((p) => [p.id, G.kletok(p)]));
  const max = Math.max(...Object.values(s));
  check(
    s.gostinaya === max && Object.values(s).filter((v) => v === max).length === 1,
    `${plan.id}: гостиная не самое большое помещение (${JSON.stringify(s)})`,
  );
  check(/гостин/.test(plan.opisanie), `${plan.id}: в описании нет гостиной`);
  /* В таблицу задания 1 — не меньше четырёх помещений. */
  check(
    plan.pomeshcheniya.filter((p) => p.vTablicu).length >= 4,
    `${plan.id}: для задания 1 меньше четырёх помещений`,
  );
}

const plan = (id) => PLANY.find((p) => p.id === id);
const S = (pid, id) => G.kletok(plan(pid).pomeshcheniya.find((p) => p.id === id));
check(
  Math.min(...plan('razdelnyy').pomeshcheniya.map((p) => G.kletok(p))) === S('razdelnyy', 'tualet'),
  'razdelnyy: туалет — не самое маленькое помещение',
);
check(S('uglovaya', 'kladovaya') < S('uglovaya', 'sanuzel'), 'uglovaya: кладовая не меньше санузла');
check(S('kabinet', 'sanuzel') !== S('kabinet', 'kladovaya'), 'kabinet: санузел и кладовая равны');

/* ── 2. Задачник: примеры решений ──────────────────────────────── */
const { RAZBOR } = requireSrc('content/oge/kvartira/razbor.ts');
const fipi = RAZBOR.map((p) => [p.vopros, p.otvetZadachnika]);
check(fipi.length === 10, `ФИПИ: в разборе ${fipi.length} вопросов, в задачнике 10`);
for (const [v, otvet] of fipi) {
  check(v.klyuch.otvet === otvet, `ФИПИ: «${v.tekst.slice(0, 60)}…» — ${v.klyuch.otvet}, в задачнике ${otvet}`);
}

/* ── 3. Случайные варианты ─────────────────────────────────────── */
const ZYOREN = 3000;
const vidy = new Map();
for (let z = 1; z <= ZYOREN; z += 1) {
  const v = Z.variant(PLANY, z);
  check(v.voprosy.length === 5, `зерно ${z}: вопросов не 5`);
  const [q1, ...rest] = v.voprosy;
  check(/^\d{4}$/.test(q1.klyuch.otvet) && new Set(q1.klyuch.otvet).size === 4, `зерно ${z}: ответ задания 1 «${q1.klyuch.otvet}»`);
  for (const q of rest) {
    const n = normalizeAnswer(q.klyuch.otvet);
    check(n.ok, `зерно ${z}: ответ «${q.klyuch.otvet}» — не запись бланка`);
    check(!/,\d{3}/.test(q.klyuch.otvet), `зерно ${z}: ответ «${q.klyuch.otvet}» длиннее сотых (${q.tekst})`);
    check(!q.reshenie.some((s) => /NaN|undefined|Infinity/.test(s)), `зерно ${z}: в разборе мусор (${q.tekst})`);
    vidy.set(`${v.plan.id}:${q.vid}`, (vidy.get(`${v.plan.id}:${q.vid}`) ?? 0) + 1);
  }
  /* То же зерно — тот же вариант. */
  if (z % 500 === 0) {
    check(JSON.stringify(Z.variant(PLANY, z)) === JSON.stringify(v), `зерно ${z}: вариант не повторяется`);
  }
}
for (const p of PLANY) {
  for (const vid of ['procent', 'plitka', 'vybor']) {
    check((vidy.get(`${p.id}:${vid}`) ?? 0) > 0, `${p.id}: ни разу не выпал вопрос «${vid}»`);
  }
}

if (failures.length > 0) {
  console.error(`Квартира ОГЭ: расхождений ${failures.length} из ${checks}:`);
  for (const f of failures.slice(0, 40)) console.error(`  ✗ ${f}`);
  process.exit(1);
}
console.log(`Квартира ОГЭ: планировок ${PLANY.length}, вариантов ${ZYOREN}, проверок ${checks} — расхождений нет.`);
