/* Решатели главы 4 «Уравнения в целых числах».
   Везде неизвестные — неотрицательные или натуральные целые, и у каждой
   задачи пространство поиска конечно: границы обоснованы у решателя.
   Ответ находится перебором, а не вписывается. */

/** Можно ли набрать n из ящиков по p и q: перебор числа ящиков второго вида. */
function razlozhenie(n, p, q) {
  for (let y = 0; q * y <= n; y += 1) if ((n - q * y) % p === 0) return [(n - q * y) / p, y];
  return null;
}

/** Все значения 4x − y при x + y ≤ 25 (тест из 25 вопросов). */
function bally() {
  const s = new Set();
  for (let x = 0; x <= 25; x += 1) for (let y = 0; x + y <= 25; y += 1) s.add(4 * x - y);
  return s;
}

/** Плитка — крайние клетки, газон — внутренние, участок m × n. */
const gazon = (m, n) => (m - 2) * (n - 2);
const plitka = (m, n) => m * n - gazon(m, n);

/** Все представления n суммой k квадратов натуральных чисел (неубывающих). */
function kvadraty(n, k, ot = 1) {
  if (k === 0) return n === 0 ? [[]] : [];
  const res = [];
  for (let a = ot; a * a * k <= n; a += 1) {
    for (const r of kvadraty(n - a * a, k - 1, a)) res.push([a, ...r]);
  }
  return res;
}

/** Копилка: a монет по 2 ₽, b по 5 ₽, c по 10 ₽; всего 40 монет на 200 ₽, есть все три вида. */
function kopilka() {
  const res = [];
  for (let a = 1; a <= 40; a += 1)
    for (let b = 1; a + b <= 40; b += 1) {
      const c = 40 - a - b;
      if (c >= 1 && 2 * a + 5 * b + 10 * c === 200) res.push([a, b, c]);
    }
  return res;
}
const kopilkaOk = ([a, b, c]) =>
  [a, b, c].every((t) => Number.isInteger(t) && t >= 1) &&
  a + b + c === 40 &&
  2 * a + 5 * b + 10 * c === 200;

/** Пары x > y ≥ 1 с x² − y² = n; x − y ≥ 1, поэтому x + y ≤ n и x ≤ n. */
function raznosti(n) {
  const res = [];
  for (let x = 2; x <= n; x += 1)
    for (let y = 1; y < x; y += 1) if (x * x - y * y === n) res.push([x, y]);
  return res;
}

const RESHATELI = {
  'm04-r': {
    proverka:
      'ящики по 12 и 17 банок: перебор числа 17-банковых ящиков для каждого n ≤ 1000; наибольшее непредставимое n — и проверка, что 12 чисел подряд после него представимы (дальше прибавляем ящик на 12)',
    reshit() {
      let maks = -1;
      for (let n = 1; n <= 1000; n += 1) if (razlozhenie(n, 12, 17) === null) maks = n;
      for (let n = maks + 1; n <= maks + 12; n += 1)
        if (razlozhenie(n, 12, 17) === null) throw new Error('нет серии');
      return {
        а: razlozhenie(200, 12, 17) !== null,
        б: razlozhenie(175, 12, 17) !== null,
        в: maks,
      };
    },
    primer: {
      а: ([x, y]) =>
        x >= 0 && y >= 0 && Number.isInteger(x) && Number.isInteger(y) && 12 * x + 17 * y === 200,
      в: (pr, v) =>
        razlozhenie(v, 12, 17) === null &&
        pr.length === 12 &&
        pr.every(([x, y], i) => x >= 0 && y >= 0 && 12 * x + 17 * y === v + 1 + i),
    },
  },

  'm04-z1': {
    proverka:
      'все пары (верных, неверных) с суммой не больше 25 — 351 вариант; множество баллов 4x − y',
    reshit() {
      const s = bally();
      return { а: s.has(77), б: s.has(93), в: [...s].filter((b) => b > 80).length };
    },
    primer: {
      а: ([x, y]) => x >= 0 && y >= 0 && x + y <= 25 && 4 * x - y === 77,
      // пример: по паре (верных, неверных) на каждый балл больше 80
      в: (pr, v) =>
        pr.length === v &&
        new Set(pr.map(([x, y]) => 4 * x - y)).size === v &&
        pr.every(([x, y]) => x >= 0 && y >= 0 && x + y <= 25 && 4 * x - y > 80),
    },
  },

  'm04-z3': {
    proverka:
      'участки m ≤ n, 3 ≤ m, n ≤ 2000. Граница полная: при газоне втрое больше плитки n(m − 8) = 8m − 16, откуда m ≥ 9 и n ≤ 56; при равенстве (m − 4)(n − 4) = 8, n ≤ 12',
    reshit() {
      const N = 2000;
      let a = false;
      let b = false;
      const v = [];
      for (let m = 3; m <= N; m += 1)
        for (let n = m; n <= N; n += 1) {
          const g = gazon(m, n);
          const p = plitka(m, n);
          if (g === p) a = true;
          if ((m === 11 || n === 11) && g === 2 * p) b = true;
          if (g === 3 * p) v.push([m, n]);
        }
      return { а: a, б: b, в: v };
    },
    primer: { а: ([m, n]) => m >= 3 && n >= 3 && gazon(m, n) === plitka(m, n) },
  },

  'm04-z4': {
    proverka:
      'все представления числа суммой 1, 2, 3, 4 квадратов натуральных чисел (стороны не больше 21)',
    reshit() {
      const a = kvadraty(425, 2).some(([x, y]) => x !== y);
      const b = kvadraty(471, 3).length > 0;
      let v = 0;
      for (let k = 1; k <= 10 && v === 0; k += 1) if (kvadraty(471, k).length > 0) v = k;
      return { а: a, б: b, в: v };
    },
    primer: {
      а: ([x, y]) => x >= 1 && y >= 1 && x !== y && x * x + y * y === 425,
      в: (pr, v) =>
        pr.length === v &&
        pr.every((t) => Number.isInteger(t) && t >= 1) &&
        pr.reduce((s, t) => s + t * t, 0) === 471,
    },
  },

  'm04-z2': {
    proverka: 'все тройки a, b, c ≥ 1 с a + b + c = 40 (их 741), отбор по сумме 200 ₽',
    reshit() {
      const r = kopilka();
      return {
        а: r.some(([, b]) => b === 16),
        б: r.some(([a]) => a === 12),
        в: Math.max(...r.map(([, , c]) => c)),
      };
    },
    primer: {
      а: (t) => kopilkaOk(t) && t[1] === 16,
      в: (t, v) => kopilkaOk(t) && t[2] === v,
    },
  },

  'm04-z5': {
    proverka: 'все пары x > y ≥ 1 с x ≤ n (иначе x² − y² ≥ 2x − 1 > n)',
    reshit() {
      return { а: raznosti(105).length > 0, б: raznosti(2026).length > 0, в: raznosti(720).length };
    },
    primer: {
      а: ([x, y]) => x > y && y >= 1 && x * x - y * y === 105,
      в: (pr, v) =>
        pr.length === v &&
        new Set(pr.map((p) => p.join())).size === v &&
        pr.every(([x, y]) => x > y && y >= 1 && x * x - y * y === 720),
    },
  },
};

export default RESHATELI;
