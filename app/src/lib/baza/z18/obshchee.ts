/**
 * База, «Числа и неравенства»: общее для прототипов — таблица
 * соответствия в условии (KaTeX, массив из двух столбцов), перебор
 * соответствий, приближённая запись чисел.
 */

import type { Params } from '../types';

export const BUKVY_RU = ['А', 'Б', 'В', 'Г'] as const;
export const TOCHKI = ['A', 'B', 'C', 'D'] as const;

/** Элемент списка по номеру — с проверкой. */
export function at<T>(a: readonly T[], i: number): T {
  const x = a[i];
  if (x === undefined) throw new Error(`нет элемента ${i}`);
  return x;
}

/** Все перестановки 0..n−1. */
export function perestanovki(n: number): number[][] {
  if (n === 0) return [[]];
  return perestanovki(n - 1).flatMap((r) =>
    Array.from({ length: n }, (_, i) => [...r.slice(0, i), n - 1, ...r.slice(i)]),
  );
}

/**
 * Соответствия «левый столбец → правый», при которых подходит каждая
 * пара: ответ — номера правого столбца (с 1) под каждым элементом
 * левого. Ровно одно соответствие — признак правильной задачи.
 */
export function vseSootvetstviya(podhodit: (levyy: number, pravyy: number) => boolean): string[] {
  return perestanovki(4)
    .filter((perm) => perm.every((p, k) => podhodit(k, p)))
    .map((perm) => perm.map((p) => String(p + 1)).join(''));
}

export function edinstvennoe(vse: readonly string[]): string {
  if (vse.length !== 1) throw new Error(`соответствий ${vse.length}, а нужно одно`);
  return at(vse, 0);
}

/** Формула ячейки: крупные дроби (в строке \dfrac набирается мелко).
    «… или …» — две формулы со словом между ними: на узком экране ячейка
    переносится по «или», а не обрезается. */
const yacheyka = (tex: string): string =>
  tex
    .split(' \\text{ или } ')
    .map((t) => `$\\displaystyle ${t.replace(/\\dfrac/g, '\\frac')}$`)
    .join(' или ');

/**
 * Таблица условия — HTML (как у таблицы соответствия №2,
 * components/baza/sootvetstvie.css) с формулами $…$ в ячейках. Метка
 * data-tex: тренажёр, предпросмотр и лист набирают формулы KaTeX перед
 * показом (lib/baza/listBazy.ts → risunokHtml). Левые — TeX, у них
 * подпись слева («А)», «A»); правые — TeX с номером, null — столбца нет.
 */
export function tablicaHtml(
  zagolovki: readonly [string, string],
  levye: readonly { metka: string; tex: string }[],
  pravye: readonly string[] | null,
): string {
  const stroki = levye
    .map((l, i) => {
      const levaya = `<td>${l.metka === '' ? '' : `${l.metka}&nbsp;`}${yacheyka(l.tex)}</td>`;
      const pravaya = pravye === null ? '' : `<td>${i + 1})&nbsp;${yacheyka(at(pravye, i))}</td>`;
      return `<tr>${levaya}${pravaya}</tr>`;
    })
    .join('');
  const shapka =
    pravye === null
      ? `<th>${zagolovki[0]}</th>`
      : `<th>${zagolovki[0]}</th><th>${zagolovki[1]}</th>`;
  return `<table class="baza-sootv baza-sootv--tex" data-tex><thead><tr>${shapka}</tr></thead><tbody>${stroki}</tbody></table>`;
}

/** Строка левого столбца с буквой: «А)» и формула. */
export const sBukvoy = (k: number, tex: string): { metka: string; tex: string } => ({
  metka: `${at(BUKVY_RU, k)})`,
  tex,
});

/** Приближённое значение в TeX: 2.236 → «2{,}24» (знаков после запятой — d). */
export function priblTex(x: number, d = 2): string {
  const s = (Math.round(x * 10 ** d) / 10 ** d).toFixed(d).replace(/0+$/, '').replace(/\.$/, '');
  return s.replace('.', '{,}').replace(/^-/, '-');
}

/** Десятичное число в TeX и в подписи по целому числу десятых/сотых. */
export function dTex(m: number, n: number): string {
  const s = String(m / n);
  return s.replace('.', '{,}');
}

/** Список целых из параметров. */
export function celye(p: Params, key: string): number[] {
  const v = p[key];
  if (!Array.isArray(v)) throw new Error(`нет списка ${key}`);
  return v;
}

/** Число из параметров. */
export function chislo(p: Params, key: string): number {
  const v = p[key];
  if (typeof v !== 'number') throw new Error(`нет числа ${key}`);
  return v;
}

/** Сдвиг места верного варианта в подсказках — из параметров задачи. */
export const sdvigNomera = (p: Params): number =>
  JSON.stringify(p)
    .split('')
    .reduce((a, c) => a + c.charCodeAt(0), 0);
