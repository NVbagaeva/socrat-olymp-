/**
 * База, №7: соответствие «период — характеристика» по графику процесса
 * (скорость автобуса, давление, пульс, крутящий момент…) и по таблице
 * доходов и расходов.
 *
 * Характеристика — код и пороги (числа в params); её правдивость про
 * любой период считает proverit(). Генератор берёт ряд, выбирает четыре
 * периода и каждому — верную про него характеристику; задача годится,
 * если перебор 24 сопоставлений даёт ровно одно (sopostavleniya).
 */

import { chTekst, etap, num, otvetStroka, podobrat, spisok, vopros } from '../kirpichi';
import { BUKVY_RU, blokSootv, peremeshat, sopostavleniya, tablicaSootv } from '../sootvetstvie';
import type { HintStep, Params, Prototip, Resheno } from '../types';
import { grafikTochki, tablica, type GruppaX, type OsY } from '../z03/grafik';
import type { Rng } from '@/lib/veroyatnost/generator';

/* ── Коды характеристик ───────────────────────────────────────── */

export const H = {
  rost: 0,
  pad: 1,
  rostPad: 2,
  padRost: 3,
  postoyanno: 4,
  maxVse: 5,
  minVse: 6,
  naibRost: 7,
  naibPad: 8,
  neBolee: 9,
  neMenee: 10,
  vPredelah: 11,
  vtroe: 12,
  naimRost: 13,
  rostDostig: 14,
  prirostMenee: 15,
  stop1: 16,
  stop2: 17,
  dvePostoyanno: 18,
  menshe: 19,
  rostNeBolee: 20,
  padNeNizhe: 21,
  naibIzm: 22,
  minKoleb: 23,
  mezhdu: 24,
  uvelichNa: 25,
  posledniyMenshe: 26,
  neSnizh: 27,
  chetyreRavnyh: 28,
} as const;

/** Ряд, периоды и пороги — всё, что нужно для проверки характеристики. */
interface Kontekst {
  y: readonly number[];
  /** Периоды задачи: [от, до] — номера узлов ряда, включительно. */
  periody: readonly (readonly [number, number])[];
  /** Абсциссы узлов (минуты, обороты) — для скорости роста. */
  x: readonly number[];
}

const shagi = (v: readonly number[]): number[] => v.slice(1).map((a, i) => a - (v[i] ?? 0));
const kusok = (k: Kontekst, p: readonly [number, number]): number[] => k.y.slice(p[0], p[1] + 1);

/** Длины серий равных значений (максимальные по всему ряду), лежащих внутри [a; b]. */
function serii(y: readonly number[], a: number, b: number, nol: boolean): number[] {
  const out: number[] = [];
  let i = 0;
  while (i < y.length) {
    let j = i;
    while (j + 1 < y.length && y[j + 1] === y[i]) j += 1;
    const v = y[i] ?? 0;
    if (j > i && i >= a && j <= b && (nol ? v === 0 : v !== 0)) out.push(j - i + 1);
    i = j + 1;
  }
  return out;
}

function edinstvennyyVershina(s: readonly number[], vverh: boolean): boolean {
  if (s.length < 2 || s.some((d) => d === 0)) return false;
  const i = s.findIndex((d) => (vverh ? d < 0 : d > 0));
  if (i <= 0) return false;
  return (
    s.slice(0, i).every((d) => (vverh ? d > 0 : d < 0)) &&
    s.slice(i).every((d) => (vverh ? d < 0 : d > 0))
  );
}

const skorost = (k: Kontekst, p: readonly [number, number]): number =>
  ((k.y[p[1]] ?? 0) - (k.y[p[0]] ?? 0)) / ((k.x[p[1]] ?? 1) - (k.x[p[0]] ?? 0));

/** Правда ли характеристика (код c, пороги a, b) про период номер i. */
export function verna(k: Kontekst, i: number, c: number, a: number, b: number): boolean {
  const p = k.periody[i];
  if (p === undefined) return false;
  const v = kusok(k, p);
  const s = shagi(v);
  const d = (v[v.length - 1] ?? 0) - (v[0] ?? 0);
  const max = Math.max(...v);
  const min = Math.min(...v);
  const drugie = k.periody.filter((_, j) => j !== i);
  switch (c) {
    case H.rost:
      return s.every((x) => x > 0);
    case H.pad:
      return s.every((x) => x < 0);
    case H.rostPad:
      return edinstvennyyVershina(s, true);
    case H.padRost:
      return edinstvennyyVershina(s, false);
    case H.postoyanno:
      return s.every((x) => x === 0);
    case H.maxVse:
      return max === Math.max(...k.y);
    case H.minVse:
      return min === Math.min(...k.y);
    case H.naibRost:
      return d > 0 && drugie.every((q) => skorost(k, p) > skorost(k, q));
    case H.naibPad:
      return d < 0 && drugie.every((q) => skorost(k, p) < skorost(k, q));
    case H.naimRost: {
      const rastut = k.periody.filter((q) => shagi(kusok(k, q)).every((x) => x > 0));
      return (
        s.every((x) => x > 0) &&
        rastut.length >= 2 &&
        rastut.every((q) => q === p || skorost(k, p) < skorost(k, q))
      );
    }
    case H.neBolee:
      return max <= a;
    case H.neMenee:
      return min >= a;
    case H.menshe:
      return max < a;
    case H.vPredelah:
      return min >= a && max <= b;
    case H.mezhdu:
      return min > a && max < b;
    case H.vtroe:
      return (v[0] ?? 0) > 0 && (v[v.length - 1] ?? 0) > 3 * (v[0] ?? 0);
    case H.rostDostig:
      return s.every((x) => x > 0) && max >= a && (v[0] ?? 0) < a;
    case H.prirostMenee:
      return s.every((x) => x > 0) && d < a;
    case H.rostNeBolee:
      return s.every((x) => x > 0) && max <= a;
    case H.padNeNizhe:
      return s.every((x) => x < 0) && min >= a;
    case H.stop1:
      return serii(k.y, p[0], p[1], true).includes(2);
    case H.stop2:
      return serii(k.y, p[0], p[1], true).includes(3);
    case H.dvePostoyanno:
      return serii(k.y, p[0], p[1], false).includes(3);
    case H.naibIzm:
      return drugie.every((q) => {
        const w = kusok(k, q);
        return Math.abs(d) > Math.abs((w[w.length - 1] ?? 0) - (w[0] ?? 0));
      });
    case H.minKoleb:
      return drugie.every((q) => {
        const w = kusok(k, q);
        return max - min < Math.max(...w) - Math.min(...w);
      });
    case H.uvelichNa:
      return d === a;
    case H.posledniyMenshe:
      return (v[v.length - 1] ?? 0) < a;
    case H.neSnizh:
      return s.every((x) => x >= 0) && s.some((x) => x > 0);
    case H.chetyreRavnyh:
      return v.some((x) => v.filter((z) => z === x).length === 4);
    default:
      return false;
  }
}

