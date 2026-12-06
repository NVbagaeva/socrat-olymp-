/* Решатели главы 9 «Работа с неравенствами».

   Все сравнения дробей — в целых числах (перекрёстным умножением), без
   десятичных приближений. Пространства перебора конечны: цены и
   количества ограничены условием; в задаче о саженцах число саженцев
   не меньше 6n + 21, так что при поиске наименьшего достаточно n ≤ 1000;
   в задаче о кружке наименьшее число учеников ищется подряд от 1. */

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const sum = (a) => a.reduce((s, x) => s + x, 0);
const nod = (a, b) => (b === 0 ? a : nod(b, a % b));

/** 5/9 < x/y < 4/7 — в целых числах. */
const dolyaR = (x, y) => 9 * x > 5 * y && 7 * x < 4 * y;

/** Полки: a < b < c < d, сумма 50, d < 2a. */
function polki() {
  const res = [];
  for (let a = 1; a <= 50; a++)
    for (let b = a + 1; b <= 50; b++)
      for (let c = b + 1; c <= 50; c++) {
        const d = 50 - a - b - c;
        if (d > c && d < 2 * a) res.push([a, b, c, d]);
      }
  return res;
}
const okPolki = (p) =>
  p.length === 4 &&
  p.every((x) => Number.isInteger(x) && x >= 1) &&
  sum(p) === 50 &&
  p[0] < p[1] &&
  p[1] < p[2] &&
  p[2] < p[3] &&
  p[3] < 2 * p[0];

/** Саженцы: T − 6n > 20 и 0 < 8n − T < 10. */
const okSazh = (n, T) => n >= 1 && T - 6 * n > 20 && 8 * n - T > 0 && 8 * n - T < 10;

/** Коробки: a1…a5 натуральные, каждая следующая ≥ удвоенной предыдущей, сумма 200. */
function korobki() {
  const res = [];
  const go = (tek, s) => {
    if (tek.length === 5) {
      if (s === 200) res.push([...tek]);
      return;
    }
    const ot = tek.length === 0 ? 1 : 2 * tek[tek.length - 1];
    for (let x = ot; s + x <= 200; x++) {
      tek.push(x);
      go(tek, s + x);
      tek.pop();
    }
  };
  go([], 0);
  return res;
}
const okKorobki = (p) =>
  p.length === 5 &&
  p.every((x) => Number.isInteger(x) && x >= 1) &&
  sum(p) === 200 &&
  p.every((x, i) => i === 0 || x >= 2 * p[i - 1]);

/**
 * Секции. Мальчики: только шахматы m1, только волейбол m2, обе m3;
 * девочки — d1, d2, d3. В шахматах мальчиков не больше 2/5 участников:
 * 5(m1 + m3) ≤ 2(m1 + m3 + d1 + d3); в волейболе не больше 1/3:
 * 3(m2 + m3) ≤ m2 + m3 + d2 + d3. В классе от 1 до 30 учеников.
 */
function okSekcii({ m1, m2, m3, d1, d2, d3 }) {
  const v = [m1, m2, m3, d1, d2, d3];
  if (!v.every((x) => Number.isInteger(x) && x >= 0)) return false;
  const n = sum(v);
  return (
    n >= 1 &&
    n <= 30 &&
    5 * (m1 + m3) <= 2 * (m1 + m3 + d1 + d3) &&
    3 * (m2 + m3) <= m2 + m3 + d2 + d3
  );
}

