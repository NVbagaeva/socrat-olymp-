/**
 * База, №7: две линии на одном графике по месяцам года (рождаемость и
 * смертность, продажи двух товаров, посетители бассейна и катка, доходы
 * и расходы). Периоды — кварталы, характеристики сравнивают линии между
 * собой (разница, какая больше) и описывают каждую по отдельности
 * (минимум и максимум за год, рост, спад, равенство).
 *
 * Характеристика — код и порог d (числа в params). Генератор строит два
 * ряда, каждому кварталу выбирает верную про него характеристику;
 * задача годится, если перебор 24 сопоставлений даёт ровно одно.
 * proverka пересчитывает правдивость отдельной реализацией (vernaInache).
 */

import { etap, num, otvetStroka, podobrat, spisok, vopros } from '../kirpichi';
import { BUKVY_RU, blokSootv, peremeshat, sopostavleniya, tablicaSootv } from '../sootvetstvie';
import type { HintStep, Params, Prototip, Resheno } from '../types';
import { grafikTochki, type OsY } from '../z03/grafik';
import type { Rng } from '@/lib/veroyatnost/generator';

/* ── Коды характеристик ───────────────────────────────────────── */

const K = {
  raznNeBolee: 0,
  raznBolee: 1,
  malchBolshe: 2,
  devBolshe: 3,
  minDev: 4,
  maxDev: 5,
  minMalch: 6,
  maxMalch: 7,
  malchRavno: 8,
  devSnizh: 9,
  devRost: 10,
  malchSnizh: 11,
  malchRost: 12,
} as const;

const VSE_KODY: readonly number[] = Object.values(K);

const OS: OsY = { min: 10, max: 70, shag: 5, podpisKazhdye: 2 };

const MESYACY = [
  'январь',
  'февраль',
  'март',
  'апрель',
  'май',
  'июнь',
  'июль',
  'август',
  'сентябрь',
  'октябрь',
  'ноябрь',
  'декабрь',
] as const;

const MES_KR = [
  'янв',
  'фев',
  'мар',
  'апр',
  'май',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
] as const;

const PERIODY = ['январь – март', 'апрель – июнь', 'июль – сентябрь', 'октябрь – декабрь'];

interface Dannye {
  m: readonly number[];
  g: readonly number[];
}

const kvartal = (r: readonly number[], i: number): number[] => r.slice(3 * i, 3 * i + 3);

/** Индекс единственного минимума (максимума) ряда за год или −1. */
function edinstvennyy(r: readonly number[], max: boolean): number {
  const best = max ? Math.max(...r) : Math.min(...r);
  const gde = r.flatMap((v, i) => (v === best ? [i] : []));
  return gde.length === 1 ? (gde[0] ?? -1) : -1;
}

function strogo(r: readonly number[], vverh: boolean): boolean {
  return r.every((v, i) => i === 0 || (vverh ? v > (r[i - 1] ?? 0) : v < (r[i - 1] ?? 0)));
}

/** Правдива ли характеристика (код c, порог d) про квартал i. */
function verna(z: Dannye, i: number, c: number, d: number): boolean {
  const m = kvartal(z.m, i);
  const g = kvartal(z.g, i);
  const razn = m.map((v, j) => Math.abs(v - (g[j] ?? 0)));
  const vKvartale = (k: number): boolean => k >= 3 * i && k < 3 * i + 3;
  switch (c) {
    case K.raznNeBolee:
      return razn.every((x) => x <= d);
    case K.raznBolee:
      return razn.some((x) => x > d);
    case K.malchBolshe:
      return m.every((v, j) => v > (g[j] ?? 0));
    case K.devBolshe:
      return g.every((v, j) => v > (m[j] ?? 0));
    case K.minDev:
      return vKvartale(edinstvennyy(z.g, false));
    case K.maxDev:
      return vKvartale(edinstvennyy(z.g, true));
    case K.minMalch:
      return vKvartale(edinstvennyy(z.m, false));
    case K.maxMalch:
      return vKvartale(edinstvennyy(z.m, true));
    case K.malchRavno:
      return m[1] === m[2];
    case K.devSnizh:
      return strogo(g, false);
    case K.devRost:
      return strogo(g, true);
    case K.malchSnizh:
      return strogo(m, false);
    case K.malchRost:
      return strogo(m, true);
    default:
      throw new Error(`нет характеристики ${c}`);
  }
}