/* ── Сюжеты ───────────────────────────────────────────────────── */

type Rod = 'm' | 'f' | 'n';
const FORMY: Record<string, Record<Rod, string>> = {
  rosl: { m: 'рос', f: 'росла', n: 'росло' },
  padal: { m: 'падал', f: 'падала', n: 'падало' },
  izm: { m: 'изменился', f: 'изменилась', n: 'изменилось' },
  dostig: { m: 'достиг', f: 'достигла', n: 'достигло' },
  prev: { m: 'превышал', f: 'превышала', n: 'превышало' },
  opusk: { m: 'опускался', f: 'опускалась', n: 'опускалось' },
  byl: { m: 'был', f: 'была', n: 'было' },
  nahod: { m: 'находился', f: 'находилась', n: 'находилось' },
  vyros: { m: 'вырос', f: 'выросла', n: 'выросло' },
  snizh: { m: 'снижался', f: 'снижалась', n: 'снижалось' },
  prinim: { m: 'принимал', f: 'принимала', n: 'принимало' },
};

interface Syuzhet {
  /** Начало условия: что изображено. */
  chto: string;
  /** «давление», «цена акции» — подлежащее характеристик. */
  sub: string;
  rod: Rod;
  /** «давления» — для «наибольший рост давления». */
  rodPad: string;
  /** Единица после порога: «мм рт. ст.», «км/ч». */
  ed: string;
  /** Что сопоставляется: «каждому из указанных периодов времени». */
  komu: string;
  /** «ПЕРИОДЫ ВРЕМЕНИ». */
  levo: string;
  /** Подписи узлов, ось, клетка. */
  podpisiX: readonly string[];
  x: readonly number[];
  os: OsY;
  tochki: boolean;
  kletka?: number;
  podpisOsiX?: string;
  podpisOsiY?: string;
  /** Даты под подписями времени и границы суток (давление). */
  gruppyX?: readonly GruppaX[];
  granicy?: readonly number[];
  /** Периоды-кандидаты: [от, до, название]. */
  periody: readonly (readonly [number, number, string])[];
  /** Сколько периодов подряд берём (−1 — любые четыре). */
  podryad: boolean;
  /** Какие характеристики годятся. */
  kody: readonly number[];
  /** Ряд значений на сетке. */
  ryad(rng: Rng): number[];
  /** Настоящее время («растёт») вместо прошедшего. */
  nastoyashchee?: boolean;
  /** Свои формулировки автобуса (остановки, ровный ход). */
  avtobus?: boolean;
}

/** Случайное блуждание по сетке оси: n узлов, шаг до maxShag клеток, иногда на месте. */
function bluzhdanie(rng: Rng, n: number, os: OsY, maxShag: number, stoyat = 0.15): number[] {
  const ur = Math.round((os.max - os.min) / os.shag);
  let u = rng.int(Math.round(ur * 0.2), Math.round(ur * 0.8));
  const out = [u];
  for (let i = 1; i < n; i += 1) {
    let sh = rng.next() < stoyat ? 0 : rng.int(1, maxShag) * (rng.next() < 0.5 ? -1 : 1);
    if (u + sh < 0 || u + sh > ur) sh = -sh;
    u = Math.max(0, Math.min(ur, u + sh));
    out.push(u);
  }
  return out.map((q) => Math.round((os.min + q * os.shag) * 1000) / 1000);
}

const VREMYA_SUTOK = ['ночь', 'утро', 'день', 'вечер'] as const;
const CHASY = ['с 0 до 6 часов', 'с 6 до 12 часов', 'с 12 до 18 часов', 'с 18 до 0 часов'] as const;

const MES_IM = [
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
const MES_ROD = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
] as const;

const ODNO_SHAG = [H.rost, H.pad, H.postoyanno, H.naibRost, H.naibPad, H.rostNeBolee, H.padNeNizhe];

