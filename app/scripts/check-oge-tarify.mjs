#!/usr/bin/env node
/* scripts/check-oge-tarify.mjs — ОГЭ, задания 1–5, сюжет «Тарифы».

   Запуск: pnpm test:oge-tarify (сборка не нужна).

   1. Сюжеты (content/oge/tarify/syuzhety.ts): значения лежат на линиях
      сетки графика, SMS за год меньше месячного пакета, есть что
      спросить в каждом виде вопроса.
   2. Задачник, примеры решений: ответы разбора ФИПИ совпадают с ответами
      задачника.
   3. Задачник, тренажёры (tren и tren по 5): графики сняты с рисунков,
      ответы посчитаны отдельно от сайта (в задачнике ключа к ним нет) и
      записаны ниже; генератор вопросов должен дать те же ответы.
   4. Случайные варианты: на тысячах зёрен каждый ответ пересчитан здесь
      заново — по тексту и таблицам вопроса, своим кодом; ответ —
      правильная запись бланка и проходит proverit; нет NaN, бесконечных
      дробей и повторов; выпадают все виды вопросов.

   Ненулевой код возврата — расхождение, оно печатается. */

import { requireSrc } from './lib/load-ts.mjs';

const { SYUZHETY, SYUZHET_FIPI } = requireSrc('content/oge/tarify/syuzhety.ts');
const { RAZBOR } = requireSrc('content/oge/tarify/razbor.ts');
const Z = requireSrc('lib/oge/tarify/zadachi.ts');
const Z5 = requireSrc('lib/oge/tarify/zadacha5.ts');
const { normalizeAnswer } = requireSrc('lib/otvet/index.ts');
const { proverit } = requireSrc('lib/otvet/tipy.ts');

let checks = 0;
const failures = [];
function check(ok, what) {
  checks += 1;
  if (!ok) failures.push(what);
}

/* ── Своя арифметика: всё в целых (минуты, сотые ГБ, копейки) ───── */
const c100 = (x) => Math.round(x * 100);
const MES = [
  'январ',
  'феврал',
  'март',
  'апрел',
  'ма',
  'июн',
  'июл',
  'август',
  'сентябр',
  'октябр',
  'ноябр',
  'декабр',
];
/** Номер месяца (0–11) по слову в любом падеже. */
function mesyac(slovo) {
  const w = slovo.toLowerCase();
  const i = MES.findIndex(
    (m, k) =>
      (k === 4 ? /^ма[йяеюё]/.test(w) : w.startsWith(m)) && !(k === 2 && w.startsWith('марш')),
  );
  if (i < 0) throw new Error(`не месяц: ${slovo}`);
  return i;
}
const chisla = (s) =>
  [...s.matchAll(/\d[\d ]*(?:,\d+)?/g)].map((m) =>
    Number(m[0].replace(/ /g, '').replace(',', '.')),
  );
function mesyacPlata(t, minuty, gb) {
  const lm = Math.max(0, minuty - t.minuty);
  const lg = Math.max(0, c100(gb) - c100(t.gb));
  const pak = Math.floor((lg + c100(t.paket) - 1) / c100(t.paket));
  return t.abonplata + lm * t.tsenaMinuty + pak * t.tsenaPaketa;
}
const godPlata = (s, t) => s.minuty.reduce((x, m, i) => x + mesyacPlata(t, m, s.gb[i]), 0);
/** «На сколько процентов» по-своему: в сотых долях процента, только точный ответ. */
function naSkolko(staroe, novoe) {
  const ch = Math.abs(novoe - staroe) * 10000;
  if (ch % staroe !== 0) return NaN;
  return ch / staroe / 100;
}
const blank = (x) => String(Math.round(x * 1e6) / 1e6).replace('.', ',');