/** Та же правдивость другим путём: перебор месяцев года по номерам. */
function vernaInache(z: Dannye, i: number, c: number, d: number): boolean {
  const mes = [3 * i, 3 * i + 1, 3 * i + 2];
  const M = (k: number): number => z.m[k] ?? NaN;
  const G = (k: number): number => z.g[k] ?? NaN;
  const ekstremum = (r: (k: number) => number, luchshe: (a: number, b: number) => boolean) => {
    let kto = -1;
    for (let k = 0; k < 12; k += 1) {
      let edinstv = true;
      for (let q = 0; q < 12; q += 1) if (q !== k && !luchshe(r(k), r(q))) edinstv = false;
      if (edinstv) kto = k;
    }
    return mes.includes(kto);
  };
  const podryad = (r: (k: number) => number, sravn: (a: number, b: number) => boolean) =>
    sravn(r(mes[1] ?? 0), r(mes[0] ?? 0)) && sravn(r(mes[2] ?? 0), r(mes[1] ?? 0));
  if (c === K.raznNeBolee) return mes.filter((k) => Math.abs(M(k) - G(k)) > d).length === 0;
  if (c === K.raznBolee) return mes.filter((k) => Math.abs(M(k) - G(k)) > d).length > 0;
  if (c === K.malchBolshe) return mes.filter((k) => M(k) <= G(k)).length === 0;
  if (c === K.devBolshe) return mes.filter((k) => G(k) <= M(k)).length === 0;
  if (c === K.minDev) return ekstremum(G, (a, b) => a < b);
  if (c === K.maxDev) return ekstremum(G, (a, b) => a > b);
  if (c === K.minMalch) return ekstremum(M, (a, b) => a < b);
  if (c === K.maxMalch) return ekstremum(M, (a, b) => a > b);
  if (c === K.malchRavno) return M(mes[1] ?? 0) - M(mes[2] ?? 0) === 0;
  if (c === K.devSnizh) return podryad(G, (a, b) => a < b);
  if (c === K.devRost) return podryad(G, (a, b) => a > b);
  if (c === K.malchSnizh) return podryad(M, (a, b) => a < b);
  if (c === K.malchRost) return podryad(M, (a, b) => a > b);
  throw new Error(`нет характеристики ${c}`);
}

/**
 * Сюжет: две величины по месяцам. Первая линия — сплошная, вторая —
 * пунктир. Тексты характеристик — свои у каждого сюжета.
 */
interface Syuzhet {
  vstuplenie: (god: number) => string;
  legenda: readonly [string, string];
  komu: string;
  /** Тексты по кодам K; «#» — место порога d. */
  har: Readonly<Record<number, string>>;
}

