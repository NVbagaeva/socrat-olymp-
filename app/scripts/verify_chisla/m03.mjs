/* Решатели главы 3 «Строгие неравенства — нестрогими».

   Все сравнения в решателях — точные, в целых числах (средние и доли
   умножены на знаменатели), чтобы перебор не зависел от округления
   дробей. Пространства конечны: в наборе с суммами пар меньше 50 каждое
   число меньше 49; баллы — от 0 до 10 (неубывающие наборы из семи);
   числа меньше 30; рёбра коробки меньше 20; размер секции перебирается
   до 200 (ответ находится раньше); в задаче о переводе ученика средние
   зависят только от сумм оценок, а сумма k оценок от 2 до 5 может быть
   любым целым числом от 2k до 5k — перебираются оценка переведённого и
   суммы. */

const summa = (a) => a.reduce((x, y) => x + y, 0);
const naturalnye = (a) => a.every((x) => Number.isInteger(x) && x >= 1);
const vozrastaet = (a) => a.every((x, i) => i === 0 || x > a[i - 1]);

/* ── Карточки: сумма любых двух больше 30 и меньше 50 ──────────── */

/** Все наборы (по возрастанию, не меньше двух чисел) с суммами пар в (30; 50). */
function karty() {
  const out = [];
  const shag = (tek) => {
    if (tek.length >= 2) out.push([...tek]);
    const ot = tek.length === 0 ? 1 : tek[tek.length - 1] + 1;
    for (let x = ot; x <= 48; x += 1) {
      if (tek.length > 0 && x + tek[0] <= 30) continue;
      if (tek.length > 0 && x + tek[tek.length - 1] >= 50) break;
      tek.push(x);
      shag(tek);
      tek.pop();
    }
  };
  shag([]);
  return out;
}
function horoshieKarty(a) {
  if (!Array.isArray(a) || !naturalnye(a) || new Set(a).size !== a.length) return false;
  for (let i = 0; i < a.length; i += 1)
    for (let j = i + 1; j < a.length; j += 1)
      if (!(a[i] + a[j] > 30 && a[i] + a[j] < 50)) return false;
  return true;
}

/* ── Зачёт: 7 учеников, баллы 0..10, средний больше 8,5 ─────────── */

function zachety() {
  const out = [];
  const shag = (tek, ot) => {
    if (tek.length === 7) {
      if (2 * summa(tek) > 2 * 8.5 * 7) out.push([...tek]);
      return;
    }
    for (let x = ot; x <= 10; x += 1) {
      tek.push(x);
      shag(tek, x);
      tek.pop();
    }
  };
  shag([], 0);
  return out;
}
const horoshiyZachet = (a) =>
  Array.isArray(a) &&
  a.length === 7 &&
  a.every((x) => Number.isInteger(x) && x >= 0 && x <= 10) &&
  2 * summa(a) > 119;
const estParaS = (a, s) => a.some((x, i) => a.some((y, j) => i < j && x + y === s));

/* ── Числа меньше 30 со средним больше 25 ───────────────────────── */

/** Обход всех наборов из k различных чисел 1..29 со средним больше 25 (ветви без шанса отсекаются). */
function nabory(k, f) {
  const shag = (tek, ot, s) => {
    const ost = k - tek.length;
    if (ost === 0) {
      if (s > 25 * k) f(tek);
      return;
    }
    /* верхняя граница: оставшиеся — самые большие из допустимых */
    let mx = 0;
    for (let i = 0; i < ost; i += 1) mx += 29 - i;
    if (ot + ost - 1 > 29 || s + mx <= 25 * k) return;
    for (let x = ot; x <= 29; x += 1) {
      tek.push(x);
      shag(tek, x + 1, s + x);
      tek.pop();
    }
  };
  shag([], 1, 0);
}
const horoshiyNabor = (a) =>
  Array.isArray(a) &&
  naturalnye(a) &&
  vozrastaet(a) &&
  a.every((x) => x < 30) &&
  summa(a) > 25 * a.length;

/* ── Секция: девочек больше 40 % и меньше 45 % ─────────────────── */

/** Число девочек m при n занимающихся: 2n < 5m и 20m < 9n (то есть 40 % < m/n < 45 %). */
function devochki(n) {
  const out = [];
  for (let m = 0; m <= n; m += 1) if (2 * n < 5 * m && 20 * m < 9 * n) out.push(m);
  return out;
}

/* ── Коробка: сумма трёх рёбер меньше 20, объём больше 200 ──────── */

function korobki() {
  const out = [];
  for (let a = 1; a <= 19; a += 1)
    for (let b = a; a + b <= 19; b += 1)
      for (let c = b; a + b + c < 20; c += 1) if (a * b * c > 200) out.push([a, b, c]);
  return out;
}
const horoshayaKorobka = (k) =>
  Array.isArray(k) && k.length === 3 && naturalnye(k) && summa(k) < 20 && k[0] * k[1] * k[2] > 200;

/* ── Перевод ученика: 20 и 25 учеников, оценки 2..5 ────────────── */

