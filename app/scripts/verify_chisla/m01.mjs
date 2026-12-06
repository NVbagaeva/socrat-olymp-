/* Решатели главы 1 «Оценка плюс пример».

   Турниры перебираются целиком: у каждой партии три исхода, при пяти
   командах это 3^10 таблиц, при шести — 3^15 (обход в глубину с
   накоплением очков). Наборы чисел перебираются рекурсивно с полным
   обходом конечного пространства: числа ограничены суммой (макулатура,
   слагаемые), ценой не больше 100 (марки) или их всего 7·6·5/6 = 35
   троек (дежурства). */

/* ── Общее ─────────────────────────────────────────────────────── */

/** Все наборы различных натуральных чисел по возрастанию с суммой s. */
function razlichnye(s, ot = 1, tek = [], out = []) {
  if (s === 0) {
    out.push([...tek]);
    return out;
  }
  for (let x = ot; x <= s; x += 1) {
    tek.push(x);
    razlichnye(s - x, x + 1, tek, out);
    tek.pop();
  }
  return out;
}

/** Все разбиения s на слагаемые ≥ ot (по неубыванию). */
function razbieniya(s, ot, tek = [], out = []) {
  if (s === 0) {
    out.push([...tek]);
    return out;
  }
  for (let x = ot; x <= s; x += 1) {
    tek.push(x);
    razbieniya(s - x, x, tek, out);
    tek.pop();
  }
  return out;
}

const summa = (a) => a.reduce((x, y) => x + y, 0);
const proizv = (a) => a.reduce((x, y) => x * y, 1);
const vozrastaet = (a) => a.every((x, i) => i === 0 || x > a[i - 1]);
const naturalnye = (a) => a.every((x) => Number.isInteger(x) && x >= 1);

/** Таблица турнира: t[i][j] — очки i в игре с j (3, 1 или 0). */
function ochkiTablicy(t, n) {
  if (!Array.isArray(t) || t.length !== n) return null;
  const och = new Array(n).fill(0);
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      if (i === j) continue;
      const a = t[i][j];
      const b = t[j][i];
      const ok = (a === 1 && b === 1) || (a === 3 && b === 0) || (a === 0 && b === 3);
      if (!ok) return null;
      och[i] += a;
    }
  }
  return och;
}

/** Обход всех исходов турнира n команд: f(очки) на каждом листе. */
function turnir(n, f) {
  const pary = [];
  for (let i = 0; i < n; i += 1) for (let j = i + 1; j < n; j += 1) pary.push([i, j]);
  const och = new Array(n).fill(0);
  const shag = (k) => {
    if (k === pary.length) {
      f(och);
      return;
    }
    const [i, j] = pary[k];
    och[i] += 3;
    shag(k + 1);
    och[i] -= 3;
    och[j] += 3;
    shag(k + 1);
    och[j] -= 3;
    och[i] += 1;
    och[j] += 1;
    shag(k + 1);
    och[i] -= 1;
    och[j] -= 1;
  };
  shag(0);
}

/** Очки единоличного победителя или null, если наибольшее у двух и больше. */
function pobeditel(och) {
  const m = Math.max(...och);
  return och.filter((x) => x === m).length === 1 ? m : null;
}

/* ── Марки: каждая дороже всех более дешёвых вместе ──────────────── */

/** Обход всех наборов цен ≤ 100 из не больше чем 7 марок, где каждая цена
    больше суммы меньших: f(длина, сумма) на каждом наборе. */
function marki(f) {
  const shag = (k, s) => {
    f(k, s);
    if (k === 7) return;
    for (let x = s + 1; x <= 100; x += 1) shag(k + 1, s + x);
  };
  shag(0, 0);
}
const horoshieMarki = (a) =>
  naturalnye(a) &&
  vozrastaet(a) &&
  a.every((x) => x <= 100) &&
  a.every((x, i) => x > summa(a.slice(0, i)));

/* ── Дежурства: тройки из 7 человек, пара — не больше одного раза ── */

const TROYKI = [];
for (let a = 0; a < 7; a += 1)
  for (let b = a + 1; b < 7; b += 1) for (let c = b + 1; c < 7; c += 1) TROYKI.push([a, b, c]);
const obshih = (p, q) => p.filter((x) => q.includes(x)).length;

/** Все допустимые расписания (наборы троек), обход в глубину. */
function raspisaniya() {
  const out = [];
  const shag = (ot, tek) => {
    out.push([...tek]);
    for (let k = ot; k < TROYKI.length; k += 1) {
      if (tek.every((t) => obshih(t, TROYKI[k]) <= 1)) {
        tek.push(TROYKI[k]);
        shag(k + 1, tek);
        tek.pop();
      }
    }
  };
  shag(0, []);
  return out;
}
function horosheeRaspisanie(r) {
  if (!Array.isArray(r)) return false;
  const kl = r.map((t) => [...t].sort((x, y) => x - y).join(','));
  if (new Set(kl).size !== r.length) return false;
  for (const t of r) {
    if (t.length !== 3 || new Set(t).size !== 3) return false;
    if (!t.every((x) => Number.isInteger(x) && x >= 1 && x <= 7)) return false;
  }
  for (let i = 0; i < r.length; i += 1)
    for (let j = i + 1; j < r.length; j += 1) if (obshih(r[i], r[j]) > 1) return false;
  return true;
}