const SYUZHETY: readonly Syuzhet[] = [
  {
    vstuplenie: (god) =>
      `На рисунке точками показано, сколько детей родилось и сколько человек умерло в небольшом городе за каждый месяц ${god} года. По горизонтали указываются месяцы, по вертикали — число человек. Для наглядности точки соединены линиями: сплошной — рождаемость, пунктирной — смертность.`,
    legenda: ['рождаемость', 'смертность'],
    komu: 'каждому из указанных периодов времени характеристику рождаемости и смертности в этот период',
    har: {
      [K.raznNeBolee]:
        'в каждом месяце этого периода число родившихся и число умерших различались не более чем на #',
      [K.raznBolee]:
        'в одном из месяцев этого периода число родившихся и число умерших различались более чем на #',
      [K.malchBolshe]: 'в каждом месяце этого периода родилось больше людей, чем умерло',
      [K.devBolshe]: 'в каждом месяце этого периода умерло больше людей, чем родилось',
      [K.minDev]: 'смертность достигла наименьшего значения за год',
      [K.maxDev]: 'смертность достигла наибольшего значения за год',
      [K.minMalch]: 'рождаемость достигла наименьшего значения за год',
      [K.maxMalch]: 'рождаемость достигла наибольшего значения за год',
      [K.malchRavno]: 'во втором и третьем месяцах этого периода родилось одинаковое число детей',
      [K.devSnizh]: 'в течение этого периода смертность только снижалась',
      [K.devRost]: 'в течение этого периода смертность только росла',
      [K.malchSnizh]: 'в течение этого периода рождаемость только снижалась',
      [K.malchRost]: 'в течение этого периода рождаемость только росла',
    },
  },
  {
    vstuplenie: (god) =>
      `На рисунке точками показано, сколько зонтов и сколько солнцезащитных очков продал магазин за каждый месяц ${god} года. По горизонтали указываются месяцы, по вертикали — число проданных штук. Для наглядности точки соединены линиями: сплошной — зонты, пунктирной — очки.`,
    legenda: ['зонты', 'очки'],
    komu: 'каждому из указанных периодов времени характеристику продаж в этот период',
    har: {
      [K.raznNeBolee]:
        'в каждом месяце этого периода продажи зонтов и очков различались не более чем на # штук',
      [K.raznBolee]:
        'в одном из месяцев этого периода продажи зонтов и очков различались более чем на # штук',
      [K.malchBolshe]: 'в каждом месяце этого периода зонтов продали больше, чем очков',
      [K.devBolshe]: 'в каждом месяце этого периода очков продали больше, чем зонтов',
      [K.minDev]: 'продажи очков были наименьшими за год',
      [K.maxDev]: 'продажи очков были наибольшими за год',
      [K.minMalch]: 'продажи зонтов были наименьшими за год',
      [K.maxMalch]: 'продажи зонтов были наибольшими за год',
      [K.malchRavno]: 'во втором и третьем месяцах этого периода продали одинаковое число зонтов',
      [K.devSnizh]: 'в течение этого периода продажи очков только падали',
      [K.devRost]: 'в течение этого периода продажи очков только росли',
      [K.malchSnizh]: 'в течение этого периода продажи зонтов только падали',
      [K.malchRost]: 'в течение этого периода продажи зонтов только росли',
    },
  },
  {
    vstuplenie: (god) =>
      `На рисунке точками показано среднее число посетителей в день у городского бассейна и у крытого катка в каждом месяце ${god} года. По горизонтали указываются месяцы, по вертикали — число посетителей. Для наглядности точки соединены линиями: сплошной — бассейн, пунктирной — каток.`,
    legenda: ['бассейн', 'каток'],
    komu: 'каждому из указанных периодов времени характеристику посещаемости в этот период',
    har: {
      [K.raznNeBolee]:
        'в каждом месяце этого периода посещаемость бассейна и катка различалась не более чем на # человек',
      [K.raznBolee]:
        'в одном из месяцев этого периода посещаемость бассейна и катка различалась более чем на # человек',
      [K.malchBolshe]: 'в каждом месяце этого периода в бассейн ходило больше людей, чем на каток',
      [K.devBolshe]: 'в каждом месяце этого периода на каток ходило больше людей, чем в бассейн',
      [K.minDev]: 'посещаемость катка была наименьшей за год',
      [K.maxDev]: 'посещаемость катка была наибольшей за год',
      [K.minMalch]: 'посещаемость бассейна была наименьшей за год',
      [K.maxMalch]: 'посещаемость бассейна была наибольшей за год',
      [K.malchRavno]:
        'во втором и третьем месяцах этого периода посещаемость бассейна была одинаковой',
      [K.devSnizh]: 'в течение этого периода посещаемость катка только снижалась',
      [K.devRost]: 'в течение этого периода посещаемость катка только росла',
      [K.malchSnizh]: 'в течение этого периода посещаемость бассейна только снижалась',
      [K.malchRost]: 'в течение этого периода посещаемость бассейна только росла',
    },
  },
  {
    vstuplenie: (god) =>
      `На рисунке точками показаны доходы и расходы небольшого кафе за каждый месяц ${god} года. По горизонтали указываются месяцы, по вертикали — тысячи рублей. Для наглядности точки соединены линиями: сплошной — доходы, пунктирной — расходы.`,
    legenda: ['доходы', 'расходы'],
    komu: 'каждому из указанных периодов времени характеристику доходов и расходов кафе в этот период',
    har: {
      [K.raznNeBolee]:
        'в каждом месяце этого периода доходы и расходы различались не более чем на # тыс. руб.',
      [K.raznBolee]:
        'в одном из месяцев этого периода доходы и расходы различались более чем на # тыс. руб.',
      [K.malchBolshe]:
        'в каждом месяце этого периода кафе работало с прибылью (доходы больше расходов)',
      [K.devBolshe]: 'в каждом месяце этого периода расходы были больше доходов',
      [K.minDev]: 'расходы были наименьшими за год',
      [K.maxDev]: 'расходы были наибольшими за год',
      [K.minMalch]: 'доходы были наименьшими за год',
      [K.maxMalch]: 'доходы были наибольшими за год',
      [K.malchRavno]: 'во втором и третьем месяцах этого периода доходы были одинаковыми',
      [K.devSnizh]: 'в течение этого периода расходы только снижались',
      [K.devRost]: 'в течение этого периода расходы только росли',
      [K.malchSnizh]: 'в течение этого периода доходы только снижались',
      [K.malchRost]: 'в течение этого периода доходы только росли',
    },
  },
];

