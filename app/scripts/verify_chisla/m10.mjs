/* Решатели главы 10 «Умный перебор».
   Каждая задача решается полным перебором по конечному пространству;
   почему пространство конечно и полно — в комментарии к задаче. */

const sortNum = (a) => [...a].sort((x, y) => x - y);
const ravnyNabory = (a, b) => JSON.stringify(sortNum(a)) === JSON.stringify(sortNum(b));

/** Шесть попарных сумм четырёх чисел. */
function pary4(n) {
  const s = [];
  for (let i = 0; i < 4; i += 1) for (let j = i + 1; j < 4; j += 1) s.push(n[i] + n[j]);
  return s;
}

/** Все четвёрки различных натуральных a<b<c<d с данным набором попарных сумм.
    Каждое число меньше наибольшей суммы (второе слагаемое ≥ 1), так что перебор
    a<b<c<d ≤ max−1 полный. */
function chetvyorkiPoSummam(summy) {
  const M = Math.max(...summy);
  const res = [];
  for (let a = 1; a < M; a += 1)
    for (let b = a + 1; b < M; b += 1)
      for (let c = b + 1; c < M; c += 1)
        for (let d = c + 1; d < M; d += 1)
          if (ravnyNabory(pary4([a, b, c, d]), summy)) res.push([a, b, c, d]);
  return res;
}

const razlichnyeNat = (n) =>
  n.every((x) => Number.isInteger(x) && x >= 1) && new Set(n).size === n.length;

/* m10-z1: бруски a ≤ b ≤ c с abc = 96; a ≤ b ≤ c ≤ 96 — перебор всех делителей. */
function bruski96() {
  const res = [];
  for (let a = 1; a <= 96; a += 1)
    for (let b = a; b <= 96; b += 1)
      for (let c = b; c <= 96; c += 1) if (a * b * c === 96) res.push([a, b, c]);
  return res;
}
const plosh = ([a, b, c]) => 2 * (a * b + b * c + a * c);

/* m10-z2: 1/a + 1/b + 1/c = 1/2, a ≤ b ≤ c. Так как 3/a ≥ 1/2 и 1/a < 1/2, a ∈ [3; 6];
   при данном a из 2/b ≥ 1/2 − 1/a имеем b ≤ 4a/(a − 2); c находится однозначно.
   Перебор a, b полный, c проверяется точно в целых числах. */
function nasosy() {
  const res = [];
  for (let a = 3; a <= 6; a += 1) {
    for (let b = a; b * (a - 2) <= 4 * a; b += 1) {
      // 1/c = 1/2 − 1/a − 1/b = (ab − 2b − 2a) / (2ab)
      const ch = a * b - 2 * a - 2 * b;
      const zn = 2 * a * b;
      if (ch > 0 && zn % ch === 0) {
        const c = zn / ch;
        if (c >= b) res.push([a, b, c]);
      }
    }
  }
  return res;
}
const nasosOk = ([a, b, c]) =>
  [a, b, c].every((x) => Number.isInteger(x) && x >= 1) &&
  2 * (a * b + b * c + a * c) === a * b * c;

/* m10-z3: коды — трёхзначные числа 100..999, перебираются все. */
function kody() {
  const res = [];
  for (let n = 100; n <= 999; n += 1) if (kodOk(n)) res.push(n);
  return res;
}
function kodOk(n) {
  if (!Number.isInteger(n) || n < 100 || n > 999) return false;
  const d = String(n).split('').map(Number);
  return !d.includes(0) && new Set(d).size === 3 && d.every((x) => n % x === 0);
}

/* m10-z4: каждое число делит сумму остальных (⇔ делит общую сумму). */
const kartochkiOk = (n) =>
  razlichnyeNat(n) && n.every((x) => (n.reduce((s, y) => s + y, 0) - x) % x === 0);

/* m10-z5: турнир 5 команд, 10 матчей, у каждого 3 исхода — все 3^10 вариантов. */
const PARY5 = [];
for (let i = 0; i < 5; i += 1) for (let j = i + 1; j < 5; j += 1) PARY5.push([i, j]);
function turniry() {
  const res = [];
  for (let m = 0; m < 3 ** 10; m += 1) {
    const s = [0, 0, 0, 0, 0];
    let x = m;
    for (const [i, j] of PARY5) {
      const r = x % 3;
      x = (x - r) / 3;
      if (r === 0) s[i] += 3;
      else if (r === 1) s[j] += 3;
      else {
        s[i] += 1;
        s[j] += 1;
      }
    }
    if (new Set(s).size === 5) res.push(s);
  }
  return res;
}
/** Пример турнира — таблица 5×5: t[i][j] — очки команды i в матче с j. */
function turnirOchki(t) {
  if (!Array.isArray(t) || t.length !== 5) return null;
  for (let i = 0; i < 5; i += 1) {
    for (let j = 0; j < 5; j += 1) {
      if (i === j) continue;
      const a = t[i][j];
      const b = t[j][i];
      const ok = (a === 3 && b === 0) || (a === 0 && b === 3) || (a === 1 && b === 1);
      if (!ok) return null;
    }
  }
  const s = t.map((row, i) => row.reduce((acc, v, j) => acc + (i === j ? 0 : v), 0));
  return new Set(s).size === 5 ? s : null;
}