/* Точечные графики (P02). */
const SYUZHETY_TOCHKI: Syuzhet[] = [
  {
    chto: 'На рисунке точками показано атмосферное давление в некотором городе на протяжении трёх суток с 4 по 6 апреля. В течение суток давление измеряется 4 раза: в 0:00, в 6:00, в 12:00 и в 18:00. По горизонтали указывается время и дата, по вертикали — давление в миллиметрах ртутного столба. Для наглядности точки соединены линиями.',
    sub: 'давление',
    rod: 'n',
    rodPad: 'давления',
    ed: 'мм рт. ст.',
    komu: 'каждому из указанных периодов времени характеристику атмосферного давления в этом городе в течение этого периода',
    levo: 'Периоды времени',
    podpisiX: Array.from({ length: 13 }, (_, i) => ['0:00', '6:00', '12:00', '18:00'][i % 4] ?? ''),
    x: Array.from({ length: 13 }, (_, i) => i),
    os: { min: 748, max: 766, shag: 2 },
    tochki: true,
    /* Подпись «12:00» шире 26 px: при узкой клетке подписи слипались. */
    kletka: 36,
    gruppyX: [4, 5, 6].map((den, j) => ({ ot: 4 * j, do: 4 * j + 4, podpis: `${den} апреля` })),
    granicy: [0, 4, 8, 12],
    periody: Array.from({ length: 12 }, (_, j) => {
      const den = 4 + Math.floor(j / 4);
      return [j, j + 1, `${VREMYA_SUTOK[j % 4]} ${den} апреля (${CHASY[j % 4]})`] as const;
    }),
    podryad: false,
    kody: ODNO_SHAG,
    ryad: (rng) => bluzhdanie(rng, 13, { min: 748, max: 766, shag: 2 }, 2, 0.2),
  },
  {
    chto: 'На рисунке точками показано потребление воды городской ТЭЦ на протяжении суток. По горизонтали указывается время, по вертикали — объём воды в кубометрах в час. Для наглядности точки соединены линией.',
    sub: 'потребление воды',
    rod: 'n',
    rodPad: 'потребления воды',
    ed: 'кубометров в час',
    komu: 'каждому из указанных периодов времени характеристику потребления воды данной ТЭЦ в течение этого периода',
    levo: 'Периоды времени',
    podpisiX: Array.from({ length: 25 }, (_, i) => (i % 3 === 0 ? `${i}:00` : '')),
    x: Array.from({ length: 25 }, (_, i) => i),
    os: { min: 0, max: 70, shag: 5, podpisKazhdye: 2 },
    tochki: true,
    kletka: 13,
    periody: VREMYA_SUTOK.map(
      (t, j) =>
        [
          j * 6,
          j * 6 + 6,
          `${t} (${['с 0 до 6 часов', 'с 6 до 12 часов', 'с 12 до 18 часов', 'с 18 до 24 часов'][j] ?? ''})`,
        ] as const,
    ),
    podryad: true,
    kody: [
      H.rost,
      H.pad,
      H.rostPad,
      H.padRost,
      H.maxVse,
      H.minVse,
      H.vtroe,
      H.menshe,
      H.naibRost,
      H.naibPad,
    ],
    ryad: (rng) => bluzhdanie(rng, 25, { min: 0, max: 70, shag: 5 }, 2, 0.1),
  },
  {
    chto: 'На рисунке показана цена акции компании на момент закрытия биржевых торгов в каждый день с 1 по 15 сентября. По горизонтали указываются числа месяца, по вертикали — цена акции в рублях за штуку. Для наглядности точки соединены линией.',
    sub: 'цена акции',
    rod: 'f',
    rodPad: 'цены акции',
    ed: 'рублей за штуку',
    komu: 'каждому из указанных периодов времени характеристику изменения цены акции в этот период',
    levo: 'Периоды времени',
    podpisiX: Array.from({ length: 15 }, (_, i) => String(i + 1)),
    x: Array.from({ length: 15 }, (_, i) => i),
    os: { min: 1200, max: 1400, shag: 20, podpisKazhdye: 2 },
    tochki: true,
    kletka: 22,
    periody: [0, 3, 6, 9, 12].map((a) => [a, a + 2, `${a + 1}–${a + 3} сентября`] as const),
    podryad: false,
    kody: [
      H.rost,
      H.pad,
      H.maxVse,
      H.minVse,
      H.neBolee,
      H.neMenee,
      H.naibIzm,
      H.minKoleb,
      H.rostPad,
      H.padRost,
    ],
    ryad: (rng) => bluzhdanie(rng, 15, { min: 1200, max: 1400, shag: 20 }, 3, 0.1),
  },
  {
    chto: 'На рисунке точками показан годовой объём добычи угля открытым способом в период с 2001 по 2010 год. По горизонтали указывается год, по вертикали — объём добычи угля в миллионах тонн. Для наглядности точки соединены линиями.',
    sub: 'объём добычи',
    rod: 'm',
    rodPad: 'объёма добычи',
    ed: 'млн т',
    komu: 'каждому из указанных периодов времени характеристику добычи угля в этот период',
    levo: 'Периоды времени',
    podpisiX: Array.from({ length: 10 }, (_, i) => String(2001 + i)),
    x: Array.from({ length: 10 }, (_, i) => i),
    os: { min: 150, max: 230, shag: 5, podpisKazhdye: 2 },
    tochki: true,
    kletka: 34,
    periody: [0, 1, 2, 3, 4, 5, 6, 7].map(
      (a) => [a, a + 2, `${2001 + a}–${2003 + a} гг.`] as const,
    ),
    podryad: false,
    kody: [H.rost, H.pad, H.rostPad, H.padRost, H.minVse, H.maxVse, H.mezhdu],
    ryad: (rng) => bluzhdanie(rng, 10, { min: 150, max: 230, shag: 5 }, 3, 0.1),
  },
  {
    chto: 'На рисунке точками показаны ежемесячные объёмы продаж холодильников в магазине бытовой техники. По горизонтали указываются месяцы, по вертикали — количество проданных холодильников. Для наглядности точки соединены линией.',
    sub: 'ежемесячный объём продаж',
    rod: 'm',
    rodPad: 'ежемесячного объёма продаж',
    ed: 'холодильников',
    komu: 'каждому из указанных периодов времени характеристику продаж холодильников',
    levo: 'Периоды времени',
    podpisiX: MES_KR,
    x: Array.from({ length: 12 }, (_, i) => i),
    os: { min: 0, max: 600, shag: 50, podpisKazhdye: 2 },
    tochki: true,
    kletka: 26,
    periody: [0, 3, 6, 9].map(
      (a) =>
        [
          a,
          a + 2,
          `${MES_IM[a] ?? ''} – ${MES_IM[a + 2] ?? ''}`.replace(/^./, (c) => c.toUpperCase()),
        ] as const,
    ),
    podryad: true,
    kody: [H.postoyanno, H.maxVse, H.naibRost, H.uvelichNa, H.posledniyMenshe, H.rost, H.pad],
    ryad: (rng) => bluzhdanie(rng, 12, { min: 0, max: 600, shag: 50 }, 3, 0.25),
  },
  {
    chto: 'На рисунке точками показана среднесуточная температура воздуха в некотором городе с 1 по 28 января. По горизонтали указываются числа месяца, по вертикали — температура в градусах Цельсия. Для наглядности точки соединены линией.',
    sub: 'среднесуточная температура',
    rod: 'f',
    rodPad: 'среднесуточной температуры',
    ed: '°C',
    komu: 'каждому из указанных периодов времени характеристику изменения температуры',
    levo: 'Периоды',
    podpisiX: Array.from({ length: 28 }, (_, i) => (i % 3 === 0 ? String(i + 1) : '')),
    x: Array.from({ length: 28 }, (_, i) => i),
    os: { min: -24, max: 2, shag: 2, podpisKazhdye: 2 },
    tochki: true,
    kletka: 11,
    periody: [0, 7, 14, 21].map((a) => [a, a + 6, `${a + 1}–${a + 7} января`] as const),
    podryad: true,
    kody: [H.maxVse, H.minVse, H.neSnizh, H.chetyreRavnyh, H.neBolee, H.neMenee],
    ryad: (rng) => bluzhdanie(rng, 28, { min: -24, max: 2, shag: 2 }, 2, 0.3),
  },
];

