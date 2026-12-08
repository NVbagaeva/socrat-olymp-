/**
 * Задание 8 ОГЭ: точная арифметика без плавающей точки.
 *
 * Drob — рациональное число p/q на BigInt (q > 0, несократимо).
 * Ответ задания 8 всегда рационален и записывается конечной
 * десятичной дробью; здесь же — запись числа для бланка и для TeX.
 */

export interface Drob {
  p: bigint;
  q: bigint;
}

const abs = (x: bigint) => (x < 0n ? -x : x);

export function nod(a: bigint, b: bigint): bigint {
  let x = abs(a);
  let y = abs(b);
  while (y !== 0n) [x, y] = [y, x % y];
  return x;
}

export function drob(p: bigint | number, q: bigint | number = 1n): Drob {
  let P = BigInt(p);
  let Q = BigInt(q);
  if (Q === 0n) throw new Error('Деление на ноль');
  if (Q < 0n) {
    P = -P;
    Q = -Q;
  }
  const g = nod(P, Q) || 1n;
  return { p: P / g, q: Q / g };
}

export const NOL = drob(0);
export const ODIN = drob(1);

export const slozh = (a: Drob, b: Drob) => drob(a.p * b.q + b.p * a.q, a.q * b.q);
export const vych = (a: Drob, b: Drob) => drob(a.p * b.q - b.p * a.q, a.q * b.q);
export const umn = (a: Drob, b: Drob) => drob(a.p * b.p, a.q * b.q);
export const del = (a: Drob, b: Drob) => drob(a.p * b.q, a.q * b.p);
export const ravny = (a: Drob, b: Drob) => a.p === b.p && a.q === b.q;
export const sravnit = (a: Drob, b: Drob) => {
  const d = a.p * b.q - b.p * a.q;
  return d < 0n ? -1 : d > 0n ? 1 : 0;
};
export const modul = (a: Drob): Drob => ({ p: abs(a.p), q: a.q });
export const celoe = (a: Drob) => a.q === 1n;

/** Целая степень (в том числе отрицательная). */
export function stepen(a: Drob, n: number): Drob {
  if (n < 0) return stepen(del(ODIN, a), -n);
  let r = ODIN;
  for (let i = 0; i < n; i += 1) r = umn(r, a);
  return r;
}

/** Целый квадратный корень (пол) из неотрицательного BigInt. */
export function isqrt(n: bigint): bigint {
  if (n < 0n) throw new Error('Корень из отрицательного');
  if (n < 2n) return n;
  let x = BigInt(Math.floor(Math.sqrt(Number(n))));
  while (x * x > n) x -= 1n;
  while ((x + 1n) * (x + 1n) <= n) x += 1n;
  return x;
}

/** Точный корень из дроби или null, если он иррационален. */
export function koren(a: Drob): Drob | null {
  if (a.p < 0n) return null;
  const p = isqrt(a.p);
  const q = isqrt(a.q);
  return p * p === a.p && q * q === a.q ? { p, q } : null;
}

/** Знаменатель — только двойки и пятёрки: дробь конечная. */
export function konechnaya(a: Drob): boolean {
  let q = a.q;
  while (q % 2n === 0n) q /= 2n;
  while (q % 5n === 0n) q /= 5n;
  return q === 1n;
}

/** Цифры конечной дроби: «−4», «4.9» без знака и запятой — части. */
function chasti(a: Drob): { minus: boolean; cel: string; drobn: string } {
  if (!konechnaya(a)) throw new Error(`Бесконечная дробь ${a.p}/${a.q}`);
  let k = 0;
  let q = a.q;
  let p = abs(a.p);
  while (q !== 1n) {
    p *= 10n;
    k += 1;
    const g = nod(p, q);
    p /= g;
    q /= g;
  }
  const s = p.toString().padStart(k + 1, '0');
  return {
    minus: a.p < 0n,
    cel: s.slice(0, s.length - k),
    drobn: s.slice(s.length - k),
  };
}

/** Число десятичных знаков конечной дроби. */
export const znakov = (a: Drob) => chasti(a).drobn.length;

/** Запись бланка: «4,9», «-12», «0,25» — без пробелов. */
export function blank(a: Drob): string {
  const c = chasti(a);
  return `${c.minus ? '-' : ''}${c.cel}${c.drobn === '' ? '' : `,${c.drobn}`}`;
}

/**
 * TeX числа: конечная дробь — десятичной записью («4{,}9», «10\,000»),
 * иначе — \frac. Разряды с 10 000 — узким пробелом, как в задачнике.
 */
export function tex(a: Drob): string {
  if (!konechnaya(a)) {
    return `${a.p < 0n ? '-' : ''}\\frac{${abs(a.p)}}{${a.q}}`;
  }
  const c = chasti(a);
  const cel = c.cel.length > 4 ? c.cel.replace(/\B(?=(\d{3})+(?!\d))/g, '\\,') : c.cel;
  return `${c.minus ? '-' : ''}${cel}${c.drobn === '' ? '' : `{,}${c.drobn}`}`;
}

/** TeX обыкновенной дробью: «\frac{30}{13}», целое — как есть. */
export function texDrob(a: Drob): string {
  if (a.q === 1n) return `${a.p}`;
  return `${a.p < 0n ? '-' : ''}\\frac{${abs(a.p)}}{${a.q}}`;
}

/** TeX смешанным числом: «2\frac{4}{13}». */
export function texSmesh(a: Drob): string {
  const m = abs(a.p);
  const cel = m / a.q;
  const ost = m % a.q;
  const z = a.p < 0n ? '-' : '';
  if (ost === 0n) return `${z}${cel}`;
  return cel === 0n ? `${z}\\frac{${ost}}{${a.q}}` : `${z}${cel}\\frac{${ost}}{${a.q}}`;
}

/** Число для ответа: Number — только для конечной дроби в разумных пределах. */
export const vChislo = (a: Drob) => Number(a.p) / Number(a.q);
