#!/usr/bin/env node
/* scripts/check-oge-shiny.mjs — ОГЭ, задания 1–5, сюжет «Шины».

   Запуск: pnpm test:oge-shiny (сборка не нужна).

   1. Модели (content/oge/shiny/modeli.ts): таблицы ровные, диски и
      ширины по возрастанию, заводская шина есть в таблице, в каждом
      столбце есть шины, для каждого вида вопроса есть из чего выбрать.
   2. Задача ФИПИ (примеры решений задачника): ответы генератора
      совпадают с ответами задачника.
   3. Тренажёр задачника «по 5» (20 вариантов, по 7 вопросов): данные
      заведены ниже, каждый вопрос собран генератором и пересчитан здесь
      независимо — в дробных числах, своим способом; слово «увеличится /
      уменьшится», «больше / меньше» совпадает с задачником.
   4. Случайные варианты: на тысячах зёрен каждый ответ пересчитан
      заново, запись бланка проходит proverit, в разборе нет мусора,
      формулы набираются KaTeX, все виды вопросов выпадают.

   Ненулевой код возврата — расхождение, оно печатается. */

import { requireSrc } from './lib/load-ts.mjs';

const { MODELI, MODEL_FIPI } = requireSrc('content/oge/shiny/modeli.ts');
const { RAZBOR } = requireSrc('content/oge/shiny/razbor.ts');
const Z = requireSrc('lib/oge/shiny/zadachi.ts');
const RS = requireSrc('lib/oge/shiny/raschet.ts');
const { proverit } = requireSrc('lib/otvet/tipy.ts');
const { matem } = requireSrc('lib/oge/matem.ts');
const { typeset } = requireSrc('lib/tex.ts');

let checks = 0;
const failures = [];
function check(ok, what) {
  checks += 1;
  if (!ok) failures.push(what);
}

/* ── Независимый пересчёт: дробные миллиметры, без кода генератора ── */
const H = ([b, p]) => (b * p) / 100;
const D = ([b, p, d]) => 2 * H([b, p]) + 25.4 * d;
/** Сравнение с ответом бланка «115,5». */
const ravno = (otvet, x) => Math.abs(Number(otvet.replace(',', '.')) - x) < 1e-6;
const okr = (x, n) => Math.round(x * 10 ** n) / 10 ** n;
const sh = ([b, p, d]) => ({ b, p, d });
const tekst = (s) => `${s[0]}/${s[1]} R${s[2]}`;

/** Ширины из таблицы для диска d — по самой таблице, не через raschet.ts. */
function shirinyIzTablicy(m, d) {
  const i = m.diski.indexOf(d);
  return m.stroki.filter((r) => r.profili[i].length > 0).map((r) => r.b);
}

/** Ответ на вопрос — заново, по виду и данным вопроса. */
function pereschet(m, q) {
  const s = q.shiny.map((x) => [x.b, x.p, x.d]);
  switch (q.vid) {
    case 'naimenshaya':
      return Math.min(...shirinyIzTablicy(m, q.disk));
    case 'naibolshaya':
      return Math.max(...shirinyIzTablicy(m, q.disk));
    case 'vysota':
      return H(s[0]);
    case 'diametr':
      return D(s[0]);
    case 'raznicaDiametrov':
      return Math.abs(D(s[1]) - D(s[0]));
    case 'raznicaRadiusov':
      return Math.abs(D(s[0]) / 2 - D(s[1]) / 2);
    case 'procent': {
      /* Пропорция задачника: x = Dнов · 100 : Dзавод, округлить до десятых. */
      const x = okr((D(s[1]) * 100) / D(s[0]), 1);
      return okr(Math.abs(x - 100), 1);
    }
    default:
      return NaN;
  }
}

/** Слово направления в тексте вопроса — по знаку разницы. */
function napravlenie(q) {
  const s = q.shiny.map((x) => [x.b, x.p, x.d]);
  if (q.vid === 'raznicaDiametrov' || q.vid === 'procent')
    return D(s[1]) > D(s[0]) ? 'увеличится' : 'уменьшится';
  if (q.vid === 'raznicaRadiusov') return D(s[0]) > D(s[1]) ? 'больше' : 'меньше';
  return null;
}