const RESHATELI = {
  'm10-r': {
    proverka: 'перебор всех четвёрок a<b<c<d, каждое число меньше наибольшей суммы',
    reshit() {
      return {
        а: chetvyorkiPoSummam([9, 10, 11, 12, 13, 14]).length > 0,
        б: chetvyorkiPoSummam([8, 9, 10, 12, 13, 14]).length > 0,
        в: chetvyorkiPoSummam([11, 13, 14, 16, 17, 19]),
      };
    },
    primer: {
      а: (pr) => razlichnyeNat(pr) && ravnyNabory(pary4(pr), [9, 10, 11, 12, 13, 14]),
    },
  },

  'm10-z1': {
    proverka: 'перебор всех брусков a ≤ b ≤ c с abc = 96 (каждое ребро ≤ 96)',
    reshit() {
      const vse = bruski96().map(plosh);
      return { а: vse.includes(136), б: vse.includes(140), в: Math.min(...vse) };
    },
    primer: {
      а: (pr) =>
        pr.every((x) => Number.isInteger(x) && x >= 1) &&
        pr[0] * pr[1] * pr[2] === 96 &&
        plosh(pr) === 136,
      в: (pr, v) =>
        pr.every((x) => Number.isInteger(x) && x >= 1) &&
        pr[0] * pr[1] * pr[2] === 96 &&
        plosh(pr) === v,
    },
  },

  'm10-z2': {
    proverka: 'перебор a ∈ [3; 6], b ≤ 4a/(a − 2), c — точно из уравнения 1/a + 1/b + 1/c = 1/2',
    reshit() {
      const vse = nasosy();
      return {
        а: vse.some((t) => t.includes(7)),
        б: vse.some((t) => t.includes(11)),
        в: Math.max(...vse.flat()),
      };
    },
    primer: {
      а: (pr) => nasosOk(pr) && pr.includes(7),
      в: (pr, v) => nasosOk(pr) && Math.max(...pr) === v,
    },
  },

  'm10-z3': {
    proverka: 'перебор всех трёхзначных чисел 100…999',
    reshit() {
      const vse = kody();
      const s = (n) => String(n).split('').map(Number);
      return {
        а: vse.some((n) => s(n).includes(7)),
        б: vse.some((n) => s(n).includes(5) && s(n).some((d) => d % 2 === 0)),
        в: Math.max(...vse),
      };
    },
    primer: {
      а: (pr) => kodOk(pr) && String(pr).includes('7'),
      в: (pr, v) => kodOk(pr) && pr === v,
    },
  },

  'm10-z4': {
    proverka:
      'а), б): третье число делит сумму двух данных, поэтому ≤ 30 (≤ 35) — перебор; в): все четвёрки различных чисел с суммой 60',
    reshit() {
      const tretje = (p, q) => {
        const res = [];
        for (let x = 1; x <= p + q; x += 1) if (kartochkiOk([p, q, x])) res.push(x);
        return res;
      };
      const v = [];
      for (let a = 1; a <= 60; a += 1)
        for (let b = a + 1; a + b <= 60; b += 1)
          for (let c = b + 1; a + b + c <= 60; c += 1) {
            const d = 60 - a - b - c;
            if (d > c && kartochkiOk([a, b, c, d])) v.push([a, b, c, d]);
          }
      return { а: tretje(12, 18).length > 0, б: tretje(10, 25).length > 0, в: v };
    },
    primer: {
      а: (pr) => pr.length === 3 && pr.includes(12) && pr.includes(18) && kartochkiOk(pr),
    },
  },

  'm10-z5': {
    proverka: 'перебор всех 3^10 исходов десяти матчей турнира пяти команд',
    reshit() {
      const vse = turniry();
      return {
        а: vse.some((s) => Math.max(...s) === 7),
        б: vse.some((s) => Math.max(...s) === 6),
        в: Math.max(...vse.map((s) => Math.min(...s))),
      };
    },
    primer: {
      а: (pr) => {
        const s = turnirOchki(pr);
        return s !== null && Math.max(...s) === 7;
      },
      в: (pr, v) => {
        const s = turnirOchki(pr);
        return s !== null && Math.min(...s) === v;
      },
    },
  },
};

export default RESHATELI;