function tekstHar(sy: Syuzhet, c: number, d: number): string {
  const t = sy.har[c];
  if (t === undefined) throw new Error(`нет характеристики ${c}`);
  return t.replace('#', String(d));
}

interface Zadacha extends Dannye {
  sy: Syuzhet;
  god: number;
  /** Характеристика квартала i: [код, порог]. */
  har: [number, number][];
  /** s[j] — квартал, чья характеристика стоит j-й в правом столбце. */
  s: number[];
}

function sobrat(p: Params): Zadacha {
  const kody = spisok(p, 'hk');
  const d = spisok(p, 'hd');
  const sy = SYUZHETY[num(p, 'sc')];
  if (sy === undefined) throw new Error('нет сюжета');
  return {
    sy,
    god: num(p, 'god'),
    m: spisok(p, 'm'),
    g: spisok(p, 'g'),
    har: kody.map((c, i) => [c, d[i] ?? 0]),
    s: spisok(p, 's'),
  };
}

function matrica(z: Zadacha, f = verna): boolean[][] {
  return [0, 1, 2, 3].map((i) =>
    z.s.map((kv) => {
      const [c, d] = z.har[kv] ?? [0, 0];
      return f(z, i, c, d);
    }),
  );
}

/** Ряд по месяцам: случайные шаги по чётным числам, внутри оси. */
function ryad(rng: Rng, start: number): number[] {
  const r = [start];
  for (let k = 1; k < 12; k += 1) {
    const v = (r[k - 1] ?? start) + 5 * rng.int(-2, 2);
    r.push(Math.min(OS.max - 5, Math.max(OS.min + 5, v)));
  }
  return r;
}

/** Порог d, при котором характеристика верна про квартал (или null). */
function porog(rng: Rng, z: Dannye, i: number, c: number): number | null {
  const razn = kvartal(z.m, i).map((v, j) => Math.abs(v - (kvartal(z.g, i)[j] ?? 0)));
  const mx = Math.max(...razn);
  if (c === K.raznNeBolee) return mx >= 5 ? mx + 5 * rng.int(0, 1) : null;
  if (c === K.raznBolee) {
    const d = mx - 5 * rng.int(1, 2);
    return d >= 5 ? d : null;
  }
  return 0;
}

function generirovat(rng: Rng): Params {
  const sc = rng.int(0, SYUZHETY.length - 1);
  const sy = SYUZHETY[sc];
  if (sy === undefined) throw new Error('нет сюжета');
  return podobrat(
    () => {
      const m = ryad(rng, 5 * rng.int(5, 10));
      const g = m.map((v) => Math.min(OS.max - 5, Math.max(OS.min + 5, v + 5 * rng.int(-3, 3))));
      const z: Dannye = { m, g };
      const hk: number[] = [];
      const hd: number[] = [];
      for (let i = 0; i < 4; i += 1) {
        const vernye = rng.sample(VSE_KODY, VSE_KODY.length).flatMap((c) => {
          if (hk.includes(c)) return [];
          const d = porog(rng, z, i, c);
          return d !== null && verna(z, i, c, d) ? [[c, d] as const] : [];
        });
        const h = vernye[0];
        if (h === undefined) return null;
        hk.push(h[0]);
        hd.push(h[1]);
      }
      return { sc, god: rng.int(2012, 2024), m, g, hk, hd, s: peremeshat(rng, 4) };
    },
    (p) => {
      if (p === null) return false;
      const z = sobrat(p);
      const t = z.har.map(([c, d]) => tekstHar(z.sy, c, d));
      if (new Set(t).size !== 4) return false;
      return sopostavleniya(matrica(z)).length === 1;
    },
  ) as Params;
}