/** Формулы набираются: нет ошибок KaTeX и голых долларов. */
function nabor(s) {
  const html = typeset(matem(s)).replace(/<annotation[\s\S]*?<\/annotation>/g, '');
  return !/katex-error/.test(html) && !/\$/.test(html.replace(/<[^>]+>/g, ''));
}

/* ── 1. Модели ─────────────────────────────────────────────────── */
check(MODELI.length >= 7, `моделей ${MODELI.length}, нужно ФИПИ и не меньше шести своих`);
check(MODELI[0] === MODEL_FIPI, 'первая модель — не ФИПИ');
check(new Set(MODELI.map((m) => m.id)).size === MODELI.length, 'повторяются id моделей');
const vozrastaet = (a) => a.every((x, i) => i === 0 || x > a[i - 1]);
for (const m of MODELI) {
  check(vozrastaet(m.diski), `${m.id}: диски не по возрастанию`);
  check(vozrastaet(m.stroki.map((r) => r.b)), `${m.id}: ширины не по возрастанию`);
  for (const r of m.stroki) {
    check(
      r.profili.length === m.diski.length,
      `${m.id}: в строке ${r.b} не ${m.diski.length} клеток`,
    );
    for (const ps of r.profili)
      check(new Set(ps).size === ps.length, `${m.id}: повтор профиля в строке ${r.b}`);
  }
  const vse = RS.razreshennye(m);
  check(
    vse.some((s) => RS.odna(s, m.zavod)),
    `${m.id}: заводской шины ${tekst([m.zavod.b, m.zavod.p, m.zavod.d])} нет в таблице`,
  );
  for (const d of m.diski)
    check(shirinyIzTablicy(m, d).length > 0, `${m.id}: в столбце ${d} одни прочерки`);
  check(Z.paryRadiusov(m).length > 0, `${m.id}: нет пары шин для вопроса о радиусах`);
  const dlyaProcenta = vse.filter((s) => !RS.odna(s, m.zavod) && Z.procentKhoroshiy(m, s));
  check(dlyaProcenta.length >= 3, `${m.id}: для вопроса о процентах шин ${dlyaProcenta.length}`);
}

/* ── 2. Задача ФИПИ: примеры решений ───────────────────────────── */
check(RAZBOR.length === 7, `ФИПИ: в разборе ${RAZBOR.length} вопросов, в задачнике 7`);
for (const p of RAZBOR) {
  const v = p.vopros;
  check(
    v.klyuch.otvet === p.otvetZadachnika,
    `ФИПИ: «${RS.bezTex(v.tekst).slice(0, 60)}…» — ${v.klyuch.otvet}, в задачнике ${p.otvetZadachnika}`,
  );
  check(
    ravno(p.otvetZadachnika, pereschet(MODEL_FIPI, v)),
    `ФИПИ: пересчёт «${v.vid}» не сходится с задачником`,
  );
}

/* ── 3. Тренажёр задачника «по 5» ──────────────────────────────── */
/* Сторонний задачник 2026 года, «Шины», тренажёр по 5, задания 1–20.
   tablica: «диски|ширина:профили по столбцам», «-» — прочерк.
   min / max — задания 1 и 6 (диск), vysota — 2, diametr и procent —
   4 и 5 (слово задачника и новая шина), radius — 7. */
