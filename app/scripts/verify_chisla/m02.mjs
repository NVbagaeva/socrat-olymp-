/* Решатели главы 2 «„Заготовка“ для всех трёх пунктов».

   Перебор идёт по исходным неизвестным задачи, а не по заготовке, —
   так заготовка проверяется заодно с ответами. Пространства конечны:
   первый номер и число билетов ограничены суммой номеров; двузначных
   чисел 90; число кистей и тюбиков ограничено бюджетом; классы — не
   больше 30 учеников; в задаче о стёртом числе n перебирается до 80 —
   с запасом: при n ≥ 36 оставшиеся n − 1 различных чисел дают сумму не
   меньше 1 + 2 + … + (n − 1) = n(n − 1)/2 > 17(n − 1), а при каждом n
   существование набора проверяется точно; в задаче о среднем 35 чисел,
   перебираются количества положительных и отрицательных. */

const summa = (a) => a.reduce((x, y) => x + y, 0);
const naturalnye = (a) => a.every((x) => Number.isInteger(x) && x >= 1);
const celye = (a) => a.every((x) => Number.isInteger(x));
const razlichny = (a) => new Set(a).size === a.length;

/* ── Билеты: последовательные номера ───────────────────────────── */

/** Все (первый номер, количество ≥ 2) с суммой s: перебор первого номера и длины. */
function bilety(s) {
  const out = [];
  for (let a = 1; a <= s; a += 1) {
    let sum = a;
    for (let k = 2; ; k += 1) {
      sum += a + k - 1;
      if (sum > s) break;
      if (sum === s) out.push([a, k]);
    }
  }
  return out;
}
const podryad = (a) =>
  a.length >= 2 && naturalnye(a) && a.every((x, i) => i === 0 || x === a[i - 1] + 1);

/* ── Двузначное число и перевёрнутое ───────────────────────────── */

const perevernut = (n) => (n % 10) * 10 + Math.floor(n / 10);
const kvadrat = (s) => Number.isInteger(Math.sqrt(s));

/* ── Кисти (34 р.) и тюбики (57 р.), 1140 р., тюбиков не меньше кистей ── */

function pokupki() {
  const out = [];
  for (let x = 0; 34 * x <= 1140; x += 1)
    for (let y = 0; 34 * x + 57 * y <= 1140; y += 1) if (y >= x) out.push([x, y]);
  return out;
}
const horoshayaPokupka = (p) =>
  Array.isArray(p) &&
  p.length === 2 &&
  celye(p) &&
  p[0] >= 0 &&
  p[1] >= p[0] &&
  34 * p[0] + 57 * p[1] <= 1140;

/* ── Отличники: 2/7 в 8 «А», 3/8 в 8 «Б», в классе от 1 до 30 учеников ── */

function klassy() {
  const out = [];
  for (let a = 1; a <= 30; a += 1)
    for (let b = 1; b <= 30; b += 1)
      for (let oa = 0; oa <= a; oa += 1)
        for (let ob = 0; ob <= b; ob += 1)
          if (7 * oa === 2 * a && 8 * ob === 3 * b) out.push({ a, b, oa, ob });
  return out;
}
const horoshieKlassy = (k) =>
  Number.isInteger(k.a) &&
  Number.isInteger(k.b) &&
  k.a >= 1 &&
  k.a <= 30 &&
  k.b >= 1 &&
  k.b <= 30 &&
  7 * k.oa === 2 * k.a &&
  8 * k.ob === 3 * k.b;

/* ── Стёртое число: n различных натуральных, среднее 18, после — 17 ──
   Для каждого n стёртое число x = 18n − 17(n − 1) однозначно, а
   остальные n − 1 различных чисел (не равных x) должны давать сумму
   17(n − 1). Существование проверяется точно: обход «рюкзака» по
   количеству и сумме (битовые маски BigInt) по всем числам от 1 до
   17(n − 1), кроме x. */
function ostalnyeEst(k, cel, x) {
  if (k === 0) return cel === 0;
  const dp = new Array(k + 1).fill(0n);
  dp[0] = 1n;
  const maska = (1n << BigInt(cel + 1)) - 1n;
  for (let v = 1; v <= cel; v += 1) {
    if (v === x) continue;
    for (let c = k; c >= 1; c -= 1) dp[c] |= (dp[c - 1] << BigInt(v)) & maska;
  }
  return ((dp[k] >> BigInt(cel)) & 1n) === 1n;
}
function stertye() {
  const out = [];
  for (let n = 2; n <= 80; n += 1) {
    const x = 18 * n - 17 * (n - 1);
    if (ostalnyeEst(n - 1, 17 * (n - 1), x)) out.push({ n, x });
  }
  return out;
}
const horoshayaDoska = (d) =>
  Array.isArray(d.chisla) &&
  d.chisla.length >= 2 &&
  naturalnye(d.chisla) &&
  razlichny(d.chisla) &&
  d.chisla.includes(d.stert) &&
  summa(d.chisla) === 18 * d.chisla.length &&
  summa(d.chisla) - d.stert === 17 * (d.chisla.length - 1);