const otvetZ = (z: Zadacha): string => [0, 1, 2, 3].map((i) => String(z.s.indexOf(i) + 1)).join('');

function pravye(z: Zadacha): string[] {
  return z.s.map((kv) => {
    const [c, d] = z.har[kv] ?? [0, 0];
    return tekstHar(z.sy, c, d);
  });
}

function opisanie(z: Zadacha, i: number): string {
  return [0, 1, 2]
    .map((j) => {
      const k = 3 * i + j;
      return `${MESYACY[k] ?? ''}: ${z.sy.legenda[0]} ${z.m[k] ?? 0}, ${z.sy.legenda[1]} ${z.g[k] ?? 0}`;
    })
    .join('; ');
}

function reshit(z: Zadacha, sdvig: number): Resheno {
  const otvet = otvetZ(z);
  const pr = pravye(z);
  const stroki = PERIODY.map((nazv, i) => {
    const j = z.s.indexOf(i);
    return `${BUKVY_RU[i]}) ${nazv} — ${opisanie(z, i)}. Подходит ${j + 1}) «${pr[j] ?? ''}».`;
  });
  const hints: HintStep[] = [0, 1].map((i) =>
    vopros(
      `Какая характеристика подходит к периоду ${BUKVY_RU[i]}) ${PERIODY[i] ?? ''}?`,
      `${z.s.indexOf(i) + 1}) ${pr[z.s.indexOf(i)] ?? ''}`,
      pr.map((t, j) => `${j + 1}) ${t}`),
      sdvig + i,
      `Сплошная линия — ${z.sy.legenda[0]}, пунктирная — ${z.sy.legenda[1]}. Сравни точки обеих линий в каждом месяце периода.`,
    ),
  );
  return {
    otvet,
    etapy: [
      etap(
        'Читаем обе линии',
        `Сплошная линия с закрашенными точками — ${z.sy.legenda[0]}, пунктир с полыми точками — ${z.sy.legenda[1]}. Для каждого квартала выписываем точки обеих линий и проверяем характеристики; наименьшее и наибольшее значение ищем по всему году.`,
        ...stroki,
      ),
      etap(
        'Записываем ответ',
        `Цифры по порядку букв А, Б, В, Г: ${otvet.split('').join(', ')}.`,
        otvetStroka(otvet),
      ),
    ],
    hints,
  };
}

function risunok(z: Zadacha): string {
  const ris = grafikTochki({
    podpisiX: [...MES_KR],
    y: z.m,
    vtoraya: z.g,
    legenda: z.sy.legenda,
    os: OS,
    kletka: 26,
    opisanie: `${z.sy.legenda[0]} и ${z.sy.legenda[1]} по месяцам ${z.god} года`,
  });
  return blokSootv(
    ris,
    tablicaSootv(
      ['Периоды времени', 'Характеристики'],
      PERIODY.map((t, i) => `${BUKVY_RU[i]}) ${t}`),
      pravye(z).map((t, j) => `${j + 1}) ${t}`),
    ),
  );
}

export const P13_07: Prototip = {
  id: 'P13',
  gruppa: 'A',
  title: 'Две линии на одном графике',
  tip: 'cifry',
  zadach: 30,
  generate: generirovat,
  text: (p) => {
    const z = sobrat(p);
    return `${z.sy.vstuplenie(z.god)} Пользуясь рисунком, поставьте в соответствие ${z.sy.komu}. В таблице под каждой буквой укажите соответствующий номер.`;
  },
  risunok: (p) => risunok(sobrat(p)),
  solve: (p) =>
    reshit(
      sobrat(p),
      spisok(p, 'm').reduce((a, b) => a + b, 0),
    ),
  proverka: (p) => {
    const vse = sopostavleniya(matrica(sobrat(p), vernaInache));
    if (vse.length !== 1) throw new Error(`сопоставлений ${vse.length}`);
    return vse[0] ?? '';
  },
};