/* ── 1. Сюжеты ─────────────────────────────────────────────────── */
const ids = SYUZHETY.map((s) => s.id);
check(new Set(ids).size === ids.length, 'повторяются id сюжетов');
check(SYUZHETY.length >= 6, `сюжетов ${SYUZHETY.length}, нужно ФИПИ + не меньше 5 своих`);
for (const s of SYUZHETY) {
  check(s.minuty.length === 12 && s.gb.length === 12, `${s.id}: не 12 месяцев`);
  const pm = s.shkalaMinut.shag / 2;
  const pg = c100(s.shkalaGb.shag / 2);
  for (const m of s.minuty)
    check(
      m >= 0 && m <= 8 * s.shkalaMinut.shag && m % pm === 0,
      `${s.id}: ${m} мин не на линии сетки`,
    );
  for (const g of s.gb)
    check(
      c100(g) >= 0 && c100(g) <= 8 * c100(s.shkalaGb.shag) && c100(g) % pg === 0,
      `${s.id}: ${g} ГБ не на линии сетки`,
    );
  check(s.smsZaGod < s.tarif.sms, `${s.id}: SMS за год не меньше месячного пакета`);
  check(s.smsZaGod < s.novyy.sms, `${s.id}: по новому тарифу пришлось бы платить за SMS`);
  for (const ryad of ['minuty', 'gb']) {
    check(
      Z.edinstvennye(s, ryad).length >= 4,
      `${s.id}: в ряду ${ryad} меньше четырёх неповторяющихся значений`,
    );
  }
  check(
    Z.periodyPoHarakteristike(s).every((p) => p.length > 0),
    `${s.id}: не все четыре характеристики периодов`,
  );
  const plata = s.minuty.map((m, i) => mesyacPlata(s.tarif, m, s.gb[i]));
  check(
    plata.some((p) => p === s.tarif.abonplata) && plata.some((p) => p > s.tarif.abonplata),
    `${s.id}: нет месяцев без перерасхода или с перерасходом`,
  );
  check(Z.paryProcentov(s).length >= 3, `${s.id}: мало пар месяцев для процентов`);
  check(Z.voprosyAbonplaty(s).length >= 4, `${s.id}: мало вопросов об абонентской плате`);
  const p = Z.platyPerekhoda(s);
  check(
    p.pereydyot.length > 0 && p.ostanetsya.length > 0,
    `${s.id}: новый тариф не даёт обоих исходов (${JSON.stringify(p)})`,
  );
}

/* ── 2. Задачник: примеры решений ─────────────────────────────── */
check(
  RAZBOR.length === 22,
  `ФИПИ: в разборе ${RAZBOR.length} пунктов, в задачнике 20 задач (22 пункта)`,
);
for (const p of RAZBOR) {
  check(
    p.vopros.klyuch.otvet === p.otvetZadachnika,
    `ФИПИ ${p.nomer}: ${p.vopros.klyuch.otvet}, в задачнике ${p.otvetZadachnika}`,
  );
}

/* ── 3. Задачник: тренажёры ────────────────────────────────────── */
/* Графики сняты с рисунков задачника (значения на линиях сетки). */
const GRAFIKI = {
  A: [
    [175, 275, 150, 350, 300, 325, 375, 325, 200, 200, 325, 350],
    [2.5, 3.5, 2, 4, 2.75, 3, 1, 1.5, 2.75, 3.25, 3.75, 2.25],
  ],
  p5: [
    [350, 325, 200, 200, 325, 375, 325, 300, 350, 150, 275, 175],
    [2.25, 3.75, 3.25, 2.75, 1.5, 1, 3, 2.75, 4, 2, 3.5, 2.5],
  ],
  p9: [
    [325, 375, 350, 175, 250, 200, 250, 350, 225, 300, 225, 325],
    [2.5, 3.5, 2, 4, 3, 1.5, 1, 2.75, 3, 3.75, 3.25, 2.25],
  ],
  p13: [
    [325, 225, 300, 225, 350, 250, 200, 250, 175, 350, 375, 325],
    [2.25, 3.25, 3.75, 3, 2.75, 1, 1.5, 3, 4, 2, 3.5, 2.5],
  ],
  p17: [
    [350, 175, 325, 200, 375, 325, 150, 350, 250, 200, 325, 300],
    [3, 3.5, 2, 2.75, 4, 2.25, 2.5, 1.5, 3.75, 1, 2.75, 3.25],
  ],
  p21: [
    [300, 325, 200, 250, 350, 150, 325, 275, 200, 325, 175, 350],
    [3.25, 2.75, 1, 3.75, 1.5, 2.5, 2.25, 4, 2.75, 2, 3.5, 3],
  ],
  p25: [
    [300, 150, 350, 275, 325, 325, 200, 375, 325, 200, 175, 250],
    [3.25, 2, 2.75, 4, 3, 1.5, 3.5, 1, 2.75, 3.75, 2.5, 2.25],
  ],
  p29: [
    [250, 175, 200, 325, 375, 200, 325, 325, 275, 350, 150, 300],
    [2.25, 2.5, 3.75, 2.75, 1, 3.5, 1.5, 2, 4, 3, 2.75, 3.25],
  ],
};
function syuzhetZadachnika(g, abonplata, tsenaPaketa) {
  return {
    ...SYUZHET_FIPI,
    id: `zadachnik-${g}`,
    tarif: { ...SYUZHET_FIPI.tarif, abonplata, sms: 120, tsenaPaketa },
    minuty: GRAFIKI[g][0],
    gb: GRAFIKI[g][1],
    smsZaGod: 110,
    novyy: { ...SYUZHET_FIPI.novyy, sms: 120 },
  };
}
const S350 = (g) => syuzhetZadachnika(g, 350, 90);
const S380 = (g) => syuzhetZadachnika(g, 380, 80);
const perekhod = (s, a, tsenaPaketa) =>
  Z.voprosPerekhod({ ...s, novyy: { ...s.novyy, tsenaPaketa } }, a);
