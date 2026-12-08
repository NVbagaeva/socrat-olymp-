/**
 * ОГЭ, задание 6 «Дроби и степени»: точная арифметика.
 *
 * Все значения — рациональные числа на BigInt: числитель и знаменатель,
 * дробь всегда несократима, знаменатель положителен. Никакой плавающей
 * точки: 0,1 + 0,2 здесь ровно 0,3, а «конечна ли десятичная дробь»
 * решается по знаменателю (только двойки и пятёрки).
 */

export interface Q {
  /** Числитель со знаком. */
  readonly c: bigint;
  /** Знаменатель, больше нуля. */
  readonly z: bigint;
}

const modul = (x: bigint) => (x < 0n ? -x : x);

/** НОД двух целых (BigInt), всегда неотрицательный. */
export function nodB(a: bigint, b: bigint): bigint {
  let x = modul(a);
  let y = modul(b);
  while (y !== 0n) [x, y] = [y, x % y];
  return x;
}

/** НОД двух целых чисел. */
export function nod(a: number, b: number): number {
  return Number(nodB(BigInt(a), BigInt(b)));
}

/** НОК двух натуральных чисел. */
export function nok(a: number, b: number): number {
  return (a / nod(a, b)) * b;
}

/** Дробь c/z, сокращённая; знак — у числителя. */
export function q(c: number | bigint, z: number | bigint = 1): Q {
  let cc = BigInt(c);
  let zz = BigInt(z);
  if (zz === 0n) throw new Error('Знаменатель равен нулю');
  if (zz < 0n) {
    cc = -cc;
    zz = -zz;
  }
  const g = nodB(cc, zz);
  return g > 1n ? { c: cc / g, z: zz / g } : { c: cc, z: zz };
}

export const plyus = (a: Q, b: Q): Q => q(a.c * b.z + b.c * a.z, a.z * b.z);
export const minus = (a: Q, b: Q): Q => q(a.c * b.z - b.c * a.z, a.z * b.z);
export const umn = (a: Q, b: Q): Q => q(a.c * b.c, a.z * b.z);
export const del = (a: Q, b: Q): Q => q(a.c * b.z, a.z * b.c);
export const protiv = (a: Q): Q => ({ c: -a.c, z: a.z });
export const obratnaya = (a: Q): Q => q(a.z, a.c);
export const modulQ = (a: Q): Q => ({ c: modul(a.c), z: a.z });
export const ravny = (a: Q, b: Q) => a.c === b.c && a.z === b.z;
export const celoe = (a: Q) => a.z === 1n;
export const otric = (a: Q) => a.c < 0n;
export const nol = (a: Q) => a.c === 0n;

/** Степень с целым показателем (в том числе отрицательным и нулевым). */
export function stepen(a: Q, n: number): Q {
  if (n < 0) return stepen(obratnaya(a), -n);
  return q(a.c ** BigInt(n), a.z ** BigInt(n));
}

/** Число в записи задачника: «3,6», «-0,4», «54» → дробь. */
export function desyat(s: string): Q {
  const m = /^([-−]?)(\d+)(?:[,.](\d+))?$/.exec(s.trim());
  if (m === null) throw new Error(`Не десятичная дробь: «${s}»`);
  const [, znak = '', cel = '', drob = ''] = m;
  const c = BigInt(`${cel}${drob}`) * (znak === '' ? 1n : -1n);
  return q(c, 10n ** BigInt(drob.length));
}

/**
 * Сколько знаков после запятой у десятичной записи; null — дробь
 * бесконечная (в знаменателе есть множитель, кроме 2 и 5).
 */
export function znakov(a: Q): number | null {
  let z = a.z;
  let dvoek = 0;
  let pyatyorok = 0;
  while (z % 2n === 0n) {
    z /= 2n;
    dvoek += 1;
  }
  while (z % 5n === 0n) {
    z /= 5n;
    pyatyorok += 1;
  }
  return z === 1n ? Math.max(dvoek, pyatyorok) : null;
}

export const konechnaya = (a: Q) => znakovOk(a, Infinity);

/** Конечная десятичная дробь, не длиннее n знаков после запятой. */
export function znakovOk(a: Q, n: number): boolean {
  const k = znakov(a);
  return k !== null && k <= n;
}

/**
 * Десятичная запись с запятой и дефисом-минусом: «-0,68», «2,4», «18».
 * Только для конечных дробей.
 */
export function zapis(a: Q): string {
  const n = znakov(a);
  if (n === null) throw new Error(`Бесконечная дробь ${a.c}/${a.z}`);
  const m = 10n ** BigInt(n);
  const v = modul(a.c) * (m / a.z);
  const s = v.toString().padStart(n + 1, '0');
  const cel = s.slice(0, s.length - n);
  const drob = s.slice(s.length - n);
  return `${a.c < 0n ? '-' : ''}${cel}${n > 0 ? `,${drob}` : ''}`;
}

/** Значение для сравнения и грубых проверок (не для ответа). */
export const priblizhenno = (a: Q) => Number(a.c) / Number(a.z);
