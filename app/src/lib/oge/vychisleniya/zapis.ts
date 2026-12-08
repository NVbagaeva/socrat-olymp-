/**
 * ОГЭ, задание 6: запись выражений и выкладок в TeX.
 *
 * Условие и разбор собираются строками TeX: дроби — \frac, смешанные
 * числа — 2\frac{3}{17}, умножение — \cdot, деление — двоеточие, как
 * в задачнике. Формула в строке текста набирается крупно
 * (\displaystyle): дроби задания — главное в нём, строчные \tfrac на
 * телефоне не прочесть.
 *
 * Длинная выкладка «A = B = C» режется на куски по знаку «=»: каждый
 * кусок — своя формула, и на узком экране строка переносится между
 * ними, а не уезжает вбок.
 */

import { celoe, otric, zapis, type Q } from './drob';

/** Обыкновенная дробь: fr(2, 7) → \frac{2}{7}, fr(-63, 60) → -\frac{63}{60}. */
export function fr(c: number | bigint, z: number | bigint): string {
  const cc = BigInt(c);
  return cc < 0n ? `-\\frac{${-cc}}{${z}}` : `\\frac{${cc}}{${z}}`;
}

/** Дробь из значения: целое — числом, остальное — \frac. */
export function frQ(x: Q): string {
  return celoe(x) ? `${x.c}` : fr(x.c, x.z);
}

/** Десятичная запись в TeX: 2{,}4, -0{,}68. */
export function dc(x: Q): string {
  return zapis(x).replace(',', '{,}');
}

/** Число задачника «3,6» → 3{,}6. */
export function dcs(s: string): string {
  return s.replace('−', '-').replace(',', '{,}');
}

/** В скобках, растущих под дробь. */
export const sk = (s: string) => `\\left(${s}\\right)`;

/** Число в скобках, если отрицательное: (−1000). */
export function vSkobkah(tex: string): string {
  return tex.startsWith('-') ? sk(tex) : tex;
}

/** Значение в скобках, если отрицательное (десятичная запись). */
export function dcSk(x: Q): string {
  return otric(x) ? sk(dc(x)) : dc(x);
}

/** Степень: 10^{-3}. */
export const st = (osn: string, p: number) => `${osn}^{${p}}`;

/** Формула в строке текста — крупные дроби. */
export const f = (tex: string) => `$\\displaystyle ${tex}$`;

/**
 * Зачёркнутое при сокращении число с новым значением — как в тетради:
 * над числителем (verh) или под знаменателем.
 */
export function zacherk(bylo: bigint | number, stalo: bigint | number, verh: boolean): string {
  return verh
    ? `\\overset{${stalo}}{\\cancel{${bylo}}}`
    : `\\underset{${stalo}}{\\cancel{${bylo}}}`;
}

/** Пояснение внутри цепочки: «(сокращаем на 3)» — словами, между формулами. */
const POYASNENIE = '§';
export const poyasnenie = (tekst: string) => `${POYASNENIE}${tekst}`;

/**
 * Цепочка равенств A = B = C: куски — отдельные формулы, перенос
 * строки возможен перед каждым «=». Повторы подряд выбрасываются.
 * Звено-пояснение (poyasnenie) выводится словами в скобках.
 */
export function cep(zvenya: readonly string[]): string {
  const chistye = zvenya.filter((z, i) => i === 0 || z !== zvenya[i - 1]);
  let pervaya = true;
  return chistye
    .map((z) => {
      if (z.startsWith(POYASNENIE)) return `(${z.slice(POYASNENIE.length)})`;
      const s = pervaya ? f(z) : `$=\\displaystyle ${z}$`;
      pervaya = false;
      return s;
    })
    .join(' ');
}
