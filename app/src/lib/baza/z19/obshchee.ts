/**
 * База, задание «Цифровая запись числа»: общее для прототипов —
 * цифры числа, признаки делимости словами, перебор.
 */

/** Цифры числа слева направо. */
export function cifry(n: number): number[] {
  return String(n).split('').map(Number);
}

export const summaCifr = (n: number): number => cifry(n).reduce((a, b) => a + b, 0);
export const proizvCifr = (n: number): number => cifry(n).reduce((a, b) => a * b, 1);
export const razlichny = (n: number): boolean => new Set(String(n)).size === String(n).length;

/** Число в тексте: больше четырёх знаков — с неразрывным пробелом между классами. */
export function chTekst(n: number): string {
  const s = String(n);
  return s.length > 4 ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : s;
}

/** Число в TeX с разделением классов. */
export function chTex(n: number): string {
  const s = String(n);
  return s.length > 4 ? s.replace(/\B(?=(\d{3})+(?!\d))/g, '\\,') : s;
}

function razlozhit(n: number): number[] {
  const out: number[] = [];
  let x = n;
  for (let p = 2; p <= x; p += 1) {
    if (x % p !== 0) continue;
    let st = 1;
    while (x % p === 0) {
      x /= p;
      st *= p;
    }
    out.push(st);
  }
  return out;
}

const PRAVILO: Record<number, string> = {
  2: 'последняя цифра чётная',
  4: 'число из двух последних цифр делится на $4$',
  8: 'число из трёх последних цифр делится на $8$',
  16: 'число из четырёх последних цифр делится на $16$',
  3: 'сумма цифр делится на $3$',
  9: 'сумма цифр делится на $9$',
  27: 'число делится на $27$ (проверяем делением)',
  5: 'последняя цифра $0$ или $5$',
  25: 'две последние цифры $00$, $25$, $50$ или $75$',
  10: 'последняя цифра $0$',
  11: 'разность сумм цифр на нечётных и на чётных местах делится на $11$',
};

/**
 * Признак делимости на N словами: N раскладывается на взаимно простые
 * множители, у каждого свой признак («на $3$ — сумма цифр делится на
 * $3$»). 2 и 5 в первой степени объединяются в 10.
 */
export function priznak(n: number): string {
  let f = razlozhit(n);
  if (f.includes(2) && f.includes(5)) f = [...f.filter((x) => x !== 2 && x !== 5), 10];
  const chasti = f.map((x) => `на $${x}$ — ${PRAVILO[x] ?? `проверяем делением на $${x}$`}`);
  if (chasti.length === 1) return `Признак делимости ${chasti[0] ?? ''}.`;
  return `$${n} = ${f.join(' \\cdot ')}$, множители взаимно просты, поэтому число должно делиться на каждый: ${chasti.join('; ')}.`;
}

/** Делится ли число на N — по записи, перебором остатков по цифрам (без деления числа целиком). */
export function delitsyaPoCifram(zapis: string, n: number): boolean {
  let r = 0;
  for (const c of zapis) r = (r * 10 + Number(c)) % n;
  return r === 0;
}

/** Все числа от a до b, подходящие под условие. */
export function perebor(a: number, b: number, goditsya: (n: number) => boolean): number[] {
  const out: number[] = [];
  for (let n = a; n <= b; n += 1) if (goditsya(n)) out.push(n);
  return out;
}

/** Все перестановки элементов списка (с повторами, если в списке есть одинаковые). */
export function perestanovki<T>(a: readonly T[]): T[][] {
  if (a.length <= 1) return [[...a]];
  return a.flatMap((x, i) =>
    perestanovki([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r]),
  );
}

/** «Число 1 2 3» в TeX через запятую: «0, 1, 5, 6». */
export const spisokCifr = (c: readonly number[]): string => c.map((x) => `$${x}$`).join(', ');