const ZADACHNIK = [
  {
    n: 1,
    tablica: '14,15,16|185:60/55/-|195:55/55,50/-|205:-/50/50|215:-/-/45',
    zavod: [185, 60, 14],
    min: 16,
    vysota: [205, 55, 15],
    diametr: ['увеличится', [195, 55, 15]],
    procent: ['увеличится', [205, 50, 16]],
    max: 14,
    radius: [[185, 55, 15], 'меньше', [205, 50, 15]],
  },
  {
    n: 2,
    tablica: '13,14,15|165:70/65/-|175:65/65,60/-|185:65,60/60/55|195:60/55/55,50',
    zavod: [165, 70, 13],
    min: 15,
    vysota: [165, 65, 14],
    diametr: ['увеличится', [195, 50, 15]],
    procent: ['увеличится', [175, 60, 14]],
    max: 13,
    radius: [[205, 55, 14], 'больше', [165, 65, 14]],
  },
  {
    n: 3,
    tablica: '16,17,18|205:60/55/-|215:60/55/-|225:55/50/45|235:-/50/45',
    zavod: [215, 60, 16],
    min: 18,
    vysota: [235, 50, 17],
    diametr: ['уменьшится', [225, 50, 17]],
    procent: ['уменьшится', [225, 50, 17]],
    max: 17,
    radius: [[205, 55, 17], 'меньше', [235, 50, 17]],
  },
  {
    n: 4,
    tablica: '15,16,17,18|195:65/60/55/-|205:60/55,60/50/45|215:60/55/50/40,45|225:-/50/50,45/40',
    zavod: [205, 60, 16],
    min: 17,
    vysota: [225, 45, 17],
    diametr: ['уменьшится', [225, 40, 18]],
    procent: ['уменьшится', [225, 40, 18]],
    max: 15,
    radius: [[195, 55, 17], 'больше', [225, 45, 17]],
  },
  {
    n: 5,
    tablica: '16,17,18|215:65/60/-|225:65,60/55/-|235:60/55,50/50',
    zavod: [215, 65, 16],
    min: 17,
    vysota: [275, 70, 16],
    diametr: ['увеличится', [235, 50, 18]],
    procent: ['увеличится', [225, 65, 16]],
    max: 16,
    radius: [[215, 55, 17], 'меньше', [275, 50, 17]],
  },
  {
    n: 6,
    tablica: '16,17,18|205:55/-/-|215:55,50/45/40|225:50,45/45,40/40',
    zavod: [205, 55, 16],
    min: 17,
    vysota: [215, 55, 17],
    diametr: ['увеличится', [225, 45, 17]],
    procent: ['увеличится', [215, 55, 16]],
    max: 18,
    radius: [[205, 45, 17], 'меньше', [215, 55, 17]],
  },
  {
    n: 7,
    tablica: '16,17,18|225:55/50/-|235:55,50/50,45/45|245:-/45/40',
    zavod: [225, 55, 16],
    min: 18,
    vysota: [225, 60, 17],
    diametr: ['увеличится', [235, 45, 18]],
    procent: ['увеличится', [235, 55, 16]],
    max: 16,
    radius: [[215, 55, 17], 'меньше', [225, 60, 17]],
  },
  {
    n: 8,
    tablica: '14,15,16|185:70/65/-|195:70/65,60/60|205:-/60/55,50',
    zavod: [185, 70, 14],
    min: 16,
    vysota: [225, 40, 18],
    diametr: ['увеличится', [195, 60, 15]],
    procent: ['увеличится', [195, 70, 14]],
    max: 14,
    radius: [[205, 60, 17], 'меньше', [235, 55, 17]],
  },
  {
    n: 9,
    tablica: '17,18,19|235:65/60/-|245:65/60,55/50|255:-/55/50,45',
    zavod: [235, 65, 17],
    min: 19,
    vysota: [220, 60, 16],
    diametr: ['увеличится', [255, 50, 19]],
    procent: ['увеличится', [245, 65, 17]],
    max: 18,
    radius: [[220, 60, 16], 'меньше', [245, 55, 16]],
  },
  {
    n: 10,
    tablica: '16,17,18|205:55/50/-|215:50/50,45/-|225:50/45/45,40',
    zavod: [215, 50, 16],
    min: 17,
    vysota: [205, 50, 18],
    diametr: ['увеличится', [225, 45, 17]],
    procent: ['увеличится', [225, 50, 16]],
    max: 16,
    radius: [[205, 50, 18], 'меньше', [225, 55, 18]],
  },
  {
    n: 11,
    tablica: '12,13,14|175:70/65/-|185:-/60/-|195:-/60/-',
    zavod: [175, 70, 12],
    min: 13,
    vysota: [175, 65, 13],
    diametr: ['увеличится', [195, 60, 13]],
    procent: ['увеличится', [175, 65, 13]],
    max: 13,
    radius: [[185, 60, 13], 'меньше', [175, 65, 13]],
  },
  {
    n: 12,
    tablica: '17,18,19|225:60/55/-|245:55/50,45/45|275:50/45/40',
    zavod: [225, 60, 17],
    min: 19,
    vysota: [245, 60, 18],
    diametr: ['увеличится', [275, 40, 19]],
    procent: ['увеличится', [275, 50, 17]],
    max: 17,
    radius: [[245, 60, 18], 'меньше', [275, 55, 18]],
  },
  {
    n: 13,
    tablica: '17,18,20|265:70/65/-|275:70,65/65,60/55|285:65,60/60/50',
    zavod: [265, 70, 17],
    min: 20,
    vysota: [195, 60, 16],
    diametr: ['увеличится', [275, 55, 20]],
    procent: ['увеличится', [275, 70, 17]],
    max: 18,
    radius: [[195, 50, 16], 'меньше', [215, 60, 16]],
  },
  {
    n: 14,
    tablica: '18,19,20|245:45/40/-|265:45,40/30/35,30|275:40/35,30/30',
    zavod: [245, 45, 18],
    min: 20,
    vysota: [265, 50, 17],
    diametr: ['увеличится', [265, 35, 20]],
    procent: ['увеличится', [265, 45, 18]],
    max: 18,
    radius: [[215, 60, 17], 'меньше', [265, 50, 17]],
  },
  {
    n: 15,
    tablica: '17,18,19,20|215:65/60/-/-|225:60/55,60/50/-|235:-/55/50/45',
    zavod: [225, 60, 18],
    min: 19,
    vysota: [235, 55, 18],
    diametr: ['уменьшится', [235, 45, 20]],
    procent: ['уменьшится', [235, 45, 20]],
    max: 17,
    radius: [[215, 60, 18], 'меньше', [235, 55, 18]],
  },
  {
    n: 16,
    tablica: '16,17,18|205:60/55/-|215:60,55/50/45|225:-/45,40/40',
    zavod: [205, 60, 16],
    min: 18,
    vysota: [275, 50, 17],
    diametr: ['уменьшится', [215, 45, 18]],
    procent: ['увеличится', [215, 60, 16]],
    max: 18,
    radius: [[275, 50, 17], 'меньше', [245, 60, 17]],
  },
  {
    n: 17,
    tablica: '14,15,16|185:70/65/-|195:65/65,60/-|205:60/60,55/55,50|215:60/55/50|225:-/50/50',
    zavod: [185, 70, 14],
    min: 15,
    vysota: [185, 65, 15],
    diametr: ['увеличится', [215, 50, 16]],
    procent: ['уменьшится', [205, 55, 15]],
    max: 14,
    radius: [[225, 50, 15], 'меньше', [185, 65, 15]],
  },
  {
    n: 18,
    tablica: '14,15,16|165:70/60,65/-|175:65/60/-|185:60/55/50|195:60/55/45|205:-/-/45',
    zavod: [175, 60, 15],
    min: 16,
    vysota: [165, 70, 14],
    diametr: ['уменьшится', [195, 45, 16]],
    procent: ['увеличится', [195, 55, 15]],
    max: 16,
    radius: [[195, 60, 14], 'больше', [165, 70, 14]],
  },
  {
    n: 19,
    tablica:
      '14,15,16,17|175:70/65/-/-|185:70/60/55/-|195:65/60/50,55/45|205:60/55/50/45|215:-/-/45/40',
    zavod: [185, 60, 15],
    min: 16,
    vysota: [205, 55, 15],
    diametr: ['увеличится', [205, 45, 17]],
    procent: ['увеличится', [205, 45, 17]],
    max: 15,
    radius: [[175, 65, 15], 'больше', [205, 55, 15]],
  },
  {
    n: 20,
    tablica:
      '17,18,19,20|245:70/-/-/-|255:70/65/-/-|265:65/60,65/-/-|275:65/60/55/50|285:-/60/55/50',
    zavod: [265, 60, 18],
    min: 17,
    vysota: [275, 65, 17],
    diametr: ['увеличится', [285, 50, 20]],
    procent: ['увеличится', [285, 50, 20]],
    max: 19,
    radius: [[245, 70, 17], 'меньше', [275, 65, 17]],
  },
];