const salony = (r) =>
  Z5.voprosSalony(r.map(([tsena, vznos, srok, platezh]) => ({ tsena, vznos, srok, platezh })));
const omega = (trafik, r0, [n1, f1, r1], [n2, f2, r2]) =>
  Z5.voprosOmega({
    trafik,
    plany: [
      { paket: 0, plata: 0, tsena: r0 },
      { paket: n1, plata: f1, tsena: r1 },
      { paket: n2, plata: f2, tsena: r2 },
    ],
  });
const banki = (tsena, nalichnye, r) =>
  Z5.voprosBanki({
    tsena,
    nalichnye,
    banki: r.map(([v, srok, platezh]) => ({
      vznos: typeof v === 'number' ? { rub: v } : { procent: Number(v.slice(0, -1)) },
      srok,
      platezh,
    })),
  });
const A = S350('A');
const per = (s, pary) =>
  Z.voprosPeriody(
    s,
    pary.map(([a]) => a - 1),
  );
const pc = (s, ryad, m) => Z.voprosProcentMesyacy(s, ryad, m - 1);
const ab = (s, q) => Z.voprosAbonplata(s, q);

/** [задача задачника, вопрос генератора, ответ, посчитанный отдельно]. */
const ZADACHNIK = [
  ['tren 1.1', Z.voprosMesyacy(A, 'gb', [1, 3, 3.25, 1.5]), '76108'],
  ['tren 1.2', Z.voprosMesyacy(A, 'gb', [1.5, 2, 3.75, 1]), '83117'],
  ['tren 1.3', Z.voprosMesyacy(A, 'gb', [2, 2.25, 4, 3.5]), '31242'],
  ['tren 2.1', Z.voprosMesyacy(A, 'minuty', [150, 300, 175, 375]), '3517'],
  ['tren 2.2', Z.voprosMesyacy(A, 'minuty', [275, 175, 150, 300]), '2135'],
  ['tren 2.3', Z.voprosMesyacy(A, 'minuty', [375, 150, 275, 300]), '7325'],
  ['tren 3.1', per(A, [[3], [4], [7], [11]]), '3421'],
  ['tren 3.2', per(A, [[2], [5], [6], [8]]), '4312'],
  ['tren 3.3', per(A, [[1], [2], [6], [8]]), '3412'],
  ['tren 4.1', Z.voprosStoimost(A, 1), '440'],
  ['tren 4.2', Z.voprosStoimost(A, 5), '425'],
  ['tren 4.3', Z.voprosStoimost(A, 6), '575'],
  ['tren 4.4', Z.voprosStoimost(A, 7), '425'],
  ['tren 4.5', Z.voprosStoimost(A, 3), '680'],
  ['tren 4.6', Z.voprosStoimost(A, 11), '500'],
  ['tren 5.1', Z.voprosSchet(A, 'neMinuty'), '6'],
  ['tren 5.2', Z.voprosSchet(A, 'daMinuty'), '6'],
  ['tren 5.3', Z.voprosSchet(A, 'daGb'), '4'],
  ['tren 5.4', Z.voprosSchet(A, 'ni'), '4'],
  ['tren 5.5', Z.voprosSchet(A, 'oba'), '2'],
  ['tren 5.6', Z.voprosSchet(A, 'rovno', 350), '4'],
  ['tren 6.1', Z.voprosEkstremum(A, 'minuty', 'max'), '375'],
  ['tren 6.2', Z.voprosEkstremum(A, 'minuty', 'min'), '150'],
  ['tren 6.3', Z.voprosEkstremum(A, 'gb', 'max'), '4'],
  ['tren 6.4', Z.voprosEkstremum(A, 'gb', 'min'), '1'],
  ['tren 7.1', pc(A, 'gb', 1), '40'],
  ['tren 7.2', pc(A, 'gb', 3), '100'],
  ['tren 7.3', pc(A, 'gb', 7), '50'],
  ['tren 7.4', pc(A, 'minuty', 10), '62,5'],
  ['tren 7.5', pc(A, 'gb', 11), '40'],
  ['tren 8.1', ab(A, { vid: 'povysilas', p: 10 }), '385'],
  ['tren 8.2', ab(A, { vid: 'povysilas', p: 20 }), '420'],
  ['tren 8.3', ab(A, { vid: 'povysilas', p: 30 }), '455'],
  ['tren 9.1', ab(A, { vid: 'proshlyy', p: 40, rost: true }), '250'],
  ['tren 9.2', ab(A, { vid: 'proshlyy', p: 30, rost: false }), '500'],
  ['tren 9.3', ab(A, { vid: 'proshlyy', p: 50, rost: false }), '700'],
  ['tren 10.1', ab(A, { vid: 'stala', x: 455 }), '30'],
  ['tren 10.2', ab(A, { vid: 'stala', x: 490 }), '40'],
  ['tren 10.3', ab(A, { vid: 'stala', x: 525 }), '50'],
  ['tren 11.1', ab(A, { vid: 'byla', x: 280 }), '25'],
  ['tren 11.2', ab(A, { vid: 'byla', x: 200 }), '75'],
  ['tren 11.3', ab(A, { vid: 'byla', x: 250 }), '40'],
  ['tren 12.1', perekhod(A, 440, 180), '440'],
  ['tren 12.3', perekhod(A, 460, 160), '350'],
  ['tren 12.5', perekhod(A, 430, 180), '430'],
  ['tren 12.7', perekhod(A, 470, 160), '350'],
  [
    'tren 12.2',
    salony([
      [17000, 25, 12, 1250],
      [16600, 30, 12, 1200],
      [17500, 20, 6, 2600],
    ]),
    '19100',
  ],
  [
    'tren 12.4',
    salony([
      [19000, 30, 12, 1300],
      [19800, 25, 6, 2800],
      [18500, 20, 12, 1450],
    ]),
    '21100',
  ],
  [
    'tren 12.6',
    salony([
      [18000, 20, 6, 2650],
      [17500, 30, 12, 1200],
      [17600, 25, 12, 1300],
    ]),
    '19500',
  ],
  [
    'tren 12.8',
    salony([
      [16200, 25, 12, 1250],
      [16500, 20, 6, 2600],
      [17000, 30, 12, 1100],
    ]),
    '18300',
  ],
  ['tren 13.1', omega(700, 1.5, [200, 204, 1.2], [700, 672, 0.5]), '672'],
  ['tren 13.3', omega(700, 1.6, [300, 315, 1.2], [700, 710, 0.5]), '710'],
  ['tren 13.5', omega(800, 1.4, [300, 315, 1.2], [800, 950, 0.5]), '915'],
  ['tren 13.7', omega(800, 1.1, [300, 290, 1.2], [800, 930, 0.5]), '880'],
  [
    'tren 13.2',
    banki(17000, 5000, [
      [5000, 10, 1350],
      ['20%', 6, 2450],
      ['35%', 5, 2300],
    ]),
    '18100',
  ],
  [
    'tren 13.4',
    banki(18000, 5500, [
      [5000, 10, 1550],
      ['25%', 6, 2600],
      ['40%', 5, 2350],
    ]),
    '20100',
  ],
  [
    'tren 13.6',
    banki(19000, 6000, [
      [5000, 12, 1300],
      ['30%', 6, 2550],
      ['40%', 5, 2400],
    ]),
    '20600',
  ],
  [
    'tren 13.8',
    banki(18000, 5000, [
      [4800, 12, 1350],
      ['25%', 7, 2250],
      ['40%', 4, 2900],
    ]),
    '20250',
  ],
];
{
  const [a, p5, p9, p13] = [A, S350('p5'), S350('p9'), S350('p13')];
  const [p17, p21] = [S380('p17'), S380('p21')];
  const [p25, p29] = [S350('p25'), S350('p29')];
  ZADACHNIK.push(
    ['по 5: 1.1', Z.voprosMesyacy(a, 'gb', [2.25, 3, 4, 1.5]), '12648'],
    ['по 5: 1.2', Z.voprosStoimost(a, 11), '500'],
    ['по 5: 1.3', Z.voprosEkstremum(a, 'minuty', 'min'), '150'],
    ['по 5: 1.4', ab(a, { vid: 'byla', x: 500 }), '30'],
    ['по 5: 1.5', perekhod(a, 440, 180), '440'],
    ['по 5: 2.1', Z.voprosMesyacy(a, 'gb', [2.5, 3, 3.25, 1]), '16107'],
    ['по 5: 2.2', Z.voprosStoimost(a, 1), '440'],
    ['по 5: 2.3', Z.voprosEkstremum(a, 'minuty', 'max'), '375'],
    ['по 5: 2.4', ab(a, { vid: 'byla', x: 700 }), '50'],
    ['по 5: 2.5', perekhod(a, 460, 160), '350'],
    ['по 5: 3.1', Z.voprosMesyacy(p5, 'minuty', [300, 375, 275, 150]), '861110'],
    ['по 5: 3.2', Z.voprosStoimost(p5, 9), '350'],
    ['по 5: 3.3', Z.voprosEkstremum(p5, 'gb', 'max'), '4'],
    ['по 5: 3.4', ab(p5, { vid: 'proshlyy', p: 25, rost: true }), '280'],
    ['по 5: 3.5', perekhod(p5, 430, 180), '430'],
    ['по 5: 4.1', Z.voprosMesyacy(p5, 'minuty', [375, 300, 175, 150]), '681210'],
    ['по 5: 4.2', Z.voprosStoimost(p5, 3), '350'],
    ['по 5: 4.3', Z.voprosEkstremum(p5, 'gb', 'min'), '1'],
    ['по 5: 4.4', ab(p5, { vid: 'proshlyy', p: 75, rost: true }), '200'],
    ['по 5: 4.5', perekhod(p5, 470, 160), '350'],
    ['по 5: 5.1', Z.voprosMesyacy(p9, 'gb', [3.75, 4, 1, 1.5]), '10476'],
    ['по 5: 5.2', Z.voprosStoimost(p9, 11), '425'],
    ['по 5: 5.3', Z.voprosSchet(p9, 'neMinuty'), '7'],
    ['по 5: 5.4', pc(p9, 'gb', 1), '40'],
    ['по 5: 6.1', Z.voprosMesyacy(p9, 'gb', [4, 1, 2.25, 3.5]), '47122'],
    ['по 5: 6.2', Z.voprosStoimost(p9, 10), '440'],
    ['по 5: 6.3', Z.voprosSchet(p9, 'daMinuty'), '5'],
    ['по 5: 6.4', pc(p9, 'gb', 3), '100'],
    ['по 5: 7.1', Z.voprosPeriody(p13, [1, 2, 7, 3]), '3421'],
    ['по 5: 7.2', Z.voprosStoimost(p13, 2), '530'],
    ['по 5: 7.3', Z.voprosSchet(p13, 'ni'), '4'],
    ['по 5: 7.4', pc(p13, 'gb', 7), '100'],
    ['по 5: 8.1', Z.voprosPeriody(p13, [0, 1, 4, 8]), '2341'],
    ['по 5: 8.2', Z.voprosStoimost(p13, 4), '500'],
    ['по 5: 8.3', Z.voprosSchet(p13, 'oba'), '1'],
    ['по 5: 8.4', pc(p13, 'gb', 10), '75'],
    ['по 5: 9.1', Z.voprosPeriody(p17, [2, 3, 8, 6]), '2341'],
    ['по 5: 9.2', Z.voprosStoimost(p17, 11), '460'],
    ['по 5: 9.3', Z.voprosSchet(p17, 'daGb'), '4'],
    ['по 5: 9.4', pc(p17, 'minuty', 10), '62,5'],
    ['по 5: 10.1', Z.voprosPeriody(p17, [0, 1, 4, 9]), '2143'],
    ['по 5: 10.2', Z.voprosStoimost(p17, 2), '455'],
    ['по 5: 10.3', Z.voprosSchet(p17, 'neGb'), '8'],
    ['по 5: 10.4', pc(p17, 'minuty', 4), '87,5'],
    ['по 5: 11.1', Z.voprosMesyacy(p21, 'minuty', [150, 175, 300, 275]), '61118'],
    ['по 5: 11.2', Z.voprosStoimost(p21, 6), '455'],
    ['по 5: 11.3', Z.voprosSchet(p21, 'rovno', 380), '3'],
    ['по 5: 11.4', pc(p21, 'gb', 4), '60'],
    ['по 5: 12.1', Z.voprosMesyacy(p21, 'minuty', [175, 300, 275, 150]), '11186'],
    ['по 5: 12.2', Z.voprosStoimost(p21, 0), '460'],
    ['по 5: 12.3', Z.voprosSchet(p21, 'rovno', 455), '3'],
    ['по 5: 12.4', pc(p21, 'gb', 6), '10'],
    ['по 5: 13.1', Z.voprosMesyacy(p25, 'minuty', [275, 150, 300, 250]), '42112'],
    ['по 5: 13.2', Z.voprosStoimost(p25, 9), '530'],
    ['по 5: 13.3', Z.voprosEkstremum(p25, 'gb', 'min'), '1'],
    ['по 5: 13.4', ab(p25, { vid: 'povysilas', p: 40 }), '490'],
    ['по 5: 14.1', Z.voprosMesyacy(p25, 'minuty', [300, 175, 150, 375]), '11128'],
    ['по 5: 14.2', Z.voprosStoimost(p25, 3), '530'],
    ['по 5: 14.3', Z.voprosEkstremum(p25, 'gb', 'max'), '4'],
    ['по 5: 14.4', ab(p25, { vid: 'povysilas', p: 50 }), '525'],
    ['по 5: 15.1', Z.voprosMesyacy(p29, 'gb', [3.25, 3.5, 4, 1]), '12695'],
    ['по 5: 15.2', Z.voprosStoimost(p29, 1), '350'],
    ['по 5: 15.3', Z.voprosEkstremum(p29, 'minuty', 'max'), '375'],
    ['по 5: 15.4', ab(p29, { vid: 'stala', x: 385 }), '10'],
    ['по 5: 16.1', Z.voprosMesyacy(p29, 'gb', [3.5, 4, 2.25, 3]), '69110'],
    ['по 5: 16.2', Z.voprosStoimost(p29, 10), '350'],
    ['по 5: 16.3', Z.voprosEkstremum(p29, 'minuty', 'min'), '150'],
    ['по 5: 16.4', ab(p29, { vid: 'stala', x: 420 }), '20'],
  );
}
for (const [kto, v, otvet] of ZADACHNIK) {
  check(
    v.klyuch.otvet === otvet,
    `задачник, ${kto}: генератор ${v.klyuch.otvet}, по задачнику ${otvet}`,
  );
}

