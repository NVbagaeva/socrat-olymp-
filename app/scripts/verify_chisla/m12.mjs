/* Решатели главы 12 «Остатки от деления».
   Задачи с операциями решаются обходом в ширину (BFS) по всем достижимым
   состояниям; пространство состояний конечно (сумма фишек постоянна,
   количество чисел на доске убывает, монет 10 — 2^10 положений).
   Остальные — полный перебор по конечному набору чисел. */

/* ── m12-r: фишки трёх цветов, сумма 24 постоянна ── */
const START_R = [6, 8, 10];
/** Ходы: забрать по фишке двух разных цветов, выдать две фишки третьего. */
function hodyFishek(s) {
  const res = [];
  for (let k = 0; k < 3; k += 1) {
    const i = (k + 1) % 3;
    const j = (k + 2) % 3;
    if (s[i] >= 1 && s[j] >= 1) {
      const t = [...s];
      t[i] -= 1;
      t[j] -= 1;
      t[k] += 2;
      res.push(t);
    }
  }
  return res;
}
function dostizhimyeFishki() {
  const seen = new Set([START_R.join(',')]);
  const q = [START_R];
  while (q.length > 0) {
    const s = q.shift();
    for (const t of hodyFishek(s)) {
      const key = t.join(',');
      if (!seen.has(key)) {
        seen.add(key);
        q.push(t);
      }
    }
  }
  return [...seen].map((k) => k.split(',').map(Number));
}
/** Цепочка состояний — от начального, каждый шаг — разрешённый ход. */
function cepochkaFishek(pr) {
  if (!Array.isArray(pr) || pr.length < 1 || pr[0].join(',') !== START_R.join(',')) return false;
  for (let i = 1; i < pr.length; i += 1) {
    if (!hodyFishek(pr[i - 1]).some((t) => t.join(',') === pr[i].join(','))) return false;
  }
  return true;
}

/* ── m12-z1: числа 1..9, два числа заменяют модулем разности ── */
function konecnyeZ1() {
  // состояние — отсортированный набор; чисел становится на одно меньше за ход
  const start = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const seen = new Set([start.join(',')]);
  const q = [start];
  const itog = new Set();
  while (q.length > 0) {
    const s = q.shift();
    if (s.length === 1) {
      itog.add(s[0]);
      continue;
    }
    for (let i = 0; i < s.length; i += 1)
      for (let j = i + 1; j < s.length; j += 1) {
        const t = s.filter((_, k) => k !== i && k !== j);
        t.push(Math.abs(s[i] - s[j]));
        t.sort((a, b) => a - b);
        const key = t.join(',');
        if (!seen.has(key)) {
          seen.add(key);
          q.push(t);
        }
      }
  }
  return itog;
}
/** Пример — список пар [a, b], стираемых по очереди. Возвращает итоговое число или null. */
function itogZ1(pr) {
  if (!Array.isArray(pr) || pr.length !== 8) return null;
  const s = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  for (const [a, b] of pr) {
    const i = s.indexOf(a);
    if (i < 0) return null;
    s.splice(i, 1);
    const j = s.indexOf(b);
    if (j < 0) return null;
    s.splice(j, 1);
    s.push(Math.abs(a - b));
  }
  return s.length === 1 ? s[0] : null;
}

/* ── m12-z2: выбор из 1..20, сумма никаких двух не делится на 6 ── */
const sovmestimy = (a, b) => (a + b) % 6 !== 0;
const naborZ2Ok = (n) =>
  Array.isArray(n) &&
  new Set(n).size === n.length &&
  n.every((x) => Number.isInteger(x) && x >= 1 && x <= 20) &&
  n.every((x, i) => n.every((y, j) => i === j || sovmestimy(x, y)));
/** Наибольший размер допустимого набора, содержащего обязательные числа: полный перебор подмножеств 1..20. */
function maxNaborZ2(obyaz) {
  let best = 0;
  const vzyato = [];
  const go = (x) => {
    if (x > 20) {
      if (obyaz.every((m) => vzyato.includes(m))) best = Math.max(best, vzyato.length);
      return;
    }
    if (vzyato.length + (21 - x) <= best) return; // даже взяв все оставшиеся, не превзойти
    if (vzyato.every((y) => sovmestimy(x, y))) {
      vzyato.push(x);
      go(x + 1);
      vzyato.pop();
    }
    if (!obyaz.includes(x)) go(x + 1);
  };
  go(1);
  return best;
}

/* ── m12-z3: сумма квадратов трёх натуральных чисел; каждое ≤ √N ── */
function trojkiKvadratov(N) {
  const res = [];
  for (let a = 1; a * a <= N; a += 1)
    for (let b = a; a * a + b * b <= N; b += 1)
      for (let c = b; a * a + b * b + c * c <= N; c += 1)
        if (a * a + b * b + c * c === N) res.push([a, b, c]);
  return res;
}

/* ── m12-z4: различные простые p<q<r; при сумме квадратов < 200 каждое < 15 ── */
const prostoe = (p) => {
  if (!Number.isInteger(p) || p < 2) return false;
  for (let d = 2; d * d <= p; d += 1) if (p % d === 0) return false;
  return true;
};