function modelIzTablicy(n, t, zavod) {
  const [diski, ...stroki] = t.split('|');
  return {
    id: `zadachnik-${n}`,
    imya: `Задачник, вариант ${n}`,
    zavod: sh(zavod),
    diski: diski.split(',').map(Number),
    stroki: stroki.map((r) => {
      const [b, kl] = r.split(':');
      return {
        b: Number(b),
        profili: kl.split('/').map((c) => (c === '-' ? [] : c.split(',').map(Number))),
      };
    }),
  };
}

let zadachZadachnika = 0;
for (const z of ZADACHNIK) {
  const m = modelIzTablicy(z.n, z.tablica, z.zavod);
  check(
    RS.razreshennye(m).some((s) => RS.odna(s, m.zavod)),
    `задачник ${z.n}: заводской шины нет в таблице — опечатка в данных теста`,
  );
  const voprosy = [
    Z.voprosShirina(m, z.min, 'naimenshaya'),
    Z.voprosVysota(sh(z.vysota)),
    Z.voprosDiametr(m),
    Z.voprosRaznicaDiametrov(m, sh(z.diametr[1])),
    Z.voprosProcent(m, sh(z.procent[1])),
    Z.voprosShirina(m, z.max, 'naibolshaya'),
    Z.voprosRaznicaRadiusov(sh(z.radius[0]), sh(z.radius[2])),
  ];
  const slova = [null, null, null, z.diametr[0], z.procent[0], null, z.radius[1]];
  voprosy.forEach((q, i) => {
    zadachZadachnika += 1;
    const x = pereschet(m, q);
    check(
      ravno(q.klyuch.otvet, x),
      `задачник ${z.n}.${i + 1} (${q.vid}): генератор ${q.klyuch.otvet}, пересчёт ${x}`,
    );
    if (slova[i] !== null) {
      check(
        napravlenie(q) === slova[i],
        `задачник ${z.n}.${i + 1}: в задачнике «${slova[i]}», по числам «${napravlenie(q)}»`,
      );
      check(q.tekst.includes(slova[i]), `задачник ${z.n}.${i + 1}: в тексте нет «${slova[i]}»`);
    }
  });
}
check(zadachZadachnika === 140, `задачник: сверено ${zadachZadachnika} задач, ожидалось 140`);