/* ── 35 целых чисел: среднее 3, положительных 9, отрицательных −6 ──
   Перебираются количества p положительных и q отрицательных; при
   p, q ≥ 1 такие числа есть (например, все положительные равны 9, все
   отрицательные −6), если 9p − 6q = 105. Наибольшее число — наибольшее
   M, при котором остальные p − 1 положительных (каждое ≥ 1) добирают
   сумму 9p − M: перебор M от 9p вниз. */
function sostavy() {
  const out = [];
  for (let p = 1; p <= 35; p += 1)
    for (let q = 1; p + q <= 35; q += 1)
      if (9 * p - 6 * q === 3 * 35) out.push({ p, q, nuli: 35 - p - q });
  return out;
}
function naibolshee(p) {
  for (let M = 9 * p; M >= 1; M -= 1) if (9 * p - M >= p - 1) return M;
  return null;
}
function horoshieChisla(a) {
  if (!Array.isArray(a) || a.length !== 35 || !celye(a)) return false;
  const pol = a.filter((x) => x > 0);
  const otr = a.filter((x) => x < 0);
  if (pol.length === 0 || otr.length === 0) return false;
  return summa(a) === 3 * 35 && summa(pol) === 9 * pol.length && summa(otr) === -6 * otr.length;
}

const RESHATELI = {
  'm02-r': {
    proverka:
      'перебор первого номера и количества билетов (сумма номеров ограничивает и то и другое)',
    reshit() {
      return {
        а: bilety(270).some(([, k]) => k === 12),
        б: bilety(256).length > 0,
        в: Math.max(...bilety(225).map(([, k]) => k)),
      };
    },
    primer: {
      а: (a) => podryad(a) && a.length === 12 && summa(a) === 270,
      в: (a, v) => podryad(a) && a.length === v && summa(a) === 225,
    },
  },

  'm02-z1': {
    proverka: 'перебор всех 90 двузначных чисел',
    reshit() {
      const sums = [];
      for (let n = 10; n <= 99; n += 1) sums.push([n, n + perevernut(n)]);
      return {
        а: sums.some(([, s]) => s === 121),
        б: sums.some(([, s]) => s === 200),
        в: sums.filter(([, s]) => kvadrat(s)).length,
      };
    },
    primer: {
      а: (n) => Number.isInteger(n) && n >= 10 && n <= 99 && n + perevernut(n) === 121,
      в: (a, v) =>
        a.length === v &&
        razlichny(a) &&
        a.every((n) => Number.isInteger(n) && n >= 10 && n <= 99 && kvadrat(n + perevernut(n))),
    },
  },

  'm02-z2': {
    proverka: 'перебор всех покупок: кистей до 33, тюбиков до 20 (иначе дороже 1140 рублей)',
    reshit() {
      const vse = pokupki();
      return {
        а: vse.some(([x, y]) => x + y === 23),
        б: vse.some(([x, y]) => x + y === 25),
        в: Math.max(...vse.map(([x, y]) => x + y)),
      };
    },
    primer: {
      а: (p) => horoshayaPokupka(p) && p[0] + p[1] === 23,
      в: (p, v) => horoshayaPokupka(p) && p[0] + p[1] === v,
    },
  },

  'm02-z3': {
    proverka: 'перебор размеров классов от 1 до 30 и числа отличников в каждом',
    reshit() {
      const vse = klassy();
      let best = [0, 1];
      for (const k of vse) {
        const p = k.oa + k.ob;
        const q = k.a + k.b;
        if (p * best[1] > best[0] * q) best = [p, q];
      }
      return {
        а: vse.some((k) => k.a + k.b === 45),
        б: vse.some((k) => k.oa + k.ob === 16),
        в: best,
      };
    },
    primer: {
      а: (k) => horoshieKlassy(k) && k.a + k.b === 45,
      в: (k, v) => horoshieKlassy(k) && (k.oa + k.ob) * v[1] === v[0] * (k.a + k.b),
    },
  },

  'm02-z4': {
    proverka:
      'перебор количества чисел n до 80; для каждого — точная проверка «рюкзаком», есть ли n − 1 различных чисел с нужной суммой',
    reshit() {
      const vse = stertye();
      return {
        а: vse.some((s) => s.x === 30),
        б: vse.some((s) => s.x === 55),
        в: Math.max(...vse.map((s) => s.n)),
      };
    },
    primer: {
      а: (d) => horoshayaDoska(d) && d.stert === 30,
      в: (d, v) => horoshayaDoska(d) && d.chisla.length === v,
    },
  },

  'm02-z5': {
    proverka:
      'перебор количеств положительных и отрицательных чисел (их сумма не больше 35) и наибольшего числа',
    reshit() {
      const vse = sostavy();
      return {
        а: vse.some((s) => s.nuli === 10),
        б: vse.some((s) => s.nuli === 7),
        в: Math.max(...vse.map((s) => naibolshee(s.p))),
      };
    },
    primer: {
      а: (a) => horoshieChisla(a) && a.filter((x) => x === 0).length === 10,
      в: (a, v) => horoshieChisla(a) && Math.max(...a) === v,
    },
  },
};

export default RESHATELI;