/* ── 4. Случайные варианты: независимый пересчёт ───────────────── */
const tablica = (v) => v.bloki.find((b) => b.tip === 'tablica');
const tekstVsego = (v) =>
  v.bloki
    .filter((b) => b.tip === 'tekst')
    .map((b) => b.s)
    .join(' ');

/** Ответ, посчитанный здесь заново по тексту и таблицам вопроса. */
function pereschet(s, v) {
  const t = s.tarif;
  const tekst = tekstVsego(v);
  switch (v.vid) {
    case 'mesyacy': {
      const [stroka] = tablica(v).stroki;
      const ryad = stroka[0] === 'Мобильный интернет' ? s.gb : s.minuty;
      const zn = stroka.slice(1).map((c) => chisla(c)[0]);
      const mes = zn.map((x) => ryad.map((y, i) => [y, i]).filter(([y]) => c100(y) === c100(x)));
      if (mes.some((m) => m.length !== 1)) return 'неоднозначно';
      if (new Set(zn).size !== zn.length) return 'повтор в таблице';
      return mes.map((m) => String(m[0][1] + 1)).join('');
    }
    case 'periody': {
      const har = tablica(v).stroki.map((r) => {
        const [, a, b] = r[0].match(/\) (\S+) – (\S+)/);
        const [i, j] = [mesyac(a), mesyac(b)];
        if (j !== i + 1) return '?';
        const dm = Math.sign(s.minuty[j] - s.minuty[i]);
        const dg = Math.sign(c100(s.gb[j]) - c100(s.gb[i]));
        return { '1,-1': 1, '-1,1': 2, '1,1': 3, '-1,-1': 4 }[`${dm},${dg}`] ?? '?';
      });
      if (new Set(har).size !== har.length) return 'повтор характеристик';
      return har.join('');
    }
    case 'stoimost': {
      const i = mesyac(tekst.match(/связи в (\S+)\?/)[1]);
      return blank(mesyacPlata(t, s.minuty[i], s.gb[i]));
    }
    case 'schet': {
      const usl = {
        neMinuty: (m) => m <= t.minuty,
        daMinuty: (m) => m > t.minuty,
        daGb: (m, g) => c100(g) > c100(t.gb),
        neGb: (m, g) => c100(g) <= c100(t.gb),
        oba: (m, g) => m > t.minuty && c100(g) > c100(t.gb),
        ni: (m, g) => m <= t.minuty && c100(g) <= c100(t.gb),
      };
      const rovno = tekst.match(/ровно ([\d ]+) рублей/);
      const f = rovno ? (m, g) => mesyacPlata(t, m, g) === chisla(rovno[1])[0] : usl[v.podvid];
      const n = s.minuty.filter((m, i) => f(m, s.gb[i])).length;
      return n === 0 ? 'ноль месяцев' : String(n);
    }
    case 'ekstremum': {
      const ryad = /минут/.test(tekst) ? s.minuty : s.gb;
      return blank(/наибольш/.test(tekst) ? Math.max(...ryad) : Math.min(...ryad));
    }
    case 'procentMesyacy': {
      const [, b, a] = tekst.match(/ в (\S+) по сравнению с (\S+) /);
      const [i, j] = [mesyac(a), mesyac(b)];
      if (j !== i + 1) return 'не соседние месяцы';
      const gb = /трафик/.test(tekst);
      const [x, y] = gb ? [c100(s.gb[i]), c100(s.gb[j])] : [s.minuty[i], s.minuty[j]];
      if (y > x !== /увеличил/.test(tekst)) return 'не то направление';
      return blank(naSkolko(x, y));
    }
    case 'abonplata': {
      const a = t.abonplata;
      let m;
      if ((m = tekst.match(/повысилась на (\d+)%/))) return blank((a * (100 + Number(m[1]))) / 100);
      if ((m = tekst.match(/(выросла|снизилась) на (\d+)% по сравнению/))) {
        const d = m[1] === 'выросла' ? 100 + Number(m[2]) : 100 - Number(m[2]);
        return (a * 100) % d === 0 ? blank((a * 100) / d) : 'не целые рубли';
      }
      if ((m = tekst.match(/повысилась и составила ([\d ]+) рублей/)))
        return blank(naSkolko(a, chisla(m[1])[0]));
      if (
        (m = tekst.match(/составляла ([\d ]+) рублей\. На сколько процентов (выросла|снизилась)/))
      ) {
        const x = chisla(m[1])[0];
        if (a > x !== (m[2] === 'выросла')) return 'не то направление';
        return blank(naSkolko(x, a));
      }
      return 'не разобран';
    }
    case 'perekhod': {
      const st = tablica(v).stroki;
      const abon = chisla(st.find((r) => r[0] === 'Абонентская плата в месяц')[1])[0];
      const n = { ...s.novyy, abonplata: abon };
      check(
        chisla(st.find((r) => r[0] === 'пакет исходящих вызовов')[1])[0] === n.minuty,
        'переход: пакет минут в таблице',
      );
      const staryy = godPlata(s, t);
      const novyy = godPlata(s, n);
      if (Math.abs(staryy - novyy) < 60) return 'суммы почти равны';
      return blank(novyy < staryy ? abon : t.abonplata);
    }
    case 'salony': {
      const summy = tablica(v).stroki.map((r) => {
        const [tsena, vznos, srok, platezh] = r.slice(1).map((c) => chisla(c)[0]);
        return (tsena * vznos) / 100 + srok * platezh;
      });
      const tsenu = tablica(v).stroki.map((r) => r[1]);
      if (new Set(tsenu).size !== 3) return 'повтор цены';
      const sort = [...summy].sort((x, y) => x - y);
      return sort[1] - sort[0] >= 100 ? blank(sort[0]) : 'нет явного минимума';
    }
    case 'omega': {
      const trafik = chisla(tekst.match(/составит (\d+) Мб/)[1])[0];
      const summy = tablica(v).stroki.map((r) => {
        const [plata, paket] = r[1] === 'Нет' ? [0, 0] : chisla(r[1]);
        const tsena = chisla(r[2])[0];
        return (plata * 100 + c100(tsena) * Math.max(0, trafik - paket)) / 100;
      });
      const sort = [...summy].sort((x, y) => x - y);
      return sort[1] - sort[0] >= 10 ? blank(sort[0]) : 'нет явного минимума';
    }
    case 'banki': {
      const [tsena, nalichnye] = chisla(
        tekst
          .match(/составляет ([\d ]+) рублей, но .* только ([\d ]+) рублей/)
          .slice(1)
          .join(' '),
      );
      const summy = tablica(v).stroki.flatMap((r) => {
        const vz = /%/.test(r[1]) ? (tsena * chisla(r[1])[0]) / 100 : chisla(r[1])[0];
        const [srok, platezh] = [chisla(r[2])[0], chisla(r[3])[0]];
        return vz <= nalichnye ? [vz + srok * platezh] : [];
      });
      if (summy.length === 3) return 'хватает на все взносы';
      const sort = [...summy].sort((x, y) => x - y);
      return sort.length === 1 || sort[1] - sort[0] >= 100 ? blank(sort[0]) : 'нет явного минимума';
    }
  }
  return 'неизвестный вид';
}

