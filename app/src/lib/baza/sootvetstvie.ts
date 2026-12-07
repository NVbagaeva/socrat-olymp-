/**
 * Задачи базы на соответствие (№7 и подобные): перебор сопоставлений и
 * таблица «левый столбец — правый столбец» для условия.
 *
 * Однозначность проверяется перебором: каждая характеристика — условие
 * на элемент левого столбца; подходят те перестановки, где каждому
 * элементу досталась верная про него характеристика. Генератор берёт
 * только данные, у которых такая перестановка ровно одна.
 */

import { typeset } from '@/lib/tex';

/** Все перестановки 0..n−1. */
export function perestanovki(n: number): number[][] {
  if (n === 0) return [[]];
  return perestanovki(n - 1).flatMap((r) =>
    Array.from({ length: n }, (_, i) => [...r.slice(0, i), n - 1, ...r.slice(i)]),
  );
}

/**
 * Ответы-цифры всех сопоставлений, при которых верно[k][j] для элемента
 * k и доставшейся ему характеристики j. Ответ — номера характеристик
 * (с единицы) по порядку элементов.
 */
export function sopostavleniya(verno: readonly (readonly boolean[])[]): string[] {
  const n = verno.length;
  return perestanovki(n)
    .filter((perm) => perm.every((j, k) => verno[k]?.[j] === true))
    .map((perm) => perm.map((j) => String(j + 1)).join(''));
}

/**
 * Перемешать номера 0..n−1 (порядок характеристик в правом столбце) так,
 * чтобы ответ не вышел подряд идущими цифрами «1234».
 */
export function peremeshat(
  rng: { sample<T>(a: readonly T[], n: number): T[] },
  n: number,
): number[] {
  const ishodnye = Array.from({ length: n }, (_, i) => i);
  for (;;) {
    const s = rng.sample(ishodnye, n);
    if (s.some((x, i) => x !== i)) return s;
  }
}

/**
 * Таблица соответствия с формулами: левый и правый столбцы, ячейки — текст
 * с $…$ (набирается KaTeX на сборке). Строк — по большему из столбцов.
 */
export function tablicaSootv(
  zagolovki: readonly [string, string],
  levye: readonly string[],
  pravye: readonly string[],
): string {
  const n = Math.max(levye.length, pravye.length);
  const stroki = Array.from(
    { length: n },
    (_, i) => `<tr><td>${typeset(levye[i] ?? '')}</td><td>${typeset(pravye[i] ?? '')}</td></tr>`,
  ).join('');
  return `<table class="baza-sootv baza-sootv--dlinno"><thead><tr><th>${zagolovki[0]}</th><th>${zagolovki[1]}</th></tr></thead><tbody>${stroki}</tbody></table>`;
}

/** Таблица в один столбец: значения правого столбца, когда левый — рисунки. */
export function spisokSootv(zagolovok: string, pravye: readonly string[]): string {
  const stroki = pravye.map((s) => `<tr><td>${typeset(s)}</td></tr>`).join('');
  return `<table class="baza-sootv baza-sootv--spisok"><thead><tr><th>${zagolovok}</th></tr></thead><tbody>${stroki}</tbody></table>`;
}

/** Рисунок и таблица одним блоком условия: рисунок сверху, таблица под ним. */
export function blokSootv(risunok: string, tablica: string): string {
  return `<div class="baza-sootv-blok">${risunok}${tablica}</div>`;
}

export const BUKVY_RU = ['А', 'Б', 'В', 'Г'] as const;
export const BUKVY_LAT = ['A', 'B', 'C', 'D'] as const;
