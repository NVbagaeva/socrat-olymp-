/**
 * Сюжет «Тарифы»: расчёты по данным сюжета — стоимость месяца и года,
 * перерасход, падежи месяцев и единиц. Чистые функции без случайности:
 * их берут и вопросы (zadachi.ts), и рисунок, и проверка
 * (scripts/check-oge-tarify.mjs).
 */

import type { Syuzhet, Tarif } from './tipy';

/** Гигабайты → целые сотые: 2,75 → 275. Сравнение и вычитание — без хвостов. */
export const sotye = (x: number): number => Math.round(x * 100);

export const MESYACY = {
  /** Им. п.: «август» — в таблицах и разборе. */
  im: [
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
  ],
  /** Предл. п.: «в августе». */
  pr: [
    'январе',
    'феврале',
    'марте',
    'апреле',
    'мае',
    'июне',
    'июле',
    'августе',
    'сентябре',
    'октябре',
    'ноябре',
    'декабре',
  ],
  /** Твор. п.: «по сравнению с августом». */
  tv: [
    'январём',
    'февралём',
    'мартом',
    'апрелем',
    'маем',
    'июнем',
    'июлем',
    'августом',
    'сентябрём',
    'октябрём',
    'ноябрём',
    'декабрём',
  ],
} as const;

/** Слово после числа: 1 минута, 2 минуты, 5 минут; дробное — как «2,5 гигабайта». */
export function slovo(n: number, formy: readonly [string, string, string]): string {
  if (!Number.isInteger(n)) return formy[1];
  const d = n % 100;
  const e = n % 10;
  if (d >= 11 && d <= 14) return formy[2];
  if (e === 1) return formy[0];
  if (e >= 2 && e <= 4) return formy[1];
  return formy[2];
}

export const GIGABAYT = ['гигабайт', 'гигабайта', 'гигабайт'] as const;
export const MINUTA = ['минута', 'минуты', 'минут'] as const;
export const PAKET = ['пакет', 'пакета', 'пакетов'] as const;
export const MESYAC = ['месяц', 'месяца', 'месяцев'] as const;

/** Минуты сверх пакета в месяце (0 — в пакете). */
export function lishMinut(t: Tarif, minuty: number): number {
  return Math.max(0, minuty - t.minuty);
}

/** Гигабайты сверх пакета, ГБ (0 — в пакете). */
export function lishGb(t: Tarif, gb: number): number {
  return Math.max(0, sotye(gb) - sotye(t.gb)) / 100;
}

/** Сколько докупленных пакетов интернета: неполный пакет оплачивается целиком. */
export function paketov(t: Tarif, gb: number): number {
  return Math.ceil(sotye(lishGb(t, gb)) / sotye(t.paket));
}

/** Расход месяца по тарифу: из чего складывается и итог, руб. */
export interface Stoimost {
  abonplata: number;
  zaMinuty: number;
  zaInternet: number;
  itogo: number;
}

/**
 * Стоимость месяца. SMS не считаются: во всех сюжетах SMS за год меньше
 * пакета одного месяца (это проверяет pnpm test:oge-tarify).
 */
export function stoimost(t: Tarif, minuty: number, gb: number): Stoimost {
  const zaMinuty = lishMinut(t, minuty) * t.tsenaMinuty;
  const zaInternet = paketov(t, gb) * t.tsenaPaketa;
  return {
    abonplata: t.abonplata,
    zaMinuty,
    zaInternet,
    itogo: t.abonplata + zaMinuty + zaInternet,
  };
}

/** Стоимость месяца i (0 — январь) по тарифу сюжета или другому тарифу. */
export function stoimostMesyaca(s: Syuzhet, i: number, t: Tarif = s.tarif): Stoimost {
  return stoimost(t, s.minuty[i]!, s.gb[i]!);
}

/** Расход за год по тарифу. */
export function stoimostGoda(s: Syuzhet, t: Tarif = s.tarif): number {
  return s.minuty.reduce((sum, _, i) => sum + stoimostMesyaca(s, i, t).itogo, 0);
}

/** Превышен ли пакет минут / интернета в месяце i. Ровно пакет — не превышение. */
export const prevyshenMinut = (s: Syuzhet, i: number, t: Tarif = s.tarif) =>
  s.minuty[i]! > t.minuty;
export const prevyshenGb = (s: Syuzhet, i: number, t: Tarif = s.tarif) =>
  sotye(s.gb[i]!) > sotye(t.gb);

/**
 * Характеристика периода «месяц i — месяц i + 1», как в задании ФИПИ:
 * 1 — минут больше, гигабайт меньше; 2 — гигабайт больше, минут меньше;
 * 3 — больше и того, и другого; 4 — меньше и того, и другого.
 * null — что-то не изменилось: такой период в вопрос не берётся.
 */
export function harakteristika(s: Syuzhet, i: number): 1 | 2 | 3 | 4 | null {
  const dm = s.minuty[i + 1]! - s.minuty[i]!;
  const dg = sotye(s.gb[i + 1]!) - sotye(s.gb[i]!);
  if (dm === 0 || dg === 0) return null;
  if (dm > 0) return dg > 0 ? 3 : 1;
  return dg > 0 ? 2 : 4;
}

export const HARAKTERISTIKI = [
  'расход минут увеличился, а расход гигабайтов уменьшился',
  'расход гигабайтов увеличился, а расход минут уменьшился',
  'расход минут увеличился и расход гигабайтов увеличился',
  'расход минут уменьшился и расход гигабайтов уменьшился',
] as const;

/**
 * Процент «b от a» и «на сколько процентов изменилось» — точно, если
 * ответ — конечная дробь не длиннее сотых; иначе null. Аргументы — целые
 * (минуты или сотые гигабайта).
 */
export function procent(a: number, b: number): { dolya: number; izmenenie: number } | null {
  if (a <= 0 || a === b) return null;
  if ((b * 10000) % a !== 0) return null;
  const sotyeDoli = (b * 10000) / a;
  return { dolya: sotyeDoli / 100, izmenenie: Math.abs(sotyeDoli - 10000) / 100 };
}