/* ── m12-z5: 10 монет, переворот трёх подряд; 2^10 состояний, BFS ── */
const N5 = 10;
const CEL_A = (1 << 0) | (1 << 9); // решкой — монеты №1 и №10
const CEL_B = (1 << 0) | (1 << 8); // решкой — монеты №1 и №9
function bfsMonety() {
  const dist = new Map([[0, 0]]);
  const q = [0];
  while (q.length > 0) {
    const s = q.shift();
    for (let i = 0; i + 3 <= N5; i += 1) {
      const t = s ^ (7 << i);
      if (!dist.has(t)) {
        dist.set(t, dist.get(s) + 1);
        q.push(t);
      }
    }
  }
  return dist;
}
/** Пример — номера первых монет переворачиваемых троек (1..8). */
function itogMonety(pr) {
  if (!Array.isArray(pr)) return null;
  let s = 0;
  for (const k of pr) {
    if (!Number.isInteger(k) || k < 1 || k > 8) return null;
    s ^= 7 << (k - 1);
  }
  return s;
}

const RESHATELI = {
  'm12-r': {
    proverka: 'обход в ширину всех состояний (красные, синие, зелёные) с суммой 24 от (6, 8, 10)',
    reshit() {
      const vse = dostizhimyeFishki();
      return {
        а: vse.some((s) => s[0] === 15),
        б: vse.some((s) => s.filter((x) => x === 0).length === 2),
        в: Math.max(...vse.flat()),
      };
    },
    primer: {
      а: (pr) => cepochkaFishek(pr) && pr[pr.length - 1][0] === 15,
      в: (pr, v) => cepochkaFishek(pr) && Math.max(...pr[pr.length - 1]) === v,
    },
  },

  'm12-z1': {
    proverka: 'обход в ширину всех наборов, получающихся из 1, 2, …, 9 (чисел на доске всё меньше)',
    reshit() {
      const itog = konecnyeZ1();
      return { а: itog.has(1), б: itog.has(4), в: Math.max(...itog) };
    },
    primer: {
      а: (pr) => itogZ1(pr) === 1,
      в: (pr, v) => itogZ1(pr) === v,
    },
  },

  'm12-z2': {
    proverka: 'перебор подмножеств чисел 1…20 с отсечением по несовместимым парам',
    reshit() {
      return { а: maxNaborZ2([5]) >= 9, б: maxNaborZ2([5]) >= 10, в: maxNaborZ2([]) };
    },
    primer: {
      а: (pr) => naborZ2Ok(pr) && pr.length === 9 && pr.includes(5),
      в: (pr, v) => naborZ2Ok(pr) && pr.length === v,
    },
  },

  'm12-z3': {
    proverka: 'перебор всех a ≤ b ≤ c с a² + b² + c² = N (каждое число ≤ √N)',
    reshit() {
      return {
        а: trojkiKvadratov(150).length > 0,
        б: trojkiKvadratov(151).length > 0,
        в: trojkiKvadratov(224),
      };
    },
    primer: {
      а: (pr) =>
        pr.length === 3 &&
        pr.every((x) => Number.isInteger(x) && x >= 1) &&
        pr.reduce((s, x) => s + x * x, 0) === 150,
    },
  },

  'm12-z4': {
    proverka:
      'а), в): перебор троек различных простых, меньших 15 (иначе сумма квадратов ≥ 225); б): перебор всех остатков простых, отличных от 3, по модулю 3 (и контрольный перебор простых до 100)',
    reshit() {
      const pr = [];
      for (let p = 2; p < 100; p += 1) if (prostoe(p)) pr.push(p);
      let a = false;
      let b = false;
      const v = new Set();
      for (let i = 0; i < pr.length; i += 1)
        for (let j = i + 1; j < pr.length; j += 1)
          for (let k = j + 1; k < pr.length; k += 1) {
            const s = pr[i] ** 2 + pr[j] ** 2 + pr[k] ** 2;
            if (!prostoe(s)) continue;
            a = true;
            if (![pr[i], pr[j], pr[k]].includes(3)) b = true; // на конечном отрезке — для контроля
            if (s < 200) v.add(s);
          }
      // б) полностью: квадрат простого p ≠ 3 по модулю 3 зависит только от p mod 3 ∈ {1, 2};
      // перебор всех 8 сочетаний остатков. Если сумма всегда ≡ 0 (mod 3), то она, будучи
      // не меньше 2² + 5² + 7² = 78 > 3, составная — простой быть не может.
      let ostatokNeNol = false;
      for (const x of [1, 2])
        for (const y of [1, 2])
          for (const z of [1, 2]) if ((x * x + y * y + z * z) % 3 !== 0) ostatokNeNol = true;
      return { а: a, б: ostatokNeNol || b, в: [...v].sort((x, y) => x - y) };
    },
    primer: {
      а: (pr) =>
        pr.length === 3 &&
        new Set(pr).size === 3 &&
        pr.every(prostoe) &&
        prostoe(pr.reduce((s, x) => s + x * x, 0)),
    },
  },

  'm12-z5': {
    proverka: 'обход в ширину всех 2^10 положений монет: достижимость и наименьшее число ходов',
    reshit() {
      const d = bfsMonety();
      return { а: d.has(CEL_A), б: d.has(CEL_B), в: d.get(CEL_A) };
    },
    primer: {
      а: (pr) => itogMonety(pr) === CEL_A,
      в: (pr, v) => itogMonety(pr) === CEL_A && pr.length === v,
    },
  },
};

export default RESHATELI;