/* Графики зависимости без точек (P03). */
const SYUZHETY_LINII: Syuzhet[] = [
  {
    chto: 'На графике изображена зависимость частоты пульса гимнаста от времени в течение и после его выступления в вольных упражнениях. На горизонтальной оси отмечено время (в минутах), прошедшее с начала выступления гимнаста, на вертикальной оси — частота пульса (в ударах в минуту).',
    sub: 'частота пульса',
    rod: 'f',
    rodPad: 'частоты пульса',
    ed: 'уд./мин.',
    komu: 'каждому интервалу времени характеристику пульса гимнаста на этом интервале',
    levo: 'Интервалы времени',
    podpisiX: Array.from({ length: 17 }, (_, i) => (i % 2 === 0 ? String(i / 2) : '')),
    x: Array.from({ length: 17 }, (_, i) => i / 2),
    os: { min: 40, max: 150, shag: 10 },
    tochki: false,
    kletka: 18,
    podpisOsiX: 'мин',
    periody: [0, 1, 2, 3, 4, 5, 6, 7].map((a) => [2 * a, 2 * a + 2, `${a}–${a + 1} мин.`] as const),
    podryad: false,
    kody: [H.rost, H.pad, H.rostPad, H.padRost, H.maxVse, H.naibRost, H.neBolee],
    ryad: (rng) => {
      const r = bluzhdanie(rng, 17, { min: 40, max: 150, shag: 10 }, 2, 0.1);
      return r;
    },
  },
  {
    chto: 'На графике изображена зависимость крутящего момента двигателя от числа оборотов в минуту. На горизонтальной оси отмечено число оборотов в минуту, на вертикальной оси — крутящий момент в Н·м.',
    sub: 'крутящий момент',
    rod: 'm',
    rodPad: 'крутящего момента',
    ed: 'Н·м',
    komu: 'каждому интервалу числа оборотов в минуту характеристику крутящего момента на этом интервале',
    levo: 'Интервалы',
    podpisiX: Array.from({ length: 13 }, (_, i) => (i % 2 === 0 ? String(i * 500) : '')),
    x: Array.from({ length: 13 }, (_, i) => i * 500),
    os: { min: 0, max: 140, shag: 10, podpisKazhdye: 2 },
    tochki: false,
    kletka: 26,
    periody: [
      [0, 3],
      [3, 4],
      [4, 6],
      [6, 9],
      [9, 10],
      [10, 12],
      [0, 2],
      [2, 4],
      [6, 8],
      [8, 10],
    ].map(([a = 0, b = 0]) => [a, b, `${a * 500}–${b * 500} об./мин.`] as const),
    podryad: false,
    kody: [H.rostNeBolee, H.postoyanno, H.naibRost, H.pad, H.rost],
    nastoyashchee: true,
    ryad: (rng) => {
      /* Момент растёт, держится на полке и падает на высоких оборотах. */
      const out = [rng.int(0, 3) * 10];
      const pik = rng.int(5, 9);
      const polka = rng.int(1, 3);
      for (let i = 1; i < 13; i += 1) {
        const prev = out[i - 1] ?? 0;
        const sh = i <= pik - polka ? rng.int(0, 3) * 10 : i <= pik ? 0 : -rng.int(1, 2) * 10;
        out.push(Math.max(0, Math.min(140, prev + sh)));
      }
      return out;
    },
  },
  {
    chto: 'На графике изображена зависимость температуры от времени в процессе разогрева двигателя легкового автомобиля. На горизонтальной оси отмечено время в минутах, прошедшее с момента запуска двигателя, на вертикальной оси — температура двигателя в градусах Цельсия.',
    sub: 'температура',
    rod: 'f',
    rodPad: 'температуры',
    ed: '°C',
    komu: 'каждому интервалу времени характеристику температуры на этом интервале',
    levo: 'Интервалы времени',
    podpisiX: Array.from({ length: 11 }, (_, i) => String(i)),
    x: Array.from({ length: 11 }, (_, i) => i),
    os: { min: 0, max: 100, shag: 10 },
    tochki: false,
    kletka: 28,
    podpisOsiX: 'мин',
    podpisOsiY: '°C',
    periody: [
      [0, 1],
      [1, 3],
      [3, 5],
      [5, 6],
      [6, 7],
      [7, 8],
      [8, 10],
      [2, 4],
      [3, 4],
    ].map(([a = 0, b = 0]) => [a, b, `${a}–${b} мин.`] as const),
    podryad: false,
    kody: [H.naimRost, H.naibRost, H.pad, H.vPredelah, H.neBolee, H.rostDostig, H.prirostMenee],
    ryad: (rng) => {
      /* Разогрев: сначала растёт, в конце может немного остыть. */
      const out = [rng.int(1, 3) * 10];
      for (let i = 1; i < 11; i += 1) {
        const prev = out[i - 1] ?? 0;
        const sh = i < 7 ? rng.int(0, 3) * 10 : rng.int(-1, 1) * 10;
        out.push(Math.max(0, Math.min(90, prev + sh)));
      }
      return out;
    },
  },
];

/* ── Тексты характеристик ─────────────────────────────────────── */

function ch(x: number): string {
  return chTekst(Math.round(x * 1000), 1000);
}

