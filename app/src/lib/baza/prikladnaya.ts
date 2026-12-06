/**
 * База, №10 и №11: общий каркас прототипов прикладной геометрии.
 *
 * Прототип описывается коротко: генератор чисел, условие, решение по
 * шагам (ответ — число) и независимый пересчёт. Каркас переводит ответ
 * в запись бланка, дописывает строку ответа в последний шаг и следит,
 * чтобы ответ был конечной десятичной дробью: иное — ошибка генератора,
 * такая задача в банк не попадёт.
 */

import { tex, zapis } from './chisla';
import { otvetStroka, type Rng } from './kirpichi';
import type { Etap, HintStep, Params, Prototip } from './types';

/** Число → запись бланка («2,5»). Не конечная дробь — ошибка. */
export function bl(x: number): string {
  const k = 1e6;
  const r = Math.round(x * k);
  if (!Number.isFinite(x) || Math.abs(x * k - r) > 1e-3) {
    throw new Error(`ответ ${x} — не конечная дробь`);
  }
  return zapis(r, k);
}

/** Число в тексте условия: «2,5». */
export const ch = (x: number): string => bl(x);
/** Число в TeX: «2{,}5». */
export const t = (x: number): string => tex(bl(x));
/** Вариант подсказки-числа. */
export const v = (x: number): string => `$${t(x)}$`;

/** Сумма числовых параметров — место верного варианта в подсказке. */
export const sdvig = (p: Params): number =>
  Object.values(p).reduce<number>(
    (s, x) => s + (typeof x === 'number' ? Math.round(Math.abs(x) * 7) : 0),
    0,
  );

export interface Reshenie {
  x: number;
  etapy: Etap[];
  hints: HintStep[];
}

export interface Opis {
  id: string;
  gruppa: string;
  title: string;
  zadach: number;
  gen(rng: Rng): Params;
  text(p: Params): string;
  reshit(p: Params, s: number): Reshenie;
  /** Независимый пересчёт ответа — другим путём, чем reshit. */
  proverka(p: Params): number;
  risunok?(p: Params): string;
}

export function prototip(o: Opis): Prototip {
  return {
    id: o.id,
    gruppa: o.gruppa,
    title: o.title,
    tip: 'chislo',
    zadach: o.zadach,
    generate: o.gen,
    text: o.text,
    solve(p) {
      const r = o.reshit(p, sdvig(p));
      const otvet = bl(r.x);
      const posl = r.etapy[r.etapy.length - 1];
      if (posl === undefined) throw new Error(`${o.id}: нет шагов`);
      const etapy = [
        ...r.etapy.slice(0, -1),
        { title: posl.title, lines: [...posl.lines, otvetStroka(otvet)] },
      ];
      return { otvet, etapy, hints: r.hints };
    },
    proverka: (p) => bl(o.proverka(p)),
    ...(o.risunok === undefined ? {} : { risunok: o.risunok }),
  };
}

/* ── Пифагоровы тройки ─────────────────────────────────────────── */

export const TROYKI: readonly (readonly [number, number, number])[] = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
  [20, 21, 29],
  [12, 35, 37],
  [9, 40, 41],
];

/**
 * Тройка, умноженная на k из списка: катеты в случайном порядке.
 * Отбор — по условию goditsya.
 */
export function troyka(
  rng: Rng,
  mnozhiteli: readonly number[],
  goditsya: (a: number, b: number, c: number) => boolean,
): [number, number, number] {
  for (let i = 0; i < 4000; i += 1) {
    const [a0, b0, c0] = rng.pick(TROYKI);
    const k = rng.pick(mnozhiteli);
    const [a, b] = rng.next() < 0.5 ? [a0 * k, b0 * k] : [b0 * k, a0 * k];
    const c = c0 * k;
    if (goditsya(a, b, c)) return [round(a), round(b), round(c)];
  }
  throw new Error('тройка не подобралась');
}

/** Округление до миллионных — чтобы 0,1 · 3 не давало хвостов. */
export const round = (x: number): number => Math.round(x * 1e6) / 1e6;

/**
 * Корень перебором с шагом: независимая проверка теоремы Пифагора.
 * Нецелый (по шагу) корень — NaN, пересчёт не сойдётся.
 */
export function korenPereborom(s: number, shag = 0.5): number {
  let x = 0;
  while (x * x < s - 1e-9) x = round(x + shag);
  return Math.abs(x * x - s) < 1e-6 ? x : Number.NaN;
}