const RESHATELI = {
  'm01-r': {
    proverka:
      'перебор всех 3^10 исходов турнира пяти команд (каждая партия — победа одного, другого или ничья)',
    reshit() {
      const ochkiPob = new Set();
      turnir(5, (och) => {
        const p = pobeditel(och);
        if (p !== null) ochkiPob.add(p);
      });
      return { а: ochkiPob.has(7), б: ochkiPob.has(5), в: Math.min(...ochkiPob) };
    },
    primer: {
      а: (t) => {
        const och = ochkiTablicy(t, 5);
        return och !== null && pobeditel(och) === 7;
      },
      в: (t, v) => {
        const och = ochkiTablicy(t, 5);
        return och !== null && pobeditel(och) === v;
      },
    },
  },

  'm01-z1': {
    proverka:
      'перебор всех наборов различных натуральных чисел с суммой 60 (разбиения 60 на различные слагаемые)',
    reshit() {
      const vse = razlichnye(60);
      const dlin = new Set(vse.map((a) => a.length));
      const devyat = vse.filter((a) => a.length === 9);
      return {
        а: dlin.has(10),
        б: dlin.has(11),
        в: Math.max(...devyat.map((a) => Math.max(...a))),
      };
    },
    primer: {
      а: (a) => naturalnye(a) && vozrastaet(a) && a.length === 10 && summa(a) === 60,
      в: (a, v) =>
        naturalnye(a) && vozrastaet(a) && a.length === 9 && summa(a) === 60 && Math.max(...a) === v,
    },
  },

  'm01-z2': {
    proverka: 'перебор всех разбиений числа 23 на слагаемые, большие 1',
    reshit() {
      const vse = razbieniya(23, 2);
      const pr = new Set(vse.map(proizv));
      return { а: pr.has(1000), б: pr.has(1250), в: Math.max(...pr) };
    },
    primer: {
      а: (a) => naturalnye(a) && a.every((x) => x > 1) && summa(a) === 23 && proizv(a) === 1000,
      в: (a, v) => naturalnye(a) && a.every((x) => x > 1) && summa(a) === 23 && proizv(a) === v,
    },
  },

  'm01-z3': {
    proverka:
      'перебор всех наборов из не больше чем 7 цен ≤ 100, где каждая цена больше суммы более дешёвых (обход в глубину)',
    reshit() {
      let a6 = false;
      let b7 = false;
      let v7 = 0;
      marki((k, s) => {
        if (k === 6 && s === 100) a6 = true;
        if (k === 7 && s === 120) b7 = true;
        if (k === 7 && s > v7) v7 = s;
      });
      return { а: a6, б: b7, в: v7 };
    },
    primer: {
      а: (a) => horoshieMarki(a) && a.length === 6 && summa(a) === 100,
      в: (a, v) => horoshieMarki(a) && a.length === 7 && summa(a) === v,
    },
  },

  'm01-z4': {
    proverka:
      'перебор всех наборов из 35 троек семи школьников, где любые двое вместе не больше одного раза',
    reshit() {
      const vse = raspisaniya();
      const chetyre = vse.some((r) =>
        [0, 1, 2, 3, 4, 5, 6].some((s) => r.filter((t) => t.includes(s)).length >= 4),
      );
      return {
        а: vse.some((r) => r.length === 6),
        б: chetyre,
        в: Math.max(...vse.map((r) => r.length)),
      };
    },
    primer: {
      а: (r) => horosheeRaspisanie(r) && r.length === 6,
      в: (r, v) => horosheeRaspisanie(r) && r.length === v,
    },
  },

  'm01-z5': {
    proverka: 'перебор всех 3^15 исходов турнира шести команд',
    reshit() {
      let k10 = 0;
      let k11 = 0;
      let maxMin = 0;
      turnir(6, (och) => {
        let a = 0;
        let b = 0;
        let mn = Infinity;
        for (const x of och) {
          if (x >= 10) a += 1;
          if (x >= 11) b += 1;
          if (x < mn) mn = x;
        }
        if (a > k10) k10 = a;
        if (b > k11) k11 = b;
        if (mn > maxMin) maxMin = mn;
      });
      return { а: k10 >= 4, б: k11 >= 4, в: maxMin };
    },
    primer: {
      а: (t) => {
        const och = ochkiTablicy(t, 6);
        return och !== null && och.filter((x) => x >= 10).length >= 4;
      },
      в: (t, v) => {
        const och = ochkiTablicy(t, 6);
        return och !== null && Math.min(...och) === v;
      },
    },
  },
};

export default RESHATELI;
