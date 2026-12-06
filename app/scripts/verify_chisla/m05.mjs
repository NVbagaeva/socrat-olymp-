/* Решатели главы 5 «Признаки делимости».
   Перебираются сами числа (или все расстановки цифр), делимость
   проверяется делением, а не признаком, — так признак из решения
   проверяется независимо. Границы перебора обоснованы у каждой задачи. */

const S = (n) =>
  String(n)
    .split('')
    .reduce((a, c) => a + Number(c), 0);

/** Все перестановки массива (рекурсивно, в порядке убывания, если массив убывает). */
function* perestanovki(arr) {
  if (arr.length <= 1) {
    yield arr;
    return;
  }
  for (let i = 0; i < arr.length; i += 1) {
    const rest = [...arr.slice(0, i), ...arr.slice(i + 1)];
    for (const p of perestanovki(rest)) yield [arr[i], ...p];
  }
}

/** Коды сейфа: шестизначные, цифры различны и не нули, делятся на 72 — все 900 000 чисел подряд. */
const kodOk = (n) => {
  const s = String(n);
  return s.length === 6 && !s.includes('0') && new Set(s).size === 6 && n % 72 === 0;
};
const KODY = [];
for (let n = 100000; n <= 999999; n += 1) if (kodOk(n)) KODY.push(n);
const cifryKoda = (n) => String(n).split('').map(Number);

/** Числа из карточек 1…7 (все семь, каждая по разу). */
const KARTOCHKI = [...perestanovki([7, 6, 5, 4, 3, 2, 1])].map((p) => Number(p.join('')));
const izKartochek = (n) => String(n).split('').sort().join('') === '1234567';

/** Десятизначные числа, где каждая цифра 0…9 ровно по разу. */
const pandig = (n) => String(n).length === 10 && new Set(String(n)).size === 10;

/** «Уважительное» число: цифры различны, без нуля, делится на каждую свою цифру. */
const uvazh = (n) => {
  const c = String(n).split('').map(Number);
  return !c.includes(0) && new Set(c).size === c.length && c.every((d) => n % d === 0);
};

/** Все уважительные числа: перебор всех наборов различных ненулевых цифр во всех порядках
    (9 + 9·8 + … + 9! ≈ 10^6 чисел) — других чисел с различными ненулевыми цифрами нет. */
function vseUvazh() {
  const res = [];
  // n — число, used — маска уже взятых цифр; делимость на каждую цифру — делением
  const shag = (n, used) => {
    if (n > 0) {
      let ok = true;
      for (let d = 2; d <= 9 && ok; d += 1) if (used & (1 << d) && n % d !== 0) ok = false;
      if (ok) res.push(n);
    }
    for (let d = 1; d <= 9; d += 1) if (!(used & (1 << d))) shag(n * 10 + d, used | (1 << d));
  };
  shag(0, 0);
  return res;
}

/** Сумма цифр числа, заданного строкой цифр, после удвоения (столбиком). */
function summaUdvoennogo(cifry) {
  let perenos = 0;
  let s = 0;
  for (let i = cifry.length - 1; i >= 0; i -= 1) {
    const t = 2 * cifry[i] + perenos;
    s += t % 10;
    perenos = t >= 10 ? 1 : 0;
  }
  return s + perenos;
}

/** Все значения S(2N) при S(N) = 100. Динамика по разрядам от младшего: состояние —
    (сколько суммы цифр осталось, перенос). Переходы — любая цифра 0…9, так что
    покрываются ВСЕ числа с суммой цифр 100 (с любым порядком цифр и нулями). */
function znacheniyaS2N(summa) {
  const memo = new Map();
  const f = (r, c) => {
    const key = r * 2 + c;
    if (memo.has(key)) return memo.get(key);
    const res = new Set();
    if (r === 0) res.add(c); // старших цифр больше нет; перенос — новая цифра 1
    for (let d = 1; d <= Math.min(9, r); d += 1) {
      const t = 2 * d + c;
      for (const v of f(r - d, t >= 10 ? 1 : 0)) res.add(v + (t % 10));
    }
    // цифра 0: при переносе 1 даёт цифру 1 и гасит перенос; при переносе 0 ничего не меняет
    if (c === 1 && r > 0) for (const v of f(r, 0)) res.add(v + 1);
    memo.set(key, res);
    return res;
  };
  return f(summa, 0);
}