const ZYOREN = 6000;
const vidy = new Map();
let voprosov = 0;
for (let z = 1; z <= ZYOREN; z += 1) {
  const v = Z.variant(SYUZHETY, z);
  check(v.voprosy.length === 5, `зерно ${z}: вопросов не 5`);
  const [q1] = v.voprosy;
  check(
    q1.klyuch.tip === 'cifry' && /^\d{4,8}$/.test(q1.klyuch.otvet),
    `зерно ${z}: ответ задания 1 «${q1.klyuch.otvet}»`,
  );
  v.voprosy.forEach((q, k) => {
    voprosov += 1;
    const kl = `${k + 1}:${q.vid}:${q.podvid}`;
    vidy.set(kl, (vidy.get(kl) ?? 0) + 1);
    vidy.set(`${v.syuzhet.id}:${q.vid}`, (vidy.get(`${v.syuzhet.id}:${q.vid}`) ?? 0) + 1);
    const gde = `зерно ${z}, ${v.syuzhet.id}, задание ${k + 1} (${q.vid}/${q.podvid})`;
    const nash = pereschet(v.syuzhet, q);
    check(
      nash === q.klyuch.otvet,
      `${gde}: генератор ${q.klyuch.otvet}, пересчёт ${nash} — «${q.tekst.slice(0, 80)}»`,
    );
    check(
      proverit(q.klyuch.otvet, q.klyuch).kind === 'right',
      `${gde}: ответ «${q.klyuch.otvet}» не проходит proverit`,
    );
    if (q.klyuch.tip === 'chislo') {
      check(normalizeAnswer(q.klyuch.otvet).ok, `${gde}: «${q.klyuch.otvet}» — не запись бланка`);
      check(!/,\d{3}/.test(q.klyuch.otvet), `${gde}: ответ «${q.klyuch.otvet}» длиннее сотых`);
    }
    const tekst = [q.tekst, ...q.reshenie, ...q.bloki.map((b) => JSON.stringify(b))].join(' ');
    check(!/NaN|undefined|Infinity|null|\d\.\d|e[+-]\d/.test(tekst), `${gde}: мусор в тексте`);
    check(q.reshenie.length >= 2, `${gde}: разбор короче двух шагов`);
  });
  if (z % 500 === 0) {
    check(
      JSON.stringify(Z.variant(SYUZHETY, z)) === JSON.stringify(v),
      `зерно ${z}: вариант не повторяется`,
    );
  }
}