/* ── 4. Случайные варианты ─────────────────────────────────────── */
const ZYOREN = 4000;
const NA_MODEL = 400;
const SLOTY = [
  ['naimenshaya', 'naibolshaya'],
  ['vysota'],
  ['diametr'],
  ['raznicaDiametrov', 'raznicaRadiusov'],
  ['procent'],
];
const vidy = new Map();
let variantov = 0;
let naborProvereno = 0;

function proverkaVarianta(v, z) {
  variantov += 1;
  const m = v.model;
  check(v.voprosy.length === 5, `зерно ${z}: вопросов не 5`);
  v.voprosy.forEach((q, i) => {
    const gde = `зерно ${z}, ${m.id}, задание ${i + 1} (${q.vid})`;
    check(SLOTY[i].includes(q.vid), `${gde}: вид не для этого задания`);
    vidy.set(q.vid, (vidy.get(q.vid) ?? 0) + 1);
    vidy.set(`${m.id}:${q.vid}`, (vidy.get(`${m.id}:${q.vid}`) ?? 0) + 1);

    const x = pereschet(m, q);
    check(Number.isFinite(x) && x > 0, `${gde}: ответ ${x}`);
    check(ravno(q.klyuch.otvet, x), `${gde}: генератор ${q.klyuch.otvet}, пересчёт ${x}`);
    check(
      /^\d+(,\d{1,2})?$/.test(q.klyuch.otvet),
      `${gde}: ответ «${q.klyuch.otvet}» — не конечная дробь до сотых`,
    );
    check(
      proverit(q.klyuch.otvet, q.klyuch).kind === 'right',
      `${gde}: свой ответ не проходит проверку бланка`,
    );
    check(
      proverit(q.klyuch.otvet.replace(',', '.'), q.klyuch).kind === 'right',
      `${gde}: ответ с точкой не принят`,
    );
    check(
      proverit(`${Number(q.klyuch.otvet.replace(',', '.')) + 1}`.replace('.', ','), q.klyuch)
        .kind === 'wrong',
      `${gde}: неверный ответ принят`,
    );

    const vesTekst = [q.tekst, ...q.reshenie].join(' ');
    check(!/NaN|undefined|Infinity|null|\[object/.test(vesTekst), `${gde}: в тексте мусор`);
    check(!/\\/.test(RS.bezTex(q.tekst)), `${gde}: в тексте без TeX остались команды`);
    const n = napravlenie(q);
    if (n !== null) check(q.tekst.includes(n), `${gde}: в тексте нет «${n}»`);

    /* Вопросы о замене шин — не на заводскую и не на шину того же диаметра. */
    if (q.vid === 'raznicaDiametrov' || q.vid === 'procent') {
      check(!RS.odna(q.shiny[1], m.zavod), `${gde}: замена на заводскую шину`);
      check(
        RS.razreshennye(m).some((s) => RS.odna(s, q.shiny[1])),
        `${gde}: новой шины нет в таблице`,
      );
    }
    if (q.vid === 'procent') {
      /* Округление однозначно: до границы «…5» не ближе 0,01 %. */
      const t =
        (D([q.shiny[1].b, q.shiny[1].p, q.shiny[1].d]) * 1000) /
        D([m.zavod.b, m.zavod.p, m.zavod.d]);
      check(
        Math.abs(t - Math.round(t)) <= 0.4 + 1e-9,
        `${gde}: x = ${t / 10} — округление на границе`,
      );
      check(q.klyuch.otvet !== '0', `${gde}: пробег не меняется`);
    }
    if (q.vid === 'raznicaRadiusov') check(q.shiny[0].d === q.shiny[1].d, `${gde}: разные диски`);
    if (q.vid === 'vysota') check(!RS.odna(q.shiny[0], m.zavod), `${gde}: высота заводской шины`);
    if (q.vid === 'naimenshaya' || q.vid === 'naibolshaya') {
      const sh = shirinyIzTablicy(m, q.disk);
      check(new Set(sh).size === sh.length && sh.length > 0, `${gde}: повтор ширин в выборе`);
    }
    /* Набор KaTeX — на каждом 25-м варианте (он медленный). */
    if (variantov % 25 === 1) {
      naborProvereno += 1;
      for (const s of [q.tekst, ...q.reshenie])
        check(nabor(s), `${gde}: формула не набирается: ${s}`);
    }
  });
}

for (let z = 1; z <= ZYOREN; z += 1) {
  const v = Z.variant(MODELI, z);
  proverkaVarianta(v, z);
  if (z % 500 === 0)
    check(
      JSON.stringify(Z.variant(MODELI, z)) === JSON.stringify(v),
      `зерно ${z}: вариант не повторяется`,
    );
}
for (const m of MODELI) {
  for (let z = 1; z <= NA_MODEL; z += 1) {
    const v = Z.variant(MODELI, z, m.id);
    check(v.model.id === m.id, `зерно ${z}: выбрана не та модель`);
    proverkaVarianta(v, z);
  }
  for (const vid of SLOTY.flat())
    check((vidy.get(`${m.id}:${vid}`) ?? 0) > 0, `${m.id}: ни разу не выпал вопрос «${vid}»`);
}
for (const vid of SLOTY.flat()) check((vidy.get(vid) ?? 0) > 0, `ни разу не выпал вопрос «${vid}»`);
/* Условие и разбор ФИПИ тоже набираются. */
for (const s of [
  ...Z.abzacyUsloviya(MODEL_FIPI),
  ...RAZBOR.flatMap((p) => [p.vopros.tekst, ...p.vopros.reshenie]),
]) {
  check(nabor(s), `ФИПИ: формула не набирается: ${s}`);
}

if (failures.length > 0) {
  console.error(`Шины ОГЭ: расхождений ${failures.length} из ${checks}:`);
  for (const f of failures.slice(0, 40)) console.error(`  ✗ ${f}`);
  process.exit(1);
}
console.log(
  `Шины ОГЭ: моделей ${MODELI.length}, задача ФИПИ — ${RAZBOR.length} вопросов, задачник — ${zadachZadachnika} задач, ` +
    `случайных вариантов ${variantov} (набор KaTeX — в ${naborProvereno} вопросах), проверок ${checks} — расхождений нет.`,
);
