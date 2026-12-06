/* Решатели главы 8 «Выделение целой части».

   Дробь вида (многочлен от n)/(n + c) после выделения целой части равна
   «целое + R/(n + c)». Когда знаменатель больше |R|, дробная часть лежит
   строго между 0 и 1 и значение не целое. Поэтому перебор по n до
   границы, с запасом превышающей |R|, — полный: дальше целых значений
   нет. Границы и запас указаны у каждой задачи. В уравнении
   1/x + 1/y = 1/k меньшее из чисел x ≤ y не больше 2k (иначе сумма
   дробей меньше 1/k), а большее находится из уравнения однозначно. */

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const celoe = (p, q) => p % q === 0;

/** Натуральные n ≤ N, при которых p(n)/q(n) — целое; вместе со значениями. */
function celyeZnacheniya(p, q, N) {
  return range(1, N)
    .filter((n) => celoe(p(n), q(n)))
    .map((n) => ({ n, v: p(n) / q(n) }));
}

/** Пары натуральных x ≤ y с 1/x + 1/y = 1/k: x перебирается до 2k (дальше 1/x + 1/y ≤ 2/x < 1/k). */
function pary(k) {
  const res = [];
  for (let x = 1; x <= 2 * k; x++) {
    // 1/y = 1/k − 1/x = (x − k)/(kx)
    if (x <= k) continue; // тогда 1/x ≥ 1/k и 1/y ≤ 0
    if (celoe(k * x, x - k)) {
      const y = (k * x) / (x - k);
      if (y >= x) res.push([x, y]);
    }
  }
  return res;
}

const RESHATELI = {
  'm08-r': {
    proverka:
      'n от 1 до 10 000 (остаток 33: при n + 3 > 33 дробная часть между 0 и 1, так что n ≤ 30 — с большим запасом)',
    reshit() {
      const c = celyeZnacheniya(
        (n) => 2 * n * n + 5 * n + 30,
        (n) => n + 3,
        10000,
      );
      return {
        а: c.length > 0,
        б: c.some(({ n }) => n < 8),
        в: c.map(({ n }) => n),
      };
    },
    primer: {
      а: (n) => Number.isInteger(n) && n >= 1 && celoe(2 * n * n + 5 * n + 30, n + 3),
    },
  },

  'm08-z1': {
    proverka: 'n от 1 до 10 000 (остаток 18: при n + 4 > 18 значение не целое)',
    reshit() {
      const c = celyeZnacheniya(
        (n) => 5 * n + 38,
        (n) => n + 4,
        10000,
      );
      return {
        а: c.some(({ v }) => v === 7),
        б: c.some(({ v }) => v === 9),
        в: c.map(({ n }) => n),
      };
    },
    primer: {
      а: (n) => Number.isInteger(n) && n >= 1 && 5 * n + 38 === 7 * (n + 4),
    },
  },

  'm08-z2': {
    proverka:
      'все пары x ≤ y с 1/x + 1/y = 1/6: меньшее время x от 1 до 12, большее — из уравнения',
    reshit() {
      const p = pary(6);
      const vse = new Set(p.flat());
      return {
        а: p.some(([x, y]) => x === y),
        б: vse.has(11),
        в: Math.max(...vse),
      };
    },
    primer: {
      а: ([x, y]) => x === y && 6 * (x + y) === x * y,
      в: ([x, y], v) =>
        Number.isInteger(x) &&
        Number.isInteger(y) &&
        x >= 1 &&
        y >= 1 &&
        6 * (x + y) === x * y &&
        Math.max(x, y) === v,
    },
  },

  'm08-z3': {
    proverka:
      'x от 1 до 5000, y — из уравнения y(x − 2) = 5x + 26 (при x = 2 решений нет; при x − 2 > 36 дробная часть 36/(x − 2) между 0 и 1)',
    reshit() {
      const res = [];
      for (let x = 1; x <= 5000; x++) {
        for (let y = 1; y <= 5000; y++) if (x * y === 5 * x + 2 * y + 26) res.push([x, y]);
      }
      return {
        а: res.some(([x, y]) => x + y === 19),
        б: res.some(([x, y]) => x === y),
        в: res.length,
      };
    },
    primer: {
      а: ([x, y]) => x >= 1 && y >= 1 && x * y === 5 * x + 2 * y + 26 && x + y === 19,
      // пример — список всех пар из решения: каждая пара подходит, пары различны, их v
      в: (pr, v) =>
        pr.length === v &&
        new Set(pr.map((p) => JSON.stringify(p))).size === v &&
        pr.every(
          ([x, y]) =>
            Number.isInteger(x) &&
            Number.isInteger(y) &&
            x >= 1 &&
            y >= 1 &&
            x * y === 5 * x + 2 * y + 26,
        ),
    },
  },

  'm08-z4': {
    proverka:
      'n от 1 до 10 000 (удвоенная дробь равна 7 + 39/(2n + 3), при 2n + 3 > 39 значение не целое)',
    reshit() {
      const c = celyeZnacheniya(
        (n) => 7 * n + 30,
        (n) => 2 * n + 3,
        10000,
      );
      return {
        а: c.some(({ v }) => v === 4),
        б: c.some(({ v }) => v > 5),
        в: c.map(({ n }) => n),
      };
    },
    primer: {
      а: (n) => Number.isInteger(n) && n >= 1 && 7 * n + 30 === 4 * (2 * n + 3),
    },
  },

  'm08-z5': {
    proverka:
      'для каждого k от 1 до 200 все пары x ≤ y с 1/x + 1/y = 1/k (x от k + 1 до 2k); считается их число N(k)',
    reshit() {
      const N = (k) => pary(k).length;
      let minK5 = null;
      for (let k = 1; k <= 200 && minK5 === null; k++) if (N(k) === 5) minK5 = k;
      return {
        а: range(1, 200).some((k) => N(k) === 3),
        б: range(1, 29).some((k) => N(k) === 6),
        в: minK5,
      };
    },
    primer: {
      // пример: k и все его пары
      а: ({ k, pary: p }) => JSON.stringify(p) === JSON.stringify(pary(k)) && p.length === 3,
      в: ({ k, pary: p }, v) =>
        k === v && JSON.stringify(p) === JSON.stringify(pary(k)) && p.length === 5,
    },
  },
};

export default RESHATELI;