function tekstHar(sy: Syuzhet, c: number, a: number, b: number): string {
  const f = (k: string): string => FORMY[k]?.[sy.rod] ?? '';
  const N = sy.sub;
  const ed = sy.ed;
  if (sy.avtobus === true) {
    const t = tekstAvtobusa(c, a);
    if (t !== null) return t;
  }
  if (sy.nastoyashchee === true) {
    const pr = 'при увеличении числа оборотов';
    switch (c) {
      case H.rost:
        return `${pr} ${N} растёт`;
      case H.pad:
        return `${pr} ${N} падает`;
      case H.postoyanno:
        return `${pr} ${N} не меняется`;
      case H.rostNeBolee:
        return `${pr} ${N} растёт, но не превышает ${ch(a)} ${ed}`;
      case H.naibRost:
        return `${pr} самый быстрый рост ${sy.rodPad}`;
      default:
        break;
    }
  }
  switch (c) {
    case H.rost:
      return `${N} ${f('rosl')} в течение всего периода`;
    case H.pad:
      return `${N} ${f('padal')} в течение всего периода`;
    case H.rostPad:
      return `${N} сначала ${f('rosl')}, а затем ${f('padal')}`;
    case H.padRost:
      return `${N} сначала ${f('padal')}, а затем ${f('rosl')}`;
    case H.postoyanno:
      return `${N} не ${f('izm')}`;
    case H.maxVse:
      return `${N} ${f('dostig')} максимума за всё время наблюдений`;
    case H.minVse:
      return `${N} ${f('dostig')} минимума за всё время наблюдений`;
    case H.naibRost:
      return `самый быстрый рост ${sy.rodPad}`;
    case H.naibPad:
      return `самое быстрое падение ${sy.rodPad}`;
    case H.naimRost:
      return `самый медленный рост ${sy.rodPad}`;
    case H.neBolee:
      return `${N} не ${f('prev')} ${ch(a)} ${ed}`;
    case H.neMenee:
      return `${N} не ${f('opusk')} ниже ${ch(a)} ${ed}`;
    case H.menshe:
      return `в течение всего периода ${N} ${f('byl')} меньше ${ch(a)} ${ed}`;
    case H.vPredelah:
      return `${N} ${f('nahod')} в пределах от ${ch(a)} до ${ch(b)} ${ed}`;
    case H.mezhdu:
      return `${N} ${f('byl')} больше ${ch(a)}, но меньше ${ch(b)} ${ed}`;
    case H.vtroe:
      return `за период ${N} ${f('vyros')} более чем втрое`;
    case H.rostDostig:
      return `${N} ${f('rosl')} и на этом интервале ${f('dostig')} ${ch(a)} ${ed}`;
    case H.prirostMenee:
      return `${N} ${f('rosl')}, и прирост составил менее ${ch(a)} ${ed}`;
    case H.rostNeBolee:
      return `${N} ${f('rosl')}, но не ${f('prev')} ${ch(a)} ${ed}`;
    case H.padNeNizhe:
      return `${N} ${f('padal')}, но не ${f('opusk')} ниже ${ch(a)} ${ed}`;
    case H.naibIzm:
      return `наибольшее изменение ${sy.rodPad} за период`;
    case H.minKoleb:
      return `наименьшие колебания ${sy.rodPad}`;
    case H.uvelichNa:
      return `за период ${N} ${f('vyros')} на ${ch(a)} ${ed}`;
    case H.posledniyMenshe:
      return `за последний месяц периода было продано меньше ${ch(a)} ${ed}`;
    case H.neSnizh:
      return `${N} не ${f('snizh')} в течение периода`;
    case H.chetyreRavnyh:
      return `четыре дня в течение периода ${N} ${f('prinim')} одно и то же значение`;
    default:
      throw new Error(`нет текста характеристики ${c}`);
  }
}

/* ── Пороги ───────────────────────────────────────────────────── */

/** Порог для характеристики c, верной про период v; null — нельзя. */
function porogi(c: number, v: readonly number[], os: OsY, rng: Rng): [number, number] | null {
  const max = Math.max(...v);
  const min = Math.min(...v);
  const s = os.shag;
  const r = (x: number): number => Math.round(x * 1000) / 1000;
  switch (c) {
    case H.neBolee:
    case H.rostNeBolee:
      return max + s > os.max ? null : [r(max + rng.int(0, 1) * s), 0];
    case H.neMenee:
    case H.padNeNizhe:
      return min - s < os.min ? null : [r(min - rng.int(0, 1) * s), 0];
    case H.menshe:
      return [r(max + rng.int(1, 2) * s), 0];
    case H.vPredelah: {
      const a = r(min - rng.int(0, 1) * s);
      const b = r(max + rng.int(0, 1) * s);
      return b - a < 2 * s || a < os.min || b > os.max ? null : [a, b];
    }
    case H.mezhdu:
      return [r(min - s), r(max + s)];
    case H.rostDostig: {
      const kandidaty = v.slice(1).filter((x) => x > (v[0] ?? 0));
      return kandidaty.length === 0 ? null : [rng.pick(kandidaty), 0];
    }
    case H.prirostMenee: {
      const d = (v[v.length - 1] ?? 0) - (v[0] ?? 0);
      return [r(d + rng.int(1, 2) * s), 0];
    }
    case H.uvelichNa:
      return [r((v[v.length - 1] ?? 0) - (v[0] ?? 0)), 0];
    case H.posledniyMenshe:
      return [r((v[v.length - 1] ?? 0) + rng.int(1, 2) * s), 0];
    default:
      return [0, 0];
  }
}

/* ── Генерация и разбор (P01–P03) ─────────────────────────────── */

interface Process {
  sy: Syuzhet;
  k: Kontekst;
  /** Характеристика периода i: [код, a, b]. */
  har: [number, number, number][];
  /** Порядок характеристик в правом столбце: s[j] — период, чья характеристика стоит j-й. */
  s: number[];
  nazv: string[];
}

function sobrat(spisokSy: readonly Syuzhet[], p: Params): Process {
  const sy = spisokSy[num(p, 'sc')];
  if (sy === undefined) throw new Error('нет сюжета');
  const pe = spisok(p, 'pe');
  const kody = spisok(p, 'hk');
  const ha = spisok(p, 'ha');
  const hb = spisok(p, 'hb');
  const periody = pe.map((i) => {
    const q = sy.periody[i];
    if (q === undefined) throw new Error('нет периода');
    return [q[0], q[1]] as const;
  });
  return {
    sy,
    k: { y: spisok(p, 'y'), periody, x: sy.x },
    har: kody.map((c, i) => [c, ha[i] ?? 0, hb[i] ?? 0]),
    s: spisok(p, 's'),
    nazv: pe.map((i) => sy.periody[i]?.[2] ?? ''),
  };
}