/* Все виды вопросов задачника выпадают, у каждого сюжета — все задания 5. */
const NUZHNO = [
  '1:mesyacy:gb',
  '1:mesyacy:minuty',
  '1:periody:periody',
  '2:stoimost:doplata',
  '2:stoimost:bez-doplaty',
  '3:schet:neMinuty',
  '3:schet:daMinuty',
  '3:schet:daGb',
  '3:schet:neGb',
  '3:schet:oba',
  '3:schet:ni',
  '3:schet:rovno',
  '3:ekstremum:max-minuty',
  '3:ekstremum:min-minuty',
  '3:ekstremum:max-gb',
  '3:ekstremum:min-gb',
  '4:procentMesyacy:gb-rost',
  '4:procentMesyacy:gb-spad',
  '4:procentMesyacy:minuty-rost',
  '4:procentMesyacy:minuty-spad',
  '4:abonplata:povysilas',
  '4:abonplata:proshlyy-rost',
  '4:abonplata:proshlyy-spad',
  '4:abonplata:stala',
  '4:abonplata:byla',
  '5:perekhod:pereydyot',
  '5:perekhod:ostanetsya',
  '5:salony:salony',
  '5:omega:omega',
  '5:banki:banki',
];
for (const k of NUZHNO) check((vidy.get(k) ?? 0) > 0, `ни разу не выпал вопрос ${k}`);
for (const s of SYUZHETY) {
  for (const vid of ['mesyacy', 'periody', 'stoimost', 'perekhod', 'abonplata']) {
    check((vidy.get(`${s.id}:${vid}`) ?? 0) > 0, `${s.id}: ни разу не выпал вопрос «${vid}»`);
  }
}

if (failures.length > 0) {
  console.error(`Тарифы ОГЭ: расхождений ${failures.length} из ${checks}:`);
  for (const f of failures.slice(0, 40)) console.error(`  ✗ ${f}`);
  process.exit(1);
}
console.log(
  `Тарифы ОГЭ: сюжетов ${SYUZHETY.length}, разбор ФИПИ ${RAZBOR.length} пунктов, задач задачника ${ZADACHNIK.length}, вариантов ${ZYOREN} (${voprosov} вопросов), проверок ${checks} — расхождений нет.`,
);