const RESHATELI = {
  'm09-r': {
    proverka:
      'все пары (x; y), 0 ≤ x ≤ y ≤ 200; неравенства 5/9 < x/y < 4/7 проверяются перекрёстным умножением',
    reshit() {
      const mozhno = (y) => range(0, y).some((x) => dolyaR(x, y));
      let minY = null;
      for (let y = 1; y <= 200 && minY === null; y++) if (mozhno(y)) minY = y;
      return { а: mozhno(25), б: mozhno(20), в: minY };
    },
    primer: {
      а: ([x, y]) => y === 25 && Number.isInteger(x) && x >= 0 && x <= y && dolyaR(x, y),
      в: ([x, y], v) => y === v && Number.isInteger(x) && x >= 0 && x <= y && dolyaR(x, y),
    },
  },

  'm09-z1': {
    proverka: 'все цены ручки 12…15 и тетради 30…36 рублей',
    reshit() {
      const vse = [];
      for (let r = 12; r <= 15; r++) for (let t = 30; t <= 36; t++) vse.push([r, t]);
      return {
        а: vse.some(([r, t]) => 3 * r + 2 * t === 100),
        б: vse.some(([r, t]) => 2 * t - 3 * r === 40),
        в: Math.min(...vse.map(([r, t]) => 2 * t - 3 * r)),
      };
    },
    primer: {
      а: ([r, t]) => r >= 12 && r <= 15 && t >= 30 && t <= 36 && 3 * r + 2 * t === 100,
      в: ([r, t], v) => r >= 12 && r <= 15 && t >= 30 && t <= 36 && 2 * t - 3 * r === v,
    },
  },

  'm09-z2': {
    proverka: 'все четвёрки a < b < c < d с суммой 50 и d < 2a',
    reshit() {
      const p = polki();
      return {
        а: p.some((x) => x[0] === 10),
        б: p.some((x) => x[3] === 18),
        в: Math.min(...p.map((x) => x[0])),
      };
    },
    primer: {
      а: (pr) => okPolki(pr) && pr[0] === 10,
      в: (pr, v) => okPolki(pr) && pr[0] === v,
    },
  },

  'm09-z3': {
    proverka:
      'n от 1 до 1000, T от 1 до 8000 (T > 6n + 20, поэтому наименьшее T достигается при малых n)',
    reshit() {
      const vse = [];
      for (let n = 1; n <= 1000; n++)
        for (let T = 1; T <= 8000; T++) if (okSazh(n, T)) vse.push([n, T]);
      return {
        а: vse.some(([n]) => n === 12),
        б: vse.some(([n]) => n === 10),
        в: Math.min(...vse.map(([, T]) => T)),
      };
    },
    primer: {
      а: ([n, T]) => n === 12 && okSazh(n, T),
      в: ([n, T], v) => okSazh(n, T) && T === v,
    },
  },

  'm09-z4': {
    proverka: 'все пятёрки a1 ≤ … с a(k+1) ≥ 2a(k) и суммой 200',
    reshit() {
      const p = korobki();
      return {
        а: p.some((x) => x[0] === 6),
        б: p.some((x) => x[0] === 7),
        в: Math.min(...p.map((x) => x[4])),
      };
    },
    primer: {
      а: (pr) => okKorobki(pr) && pr[0] === 6,
      в: (pr, v) => okKorobki(pr) && pr[4] === v,
    },
  },

  'm09-z5': {
    proverka:
      'все шестёрки (m1, m2, m3, d1, d2, d3) с суммой от 1 до 30: кто из мальчиков и девочек в какой секции (только шахматы, только волейбол, обе)',
    reshit() {
      let bolshePoloviny = false;
      let est25_14 = false;
      let best = [0, 1];
      for (let m1 = 0; m1 <= 30; m1++)
        for (let m2 = 0; m1 + m2 <= 30; m2++)
          for (let m3 = 0; m1 + m2 + m3 <= 30; m3++)
            for (let d1 = 0; m1 + m2 + m3 + d1 <= 30; d1++)
              for (let d2 = 0; m1 + m2 + m3 + d1 + d2 <= 30; d2++)
                for (let d3 = 0; m1 + m2 + m3 + d1 + d2 + d3 <= 30; d3++) {
                  if (!okSekcii({ m1, m2, m3, d1, d2, d3 })) continue;
                  const M = m1 + m2 + m3;
                  const n = M + d1 + d2 + d3;
                  if (2 * M > n) bolshePoloviny = true;
                  if (n === 25 && M === 14) est25_14 = true;
                  if (M * best[1] > best[0] * n) best = [M, n];
                }
      const g = nod(best[0], best[1]);
      return { а: bolshePoloviny, б: est25_14, в: [best[0] / g, best[1] / g] };
    },
    primer: {
      а: (pr) => {
        const M = pr.m1 + pr.m2 + pr.m3;
        return okSekcii(pr) && 2 * M > M + pr.d1 + pr.d2 + pr.d3;
      },
      в: (pr, v) => {
        const M = pr.m1 + pr.m2 + pr.m3;
        const n = M + pr.d1 + pr.d2 + pr.d3;
        const [p, q] = Array.isArray(v) ? v : [v, 1];
        return okSekcii(pr) && M * q === p * n;
      },
    },
  },
};

export default RESHATELI;