/**
 * Все (x, SA, SB): x — оценка переведённого, SA — сумма оценок 9 «А» до
 * перевода (x плюс 19 оценок), SB — сумма 9 «Б» до перевода (25 оценок).
 * Средний в «А» вырос: (SA − x)/19 > SA/20; в «Б»: (SB + x)/26 > SB/25.
 */
function perevody() {
  const out = [];
  for (let x = 2; x <= 5; x += 1)
    for (let SA = x + 38; SA <= x + 95; SA += 1)
      for (let SB = 50; SB <= 125; SB += 1)
        if (20 * (SA - x) > 19 * SA && 25 * (SB + x) > 26 * SB) out.push({ x, SA, SB });
  return out;
}
function horoshiyPerevod(p) {
  const ok = (a, n) =>
    Array.isArray(a) && a.length === n && a.every((v) => Number.isInteger(v) && v >= 2 && v <= 5);
  if (!ok(p.A, 20) || !ok(p.B, 25)) return false;
  const x = p.A[0];
  const SA = summa(p.A);
  const SB = summa(p.B);
  return 20 * (SA - x) > 19 * SA && 25 * (SB + x) > 26 * SB;
}

const RESHATELI = {
  'm03-r': {
    proverka:
      'перебор всех наборов различных чисел от 1 до 48 (больше быть не может), у которых сумма любых двух больше 30 и меньше 50',
    reshit() {
      const vse = karty();
      return {
        а: vse.some((a) => a.length === 11),
        б: vse.some((a) => a.length === 12),
        в: Math.max(...vse.filter((a) => a.length === 10).map(summa)),
      };
    },
    primer: {
      а: (a) => horoshieKarty(a) && a.length === 11,
      в: (a, v) => horoshieKarty(a) && a.length === 10 && summa(a) === v,
    },
  },

  'm03-z1': {
    proverka:
      'перебор всех наборов из семи баллов от 0 до 10 (без учёта порядка) со средним больше 8,5',
    reshit() {
      const vse = zachety();
      return {
        а: vse.some((a) => a.includes(0)),
        б: vse.some((a) => estParaS(a, 9)),
        в: Math.min(...vse.map((a) => a.filter((x) => x >= 9).length)),
      };
    },
    primer: {
      а: (a) => horoshiyZachet(a) && a.includes(0),
      в: (a, v) => horoshiyZachet(a) && a.filter((x) => x >= 9).length === v,
    },
  },

  'm03-z2': {
    proverka:
      'перебор наборов различных чисел от 1 до 29 из любого количества от 1 до 29 (больше различных чисел нет; с отсечением ветвей, где среднее заведомо не больше 25)',
    reshit() {
      let est9 = false;
      let est210 = false;
      let min6 = Infinity;
      nabory(9, () => {
        est9 = true;
      });
      for (let k = 1; k <= 29; k += 1)
        nabory(k, (a) => {
          if (summa(a) === 210) est210 = true;
        });
      nabory(6, (a) => {
        if (a[0] < min6) min6 = a[0];
      });
      return { а: est9, б: est210, в: min6 };
    },
    primer: {
      в: (a, v) => horoshiyNabor(a) && a.length === 6 && a[0] === v,
    },
  },

  'm03-z3': {
    proverka: 'перебор числа занимающихся от 1 до 200 и числа девочек',
    reshit() {
      let mn = null;
      for (let n = 1; n <= 200 && mn === null; n += 1) if (devochki(n).length > 0) mn = n;
      return { а: devochki(20).length > 0, б: devochki(25).length > 0, в: mn };
    },
    primer: {
      б: (p) => p.n === 25 && devochki(p.n).includes(p.m),
      в: (p, v) => p.n === v && devochki(p.n).includes(p.m),
    },
  },

  'm03-z4': {
    proverka: 'перебор всех троек натуральных рёбер с суммой меньше 20',
    reshit() {
      const vse = korobki();
      return {
        а: vse.some((k) => k.includes(4)),
        б: vse.some((k) => k.includes(3)),
        в: Math.max(...vse.map((k) => Math.max(...k))),
      };
    },
    primer: {
      а: (k) => horoshayaKorobka(k) && k.includes(4),
      в: (k, v) => horoshayaKorobka(k) && Math.max(...k) === v,
    },
  },

  'm03-z5': {
    proverka: 'перебор оценки переведённого ученика и сумм оценок в обоих классах',
    reshit() {
      const vse = perevody();
      let best = [0, 1];
      for (const p of vse) if (p.SB * best[1] > best[0] * 25) best = [p.SB, 25];
      return {
        а: vse.some((p) => p.x === 3),
        б: vse.some((p) => 2 * (p.SB + p.x) > 2 * 4 * 26),
        в: best,
      };
    },
    primer: {
      а: (p) => horoshiyPerevod(p) && p.A[0] === 3,
      в: (p, v) => horoshiyPerevod(p) && summa(p.B) * v[1] === v[0] * 25,
    },
  },
};

export default RESHATELI;