function matrica(z: Process): boolean[][] {
  return z.k.periody.map((_, i) =>
    z.s.map((per) => {
      const [c, a, b] = z.har[per] ?? [0, 0, 0];
      return verna(z.k, i, c, a, b);
    }),
  );
}

function generirovat(rng: Rng, spisokSy: readonly Syuzhet[], sc: number): Params {
  const sy = spisokSy[sc];
  if (sy === undefined) throw new Error('нет сюжета');
  return podobrat(
    () => {
      const y = sy.ryad(rng);
      const n = sy.periody.length;
      let pe: number[];
      if (sy.podryad) {
        const st = rng.int(0, n - 4);
        pe = [st, st + 1, st + 2, st + 3];
      } else {
        pe = rng
          .sample(
            Array.from({ length: n }, (_, i) => i),
            4,
          )
          .sort((a, b) => a - b);
        /* Периоды не налезают друг на друга. */
        for (let i = 1; i < 4; i += 1) {
          if ((sy.periody[pe[i] ?? 0]?.[0] ?? 0) < (sy.periody[pe[i - 1] ?? 0]?.[1] ?? 0))
            return null;
        }
      }
      const k: Kontekst = {
        y,
        periody: pe.map((i) => [sy.periody[i]?.[0] ?? 0, sy.periody[i]?.[1] ?? 0] as const),
        x: sy.x,
      };
      const hk: number[] = [];
      const ha: number[] = [];
      const hb: number[] = [];
      for (let i = 0; i < 4; i += 1) {
        const v = y.slice(k.periody[i]?.[0] ?? 0, (k.periody[i]?.[1] ?? 0) + 1);
        const vernye = rng.sample(sy.kody, sy.kody.length).flatMap((c) => {
          const pr = porogi(c, v, sy.os, rng);
          return pr !== null && verna(k, i, c, pr[0], pr[1]) ? [[c, pr[0], pr[1]] as const] : [];
        });
        const h = vernye.find(([c]) => !hk.includes(c)) ?? vernye[0];
        if (h === undefined) return null;
        hk.push(h[0]);
        ha.push(h[1]);
        hb.push(h[2]);
      }
      return { sc, y, pe, hk, ha, hb, s: peremeshat(rng, 4) };
    },
    (p) => {
      if (p === null) return false;
      const z = sobrat(spisokSy, p);
      /* Тексты характеристик разные. */
      const t = z.har.map(([c, a, b]) => tekstHar(z.sy, c, a, b));
      if (new Set(t).size !== 4) return false;
      return sopostavleniya(matrica(z)).length === 1;
    },
  ) as Params;
}

function otvetProcessa(z: Process): string {
  return z.k.periody.map((_, i) => String(z.s.indexOf(i) + 1)).join('');
}

function opisaniePerioda(z: Process, i: number): string {
  const p = z.k.periody[i];
  if (p === undefined) return '';
  const v = z.k.y.slice(p[0], p[1] + 1).map(ch);
  return v.length <= 8 ? `значения по точкам: ${v.join('; ')}` : '';
}