const RESHATELI = {
  'm05-r': {
    proverka:
      'все шестизначные числа подряд; отбор: цифры различны и не нули, делимость на 72 — делением',
    reshit() {
      return {
        а: KODY.some((n) => [1, 2, 3, 4].every((d) => cifryKoda(n).includes(d))),
        б: KODY.some((n) => String(n).startsWith('98765')),
        в: Math.max(...KODY),
      };
    },
    primer: {
      а: (n) => kodOk(n) && [1, 2, 3, 4].every((d) => cifryKoda(n).includes(d)),
      в: (n, v) => kodOk(n) && n === v,
    },
  },

  'm05-z1': {
    proverka: 'все 5040 чисел из карточек 1…7; делимость — делением',
    reshit() {
      return {
        а: KARTOCHKI.some((n) => n % 4 === 0),
        б: KARTOCHKI.some((n) => n % 3 === 0),
        в: Math.max(...KARTOCHKI.filter((n) => n % 11 === 0)),
      };
    },
    primer: {
      а: (n) => izKartochek(n) && n % 4 === 0,
      в: (n, v) => izKartochek(n) && n % 11 === 0 && n === v,
    },
  },

  'm05-z2': {
    proverka:
      'все N ≤ 10^5: N − S(N) ≥ N − 45 при N < 10^5, поэтому для результата ≤ 4545 хватает N ≤ 4590',
    reshit() {
      const naTablo = (m) => {
        const res = [];
        for (let n = 1; n <= 1e5; n += 1) if (n - S(n) === m) res.push(n);
        return res;
      };
      return { а: naTablo(4545).length > 0, б: naTablo(2026).length > 0, в: naTablo(1998).length };
    },
    primer: {
      а: (n) => n - S(n) === 4545,
      в: (pr, v) => pr.length === v && new Set(pr).size === v && pr.every((n) => n - S(n) === 1998),
    },
  },

  'm05-z3': {
    proverka:
      'все расстановки цифр 0…9 без нуля впереди (9·9! чисел); делимость на 11 — делением (числа < 2^53)',
    reshit() {
      // обход в глубину: число собирается слева направо, p — цифры по местам
      let a = false;
      let b = false;
      let v = 0;
      const p = [];
      const shag = (n, used) => {
        if (p.length === 10) {
          if (n % 11 !== 0) return;
          a = true;
          if ([0, 2, 4, 6, 8].every((i) => p[i] % 2 === 1)) b = true;
          if (n > v) v = n;
          return;
        }
        for (let d = 0; d <= 9; d += 1) {
          if (used & (1 << d) || (p.length === 0 && d === 0)) continue;
          p.push(d);
          shag(n * 10 + d, used | (1 << d));
          p.pop();
        }
      };
      shag(0, 0);
      return { а: a, б: b, в: v };
    },
    primer: {
      а: (n) => pandig(n) && n % 11 === 0,
      в: (n, v) => pandig(n) && n % 11 === 0 && n === v,
    },
  },

  'm05-z4': {
    proverka:
      'динамика по разрядам перебирает все числа с суммой цифр 100 (любой длины, с нулями); значение S(2N) считается сложением столбиком',
    reshit() {
      const z = znacheniyaS2N(100);
      return { а: z.has(110), б: z.has(105), в: Math.min(...z) };
    },
    primer: {
      а: (c) =>
        c.every((d) => d >= 0 && d <= 9) &&
        c[0] > 0 &&
        c.reduce((s, d) => s + d, 0) === 100 &&
        summaUdvoennogo(c) === 110,
      в: (c, v) =>
        c.every((d) => d >= 0 && d <= 9) &&
        c[0] > 0 &&
        c.reduce((s, d) => s + d, 0) === 100 &&
        summaUdvoennogo(c) === v,
    },
  },

  'm05-z5': {
    proverka: 'все числа с различными ненулевыми цифрами (≈ 10^6), отбор уважительных',
    reshit() {
      const vse = vseUvazh();
      return {
        а: vse.some((n) => n >= 1000 && n <= 9999 && String(n).includes('5')),
        б: vse.some((n) => String(n).includes('5') && String(n).includes('2')),
        в: Math.max(...vse),
      };
    },
    primer: {
      а: (n) => n >= 1000 && n <= 9999 && String(n).includes('5') && uvazh(n),
      в: (n, v) => uvazh(n) && n === v,
    },
  },
};

export default RESHATELI;