function reshitProcess(z: Process, sdvig: number): Resheno {
  const otvet = otvetProcessa(z);
  const pravye = z.s.map((per) => {
    const [c, a, b] = z.har[per] ?? [0, 0, 0];
    return tekstHar(z.sy, c, a, b);
  });
  const stroki = z.k.periody.map((_, i) => {
    const j = z.s.indexOf(i);
    const op = opisaniePerioda(z, i);
    return `${BUKVY_RU[i]}) ${z.nazv[i]}${op === '' ? '' : ` — ${op}`}: подходит ${j + 1}) «${pravye[j] ?? ''}».`;
  });
  const hints: HintStep[] = [0, 1].map((i) =>
    vopros(
      `Какая характеристика подходит к периоду ${BUKVY_RU[i]}) ${z.nazv[i]}?`,
      `${z.s.indexOf(i) + 1}) ${pravye[z.s.indexOf(i)] ?? ''}`,
      pravye.map((t, j) => `${j + 1}) ${t}`),
      sdvig + i,
      'Проверь каждую характеристику по точкам этого периода: верной должна быть ровно одна.',
    ),
  );
  return {
    otvet,
    etapy: [
      etap(
        'Читаем каждый период',
        'Для каждого периода смотрим на точки графика от его начала до конца и проверяем характеристики.',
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

function risunokProcessa(z: Process): string {
  const ris = grafikTochki({
    podpisiX: z.sy.podpisiX,
    y: z.k.y,
    os: z.sy.os,
    tochki: z.sy.tochki,
    ...(z.sy.kletka === undefined ? {} : { kletka: z.sy.kletka }),
    ...(z.sy.podpisOsiX === undefined ? {} : { podpisOsiX: z.sy.podpisOsiX }),
    ...(z.sy.podpisOsiY === undefined ? {} : { podpisOsiY: z.sy.podpisOsiY }),
    ...(z.sy.gruppyX === undefined ? {} : { gruppyX: z.sy.gruppyX }),
    ...(z.sy.granicy === undefined ? {} : { granicy: z.sy.granicy }),
    opisanie: z.sy.chto.split('.')[0] ?? '',
  });
  const pravye = z.s.map((per, j) => {
    const [c, a, b] = z.har[per] ?? [0, 0, 0];
    return `${j + 1}) ${tekstHar(z.sy, c, a, b)}`;
  });
  return blokSootv(
    ris,
    tablicaSootv(
      [z.sy.levo, 'Характеристики'],
      z.nazv.map((t, i) => `${BUKVY_RU[i]}) ${t}`),
      pravye,
    ),
  );
}

const TEKST_POSLE = 'В таблице под каждой буквой укажите соответствующий номер.';

function prototipProcessa(o: {
  id: string;
  gruppa: string;
  title: string;
  spisokSy: readonly Syuzhet[];
  zadach: number;
}): Prototip {
  return {
    id: o.id,
    gruppa: o.gruppa,
    title: o.title,
    tip: 'cifry',
    zadach: o.zadach,
    generate: (rng) => {
      /* Сюжет, у которого числа не подобрались, уступает другому. */
      for (let i = 0; ; i += 1) {
        try {
          return generirovat(rng, o.spisokSy, rng.int(0, o.spisokSy.length - 1));
        } catch (e) {
          if (i > 20) throw e;
        }
      }
    },
    text: (p) => {
      const z = sobrat(o.spisokSy, p);
      return `${z.sy.chto} Пользуясь рисунком, поставьте в соответствие ${z.sy.komu}. ${TEKST_POSLE}`;
    },
    risunok: (p) => risunokProcessa(sobrat(o.spisokSy, p)),
    solve: (p) =>
      reshitProcess(
        sobrat(o.spisokSy, p),
        spisok(p, 'y').reduce((a, b) => a + b, 0),
      ),
    proverka: (p) => {
      const vse = sopostavleniya(matrica(sobrat(o.spisokSy, p)));
      if (vse.length !== 1) throw new Error(`сопоставлений ${vse.length}`);
      return vse[0] ?? '';
    },
  };
}

/* ── P01. Автобус: скорость по минутам ─────────────────────────── */

const AVTOBUS: Syuzhet = {
  chto: 'На графике изображена зависимость скорости движения рейсового автобуса от времени. На вертикальной оси отмечена скорость автобуса в км/ч, на горизонтальной — время в минутах, прошедшее с начала движения автобуса.',
  sub: 'скорость автобуса',
  rod: 'f',
  rodPad: 'скорости автобуса',
  ed: 'км/ч',
  komu: 'каждому интервалу времени характеристику движения автобуса на этом интервале',
  levo: 'Интервалы времени',
  podpisiX: Array.from({ length: 23 }, (_, i) => (i % 2 === 0 ? String(i) : '')),
  x: Array.from({ length: 23 }, (_, i) => i),
  os: { min: 0, max: 100, shag: 20 },
  tochki: false,
  kletka: 14,
  podpisOsiX: 'мин',
  podpisOsiY: 'км/ч',
  periody: [0, 4, 8, 12, 16, 18].map((a) => [a, a + 4, `${a}–${a + 4} мин.`] as const),
  podryad: false,
  avtobus: true,
  kody: [H.stop1, H.stop2, H.dvePostoyanno, H.maxVse, H.neMenee, H.neBolee],
  ryad: (rng) => {
    /* Перегоны между остановками: разгон, иногда ровный ход, торможение. */
    const y = [0];
    while (y.length < 23) {
      const v = rng.pick([40, 60, 60, 80, 100]);
      const razgon = v >= 80 ? [v - 40, v] : [v];
      const hod = rng.next() < 0.5 ? [v, v] : rng.next() < 0.5 ? [v] : [];
      const tormoz = v >= 80 && rng.next() < 0.5 ? [v - 40, 0] : [0];
      const stop = rng.pick([[], [0], [0, 0]]);
      y.push(...razgon, ...hod, ...tormoz, ...stop);
    }
    return y.slice(0, 23);
  },
};

function tekstAvtobusa(c: number, a: number): string | null {
  switch (c) {
    case H.stop1:
      return 'автобус сделал остановку длительностью ровно 1 минута';
    case H.stop2:
      return 'автобус сделал остановку длительностью 2 минуты';
    case H.dvePostoyanno:
      return 'две минуты автобус двигался с постоянной ненулевой скоростью';
    case H.maxVse:
      return 'скорость автобуса достигла максимума за всё время движения';
    case H.neMenee:
      return `скорость автобуса была не меньше ${a} км/ч на всём интервале`;
    case H.neBolee:
      return `скорость автобуса была не больше ${a} км/ч на всём интервале`;
    default:
      return null;
  }
}

export const P01_07 = prototipProcessa({
  id: 'P01',
  gruppa: 'A',
  title: 'Скорость автобуса: остановки и максимум',
  spisokSy: [AVTOBUS],
  zadach: 24,
});
export const P02_07 = prototipProcessa({
  id: 'P02',
  gruppa: 'A',
  title: 'Точки по периодам: рост, падение, максимум',
  spisokSy: SYUZHETY_TOCHKI,
  zadach: 36,
});
export const P03_07 = prototipProcessa({
  id: 'P03',
  gruppa: 'A',
  title: 'График зависимости: пульс, момент, разогрев',
  spisokSy: SYUZHETY_LINII,
  zadach: 30,
});

/* ── P04. Таблица доходов и расходов ──────────────────────────── */

const T = {
  rashodBolshe: 0,
  naimRashod: 1,
  naibDohod: 2,
  naibRaznica: 3,
  dohodBolshePred: 4,
  dohodMenshePred: 5,
  rashodBolshePred: 6,
  rashodMenshePred: 7,
  naibPadenieDohoda: 8,
  ravny: 9,
  naimDohod: 10,
} as const;

/** Месяц m (номер в таблице, с 1) — правда ли характеристика c. */
function vernaTabl(d: readonly number[], r: readonly number[], m: number, c: number): boolean {
  const n = d.length;
  const dm = d[m] ?? 0;
  const rm = r[m] ?? 0;
  const drugie = Array.from({ length: n }, (_, i) => i).filter((i) => i !== m);
  switch (c) {
    case T.rashodBolshe:
      return rm > dm;
    case T.naimRashod:
      return drugie.every((i) => rm < (r[i] ?? 0));
    case T.naibDohod:
      return drugie.every((i) => dm > (d[i] ?? 0));
    case T.naimDohod:
      return drugie.every((i) => dm < (d[i] ?? 0));
    case T.naibRaznica:
      return drugie.every((i) => dm - rm > (d[i] ?? 0) - (r[i] ?? 0));
    case T.dohodBolshePred:
      return m > 0 && dm > (d[m - 1] ?? 0);
    case T.dohodMenshePred:
      return m > 0 && dm < (d[m - 1] ?? 0);
    case T.rashodBolshePred:
      return m > 0 && rm > (r[m - 1] ?? 0);
    case T.rashodMenshePred:
      return m > 0 && rm < (r[m - 1] ?? 0);
    case T.naibPadenieDohoda: {
      const pad = (i: number): number => (i > 0 ? (d[i - 1] ?? 0) - (d[i] ?? 0) : -Infinity);
      return pad(m) > 0 && drugie.every((i) => pad(m) > pad(i));
    }
    case T.ravny:
      return dm === rm;
    default:
      return false;
  }
}

function tekstTabl(c: number, s: string, po: string): string {
  switch (c) {
    case T.rashodBolshe:
      return 'расход в этом месяце превысил доход';
    case T.naimRashod:
      return `наименьший расход в период с ${s} по ${po}`;
    case T.naibDohod:
      return `наибольший доход в период с ${s} по ${po}`;
    case T.naimDohod:
      return `наименьший доход в период с ${s} по ${po}`;
    case T.naibRaznica:
      return 'наибольшая разница между доходом и расходом';
    case T.dohodBolshePred:
      return 'доход в этом месяце больше, чем доход в предыдущем';
    case T.dohodMenshePred:
      return 'доход в этом месяце меньше, чем доход в предыдущем';
    case T.rashodBolshePred:
      return 'расход в этом месяце больше, чем расход в предыдущем';
    case T.rashodMenshePred:
      return 'расход в этом месяце меньше, чем расход в предыдущем';
    case T.naibPadenieDohoda:
      return `наибольшее падение дохода по сравнению с предыдущим месяцем в период с ${s} по ${po}`;
    case T.ravny:
      return 'доход в этом месяце равен расходу';
    default:
      throw new Error('нет текста');
  }
}

interface Tabl {
  m0: number;
  d: number[];
  r: number[];
  /** Номера месяцев таблицы (с 1) для букв А–Г. */
  mes: number[];
  hk: number[];
  s: number[];
}

function chitatTabl(p: Params): Tabl {
  return {
    m0: num(p, 'm0'),
    d: spisok(p, 'd'),
    r: spisok(p, 'r'),
    mes: spisok(p, 'mes'),
    hk: spisok(p, 'hk'),
    s: spisok(p, 's'),
  };
}

const imyaMes = (t: Tabl, i: number): string => MES_IM[(t.m0 + i) % 12] ?? '';
const rodMes = (t: Tabl, i: number): string => MES_ROD[(t.m0 + i) % 12] ?? '';

function matricaTabl(t: Tabl): boolean[][] {
  return t.mes.map((m) => t.s.map((j) => vernaTabl(t.d, t.r, m, t.hk[j] ?? -1)));
}

export const P04_07: Prototip = {
  id: 'P04',
  gruppa: 'A',
  title: 'Доходы и расходы по таблице',
  tip: 'cifry',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => {
        const n = 5;
        const d = Array.from({ length: n }, () => rng.int(14, 28) * 5);
        const r = Array.from({ length: n }, () => rng.int(14, 28) * 5);
        const mes = [1, 2, 3, 4];
        const hk: number[] = [];
        for (const m of mes) {
          const vernye = rng
            .sample(Object.values(T), 11)
            .filter((c) => vernaTabl(d, r, m, c) && !hk.includes(c));
          hk.push(vernye[0] ?? -1);
        }
        return { m0: rng.int(0, 11), d, r, mes, hk, s: peremeshat(rng, 4) } as Params;
      },
      (p) => {
        const t = chitatTabl(p);
        return !t.hk.includes(-1) && sopostavleniya(matricaTabl(t)).length === 1;
      },
    );
  },
  text(p) {
    const t = chitatTabl(p);
    return `В таблице показаны доходы и расходы фирмы за ${t.d.length} месяцев — с ${rodMes(t, 0)} по ${imyaMes(t, t.d.length - 1)}. Пользуясь таблицей, поставьте в соответствие каждому из указанных месяцев характеристику доходов и расходов в этом месяце. ${TEKST_POSLE}`;
  },
  risunok(p) {
    const t = chitatTabl(p);
    const ris = tablica({
      shapka: [['Месяц', 'Доход, тыс. руб.', 'Расход, тыс. руб.']],
      stroki: t.d.map((x, i) => [
        imyaMes(t, i).replace(/^./, (c) => c.toUpperCase()),
        String(x),
        String(t.r[i] ?? 0),
      ]),
      opisanie: 'Доходы и расходы фирмы по месяцам',
    });
    const s0 = rodMes(t, 0);
    const po = imyaMes(t, t.d.length - 1);
    return blokSootv(
      ris,
      tablicaSootv(
        ['Месяцы', 'Характеристики'],
        t.mes.map((m, i) => `${BUKVY_RU[i]}) ${imyaMes(t, m)}`),
        t.s.map((per, j) => `${j + 1}) ${tekstTabl(t.hk[per] ?? 0, s0, po)}`),
      ),
    );
  },
  solve(p) {
    const t = chitatTabl(p);
    const otvet = t.mes.map((_, i) => String(t.s.indexOf(i) + 1)).join('');
    const s0 = rodMes(t, 0);
    const po = imyaMes(t, t.d.length - 1);
    const pravye = t.s.map((per) => tekstTabl(t.hk[per] ?? 0, s0, po));
    return {
      otvet,
      etapy: [
        etap(
          'Проверяем месяцы',
          ...t.mes.map((m, i) => {
            const j = t.s.indexOf(i);
            return `${BUKVY_RU[i]}) ${imyaMes(t, m)}: доход $${t.d[m] ?? 0}$, расход $${t.r[m] ?? 0}$ (в предыдущем месяце: $${t.d[m - 1] ?? 0}$ и $${t.r[m - 1] ?? 0}$) — подходит ${j + 1}) «${pravye[j] ?? ''}».`;
          }),
        ),
        etap(
          'Записываем ответ',
          `Цифры по порядку букв: ${otvet.split('').join(', ')}.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [0, 1].map((i) =>
        vopros(
          `Какая характеристика подходит к месяцу ${BUKVY_RU[i]}) ${imyaMes(t, t.mes[i] ?? 0)}?`,
          `${t.s.indexOf(i) + 1}) ${pravye[t.s.indexOf(i)] ?? ''}`,
          pravye.map((x, j) => `${j + 1}) ${x}`),
          (t.d[0] ?? 0) + i,
          'Сравни доход и расход этого месяца между собой и с предыдущим месяцем.',
        ),
      ),
    };
  },
  proverka(p) {
    const vse = sopostavleniya(matricaTabl(chitatTabl(p)));
    if (vse.length !== 1) throw new Error(`сопоставлений ${vse.length}`);
    return vse[0] ?? '';
  },
};
