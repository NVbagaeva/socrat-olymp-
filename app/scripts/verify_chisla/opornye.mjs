/* Пересчёт ответов опорных задач задания 19 (lib/zadanie20/opornye.ts).

   Каждая функция находит ответ перебором по конечному пространству или
   прямым пересчётом, а не возвращает записанное число. Границы перебора
   обоснованы в комментариях: обычно каждое число не больше заданной
   суммы, поэтому вариантов конечное число и перебор полный. */

/* ── Общие помощники ──────────────────────────────────────────────── */

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/** Все наборы из k различных чисел списка (по возрастанию) с суммой s. */
function nabory(spisok, k, s) {
  const res = [];
  const sorted = [...spisok].sort((x, y) => x - y);
  const go = (start, ost, sum, tek) => {
    if (ost === 0) {
      if (sum === s) res.push([...tek]);
      return;
    }
    for (let i = start; i < sorted.length; i += 1) {
      if (sum + sorted[i] * ost > s) break; // дальше числа только больше
      tek.push(sorted[i]);
      go(i + 1, ost - 1, sum + sorted[i], tek);
      tek.pop();
    }
  };
  go(0, k, 0, []);
  return res;
}

/** Все подмножества (битовые маски) множества 1..n, удовлетворяющие условию. */
function maxPodmnozhestvo(n, ok) {
  let best = 0;
  for (let m = 0; m < 1 << n; m += 1) {
    const a = [];
    for (let i = 0; i < n; i += 1) if (m & (1 << i)) a.push(i + 1);
    if (a.length > best && ok(a)) best = a.length;
  }
  return best;
}

/** Все перестановки массива. */
function* perestanovki(a) {
  if (a.length <= 1) {
    yield a;
    return;
  }
  for (let i = 0; i < a.length; i += 1) {
    const ost = [...a.slice(0, i), ...a.slice(i + 1)];
    for (const p of perestanovki(ost)) yield [a[i], ...p];
  }
}

const sum = (a) => a.reduce((x, y) => x + y, 0);
const nod = (a, b) => (b === 0 ? Math.abs(a) : nod(b, a % b));
const delitelej = (n) => range(1, n).filter((d) => n % d === 0);
const cifry = (n) => String(n).split('').map(Number);
const modpow = (b, e, m) => {
  let r = 1;
  for (let i = 0; i < e; i += 1) r = (r * b) % m;
  return r;
};

/* ── 1. Подбор примера ───────────────────────────────────────────── */

const RESHATELI = {
  // 5 различных чисел с суммой 20: каждое ≤ 20.
  'primer-1': () => Math.max(...nabory(range(1, 20), 5, 20).map((a) => a[4])),
  // 4 различных с суммой 30: каждое ≤ 30; наименьшее возможное наибольшее.
  'primer-2': () => Math.min(...nabory(range(1, 30), 4, 30).map((a) => a[3])),
  'primer-3': () => nabory(range(1, 10), 3, 10).length,
  // Множители произведения 24 — его делители.
  'primer-4': () => {
    const d = delitelej(24);
    let best = 0;
    for (const a of d)
      for (const b of d)
        for (const c of d) if (a < b && b < c && a * b * c === 24) best = Math.max(best, a + b + c);
    return best;
  },
  'primer-5': () => {
    const d = delitelej(120);
    let best = Infinity;
    for (const a of d)
      for (const b of d)
        for (const c of d)
          for (const e of d)
            if (a < b && b < c && c < e && a * b * c * e === 120)
              best = Math.min(best, a + b + c + e);
    return best;
  },
  'primer-6': () => {
    let best = 0;
    for (let k = 1; k <= 9; k += 1) if (nabory(range(1, 9), k, 20).length > 0) best = k;
    return best;
  },
  'primer-7': () => range(10, 99).find((n) => sum(cifry(n)) === 11 && n % 7 === 0),
  'primer-8': () => {
    let k = 0;
    for (let a = 1; a <= 36; a += 1) for (let b = a; b <= 36; b += 1) if (a * b === 36) k += 1;
    return k;
  },
  // 7x + 11y = 100: x ≤ 14, y ≤ 9.
  'primer-9': () => {
    const v = [];
    for (let x = 0; x <= 14; x += 1)
      for (let y = 0; y <= 9; y += 1) if (7 * x + 11 * y === 100) v.push(x + y);
    return v.length === 1 ? v[0] : NaN;
  },
  // 7 различных чисел с суммой 100: каждое ≤ 100.
  'primer-10': () => Math.max(...nabory(range(1, 100), 7, 100).map((a) => a[0])),

  /* ── 2. Сумма различных ─────────────────────────────────────────── */

  // Наименьшая сумма 8 различных: перебираем наборы из чисел ≤ 20 (больше брать незачем — сумма растёт).
  'summa-razlichnyh-1': () => {
    for (let s = 1; s < 200; s += 1) if (nabory(range(1, 20), 8, s).length > 0) return s;
    return NaN;
  },
  'summa-razlichnyh-2': () => {
    const chet = range(1, 20).map((i) => 2 * i);
    for (let s = 1; s < 400; s += 1) if (nabory(chet, 6, s).length > 0) return s;
    return NaN;
  },
  // Динамика по двузначным числам 10..99: какие суммы дают ровно 5 различных из них.
  'summa-razlichnyh-3': () => {
    const dp = Array.from({ length: 6 }, () => new Set());
    dp[0].add(0);
    for (let x = 10; x <= 99; x += 1)
      for (let k = 5; k >= 1; k -= 1) for (const s of dp[k - 1]) dp[k].add(s + x);
    return Math.max(...dp[5]);
  },
  'summa-razlichnyh-4': () => {
    for (let s = 500; s < 600; s += 1) if (nabory(range(100, 140), 5, s).length > 0) return s;
    return NaN;
  },
  'summa-razlichnyh-5': () => {
    let best = 0;
    for (let k = 1; k <= 12; k += 1) if (nabory(range(1, 50), k, 50).length > 0) best = k;
    return best;
  },
  'summa-razlichnyh-6': () => {
    let best = 0;
    for (let k = 1; k <= 15; k += 1) if (nabory(range(5, 100), k, 100).length > 0) best = k;
    return best;
  },
  'summa-razlichnyh-7': () => {
    const nech = range(0, 34).map((i) => 2 * i + 1);
    let best = 0;
    for (let k = 1; k <= 12; k += 1) if (nabory(nech, k, 70).length > 0) best = k;
    return best;
  },
  // 10 различных с суммой 70: каждое ≤ 70 − 45 = 25 (остальные девять дают не меньше 45).
  'summa-razlichnyh-8': () => Math.min(...nabory(range(1, 25), 10, 70).map((a) => a[9])),
  'summa-razlichnyh-9': () => {
    for (let k = 1; k <= 20; k += 1) if (nabory(range(1, 20), k, 150).length > 0) return k;
    return NaN;
  },
  // 12 различных чисел с суммой 100: динамика по числам 1..100, состояние (количество, сумма) → наборы чётных.
  'summa-razlichnyh-10': () => {
    let dp = new Map([['0,0', new Set([0])]]);
    for (let x = 1; x <= 100; x += 1) {
      const nov = new Map(dp);
      for (const [kl, chs] of dp) {
        const [k, s] = kl.split(',').map(Number);
        if (k === 12 || s + x > 100) continue;
        const key = `${k + 1},${s + x}`;
        const set = new Set(nov.get(key) ?? []);
        for (const c of chs) set.add(c + (x % 2 === 0 ? 1 : 0));
        nov.set(key, set);
      }
      dp = nov;
    }
    return Math.max(...dp.get('12,100'));
  },

  /* ── 3. Чётность и остатки ─────────────────────────────────────── */

  'chetnost-ostatki-1': () => modpow(2, 10, 7),
  'chetnost-ostatki-2': () => sum(range(1, 50)) % 4,
  'chetnost-ostatki-3': () => range(1, 100).filter((n) => n % 7 === 2).length,
  // 9 натуральных с суммой 40: каждое ≤ 40. Динамика: (сумма) → возможные количества нечётных.
  'chetnost-ostatki-4': () => {
    let dp = new Map([[0, new Set([0])]]);
    for (let i = 0; i < 9; i += 1) {
      const nov = new Map();
      for (const [s, ks] of dp)
        for (let x = 1; s + x <= 40; x += 1) {
          const set = nov.get(s + x) ?? new Set();
          for (const k of ks) set.add(k + (x % 2));
          nov.set(s + x, set);
        }
      dp = nov;
    }
    return Math.max(...dp.get(40));
  },
  'chetnost-ostatki-5': () => modpow(3, 100, 5),
  'chetnost-ostatki-6': () => range(2, 1000).find((n) => n % 3 === 1 && n % 4 === 1 && n % 5 === 1),
  'chetnost-ostatki-7': () => modpow(7, 2027, 10),
  'chetnost-ostatki-8': () => new Set(range(0, 100).map((n) => (n * n) % 8)).size,
  'chetnost-ostatki-9': () => sum(range(1, 20).map((n) => n * n)) % 3,
  // 3a + 7b = 100: a ≤ 33, b ≤ 14.
  'chetnost-ostatki-10': () => {
    let best = 0;
    for (let a = 0; a <= 33; a += 1)
      for (let b = 0; b <= 14; b += 1) if (3 * a + 7 * b === 100) best = Math.max(best, a + b);
    return best;
  },

  /* ── 4. Делимость и сумма цифр ─────────────────────────────────── */

  'delimost-cifry-1': () =>
    range(1000, 9999).find((n) => n % 9 === 0 && new Set(cifry(n)).size === 4),
  'delimost-cifry-2': () => range(100, 999).filter((n) => sum(cifry(n)) === 5).length,
  'delimost-cifry-3': () =>
    Math.max(...range(100, 999).filter((n) => n % 4 === 0 && sum(cifry(n)) === 20)),
  'delimost-cifry-4': () => Number(BigInt('202720272027') % 9n),
  'delimost-cifry-5': () => range(10, 99).filter((n) => n % sum(cifry(n)) === 0).length,
  'delimost-cifry-6': () => range(1000, 9999).find((n) => n % 11 === 0 && sum(cifry(n)) === 10),
  'delimost-cifry-7': () =>
    range(0, 9)
      .flatMap((x) => range(0, 9).map((y) => 3060 + 100 * x + y))
      .filter((n) => n % 45 === 0).length,
  'delimost-cifry-8': () => sum(cifry(String(10n ** 15n - 7n))),
  'delimost-cifry-9': () => {
    for (let n = 1; ; n += 1) if (sum(cifry(n)) === 30) return n;
  },
  'delimost-cifry-10': () =>
    range(100, 999).filter((n) => n % 9 === 0 && cifry(n).every((c) => c % 2 === 0)).length,

  /* ── 5. Простые множители и делители ───────────────────────────── */

  'prostye-mnozhiteli-1': () => delitelej(72).length,
  'prostye-mnozhiteli-2': () => sum(delitelej(36)),
  'prostye-mnozhiteli-3': () => range(1, 1000).find((n) => delitelej(n).length === 6),
  'prostye-mnozhiteli-4': () => range(1, 1000).find((n) => delitelej(n).length === 10),
  'prostye-mnozhiteli-5': () => nod(84, 126),
  'prostye-mnozhiteli-6': () =>
    range(1, 12 * 18 * 20).find((n) => n % 12 === 0 && n % 18 === 0 && n % 20 === 0),
  'prostye-mnozhiteli-7': () => {
    let f = 1n;
    for (let i = 1n; i <= 30n; i += 1n) f *= i;
    let k = 0;
    while (f % 10n === 0n) {
      f /= 10n;
      k += 1;
    }
    return k;
  },
  'prostye-mnozhiteli-8': () => {
    let f = 1n;
    for (let i = 1n; i <= 20n; i += 1n) f *= i;
    let k = 0;
    while (f % 2n === 0n) {
      f /= 2n;
      k += 1;
    }
    return k;
  },
  'prostye-mnozhiteli-9': () =>
    delitelej(360).filter((a) => a * a < 360 && nod(a, 360 / a) === 1).length,
  'prostye-mnozhiteli-10': () => delitelej(2520).filter((d) => d % 6 === 0).length,

  /* ── 6. Выделение целой части ──────────────────────────────────── */

  // Дробь (n + 7)/n при n > 7 лежит между 1 и 2 — перебора до 1000 хватает с запасом.
  'celaya-chast-1': () => range(1, 1000).filter((n) => (n + 7) % n === 0).length,
  'celaya-chast-2': () => sum(range(1, 1000).filter((n) => (2 * n + 9) % (n + 1) === 0)),
  'celaya-chast-3': () => range(1, 1000).filter((n) => (n * n + 5) % (n + 1) === 0).length,
  'celaya-chast-4': () =>
    Math.max(
      ...range(1, 1000)
        .filter((n) => (3 * n + 20) % (n + 2) === 0)
        .map((n) => (3 * n + 20) / (n + 2)),
    ),
  'celaya-chast-5': () =>
    range(-1000, 1000).filter((n) => n !== -3 && (n + 11) % (n + 3) === 0).length,
  // xy = 2x + 3y: при x > 3 y = 2x/(x − 3) ≤ 8, при y > 2 x = 3y/(y − 2) ≤ 9 — перебор до 100 полный.
  'celaya-chast-6': () => {
    let k = 0;
    for (let x = 1; x <= 100; x += 1)
      for (let y = 1; y <= 100; y += 1) if (x * y === 2 * x + 3 * y) k += 1;
    return k;
  },
  'celaya-chast-7': () => range(1, 100).filter((n) => nod(n + 4, 2 * n + 3) > 1).length,
  'celaya-chast-8': () => Math.max(...range(1, 1000).filter((n) => (n * n + 30) % (n + 2) === 0)),
  'celaya-chast-9': () => range(1, 100).filter((k) => Math.floor(100 / k) === 7).length,
  'celaya-chast-10': () => sum(range(1, 1000).filter((n) => (n ** 3 + n + 12) % (n + 1) === 0)),

  /* ── 7. Целые границы ──────────────────────────────────────────── */

  'celye-granicy-1': () => Math.max(...range(-100, 100).filter((n) => 3 * n < 20)),
  'celye-granicy-2': () => range(1, 100).find((n) => 5 * n > 42),
  'celye-granicy-3': () => range(-100, 100).filter((x) => 7 / 3 < x && x < 29 / 4).length,
  'celye-granicy-4': () => {
    let best = -Infinity;
    for (let a = 0; a < 20; a += 1)
      for (let b = a + 1; b < 20; b += 1)
        for (let c = b + 1; c < 20; c += 1) best = Math.max(best, a); // d = 20 > c
    return best;
  },
  'celye-granicy-5': () => range(1, 300).filter((p) => 7 * p < 300 && 9 * p > 350).length,
  'celye-granicy-6': () =>
    range(1, 100).find((n) => range(0, n).some((g) => 0.4 * n < g && g < 0.5 * n)),
  'celye-granicy-7': () =>
    sum(range(-100, 100).filter((x) => 2 * x + 1 < 5 * x - 7 && 5 * x - 7 < 3 * x + 9)),
  'celye-granicy-8': () => {
    let k = 0;
    for (let a = 1; a < 20; a += 1)
      for (let b = a + 1; b < 20; b += 1) if (a + b < 20 && a * b > 80) k += 1;
    return k;
  },
  // a < b < c целые, a + b + c = 30: ищем наименьшее c среди c от −100 до 100 (при c ≤ 10 сумма ≤ 27).
  'celye-granicy-9': () => {
    for (let c = -100; c <= 100; c += 1)
      for (let b = c - 1; b >= c - 60; b -= 1) {
        const a = 30 - b - c;
        if (a < b) return c;
      }
    return NaN;
  },
  'celye-granicy-10': () => {
    let best = 0;
    for (let c = 1; c < 4; c += 1)
      for (let b = 1; b < 3 * c; b += 1)
        for (let a = 1; a < 2 * b; a += 1) best = Math.max(best, a);
    return best;
  },

  /* ── 8. Среднее арифметическое ─────────────────────────────────── */

  'srednee-1': () => 12 * 5 - (10 + 11 + 13 + 15),
  'srednee-2': () => 8 * 9 - 7 * 8,
  'srednee-3': () => 20 * 10 - 19 * 9,
  'srednee-4': () => Math.max(...nabory(range(1, 48), 6, 48).map((a) => a[5])),
  'srednee-5': () => Math.min(...nabory(range(1, 50), 5, 50).map((a) => a[4])),
  'srednee-6': () => (12 * 15 + 8 * 20) / (12 + 8),
  'srednee-7': () => (4 * 2.5 + 6 * 4) / 10,
  'srednee-8': () => {
    for (let k = 0; k < 100; k += 1) if (10 * (17 + 5 * k) >= 46 * (4 + k)) return k;
    return NaN;
  },
  // 10 натуральных чисел от 1 до 12 с суммой 70: динамика (сумма) → количества чисел больше 9.
  'srednee-9': () => {
    let dp = new Map([[0, new Set([0])]]);
    for (let i = 0; i < 10; i += 1) {
      const nov = new Map();
      for (const [s, ks] of dp)
        for (let x = 1; x <= 12 && s + x <= 70; x += 1) {
          const set = nov.get(s + x) ?? new Set();
          for (const k of ks) set.add(k + (x > 9 ? 1 : 0));
          nov.set(s + x, set);
        }
      dp = nov;
    }
    return Math.max(...dp.get(70));
  },
  // Различные числа со средним 9: при n чисел сумма 9n, каждое число ≤ 9n. Перебор n до 40 —
  // при n ≥ 18 наборов уже нет, и дальше их не появится (наименьшая сумма растёт быстрее 9n).
  'srednee-10': () => {
    let best = 0;
    const N = 40 * 9;
    let dp = Array.from({ length: 41 }, () => new Uint8Array(N + 1));
    dp[0][0] = 1;
    for (let x = 1; x <= N; x += 1)
      for (let k = 40; k >= 1; k -= 1)
        for (let s = N; s >= x; s -= 1) if (dp[k - 1][s - x]) dp[k][s] = 1;
    for (let n = 1; n <= 40; n += 1) if (dp[n][9 * n]) best = n;
    return best;
  },

  /* ── 9. Оценка плюс пример ─────────────────────────────────────── */

  'ocenka-primer-1': () =>
    maxPodmnozhestvo(20, (a) => a.every((x, i) => i === 0 || x - a[i - 1] > 1)),
  'ocenka-primer-2': () =>
    maxPodmnozhestvo(15, (a) => a.every((x) => a.every((y) => x === y || y % x !== 0))),
  'ocenka-primer-3': () =>
    maxPodmnozhestvo(12, (a) => a.every((x) => a.every((y) => x === y || (x + y) % 3 !== 0))),
  // Различные слагаемые суммы 20 — каждое ≤ 20, наборов любого размера.
  'ocenka-primer-4': () => {
    let best = 0;
    for (let k = 1; k <= 6; k += 1)
      for (const a of nabory(range(1, 20), k, 20))
        best = Math.max(
          best,
          a.reduce((x, y) => x * y, 1),
        );
    return best;
  },
  'ocenka-primer-5': () => {
    let best = Infinity;
    for (let a = 0; a <= 8; a += 1)
      for (let b = 0; b <= 21; b += 1) if (5 * a + 2 * b === 43) best = Math.min(best, a + b);
    return best;
  },
  // Все 2^15 исходов 15 матчей турнира 6 команд.
  'ocenka-primer-6': () => {
    const pary = [];
    for (let i = 0; i < 6; i += 1) for (let j = i + 1; j < 6; j += 1) pary.push([i, j]);
    let best = 0;
    for (let m = 0; m < 1 << 15; m += 1) {
      const o = [0, 0, 0, 0, 0, 0];
      pary.forEach(([i, j], t) => {
        o[m & (1 << t) ? i : j] += 1;
      });
      best = Math.max(best, o.filter((x) => x === 3).length);
    }
    return best;
  },
  // Все 2^10 разбиений 1..10 на две группы; частное должно быть целым.
  'ocenka-primer-7': () => {
    let best = Infinity;
    for (let m = 0; m < 1 << 10; m += 1) {
      let p = 1;
      let q = 1;
      for (let i = 0; i < 10; i += 1)
        if (m & (1 << i)) p *= i + 1;
        else q *= i + 1;
      if (p % q === 0) best = Math.min(best, p / q);
    }
    return best;
  },
  'ocenka-primer-8': () =>
    maxPodmnozhestvo(16, (a) => a.every((x) => a.every((y) => x === y || x + y !== 17))),
  'ocenka-primer-9': () => maxPodmnozhestvo(20, (a) => a.every((x) => !a.includes(x + 10))) + 1,
  // 10 различных чисел с суммой 100: каждое ≤ 100 − 45 = 55. Динамика (количество, сумма) → кратных 5.
  'ocenka-primer-10': () => {
    let dp = new Map([['0,0', new Set([0])]]);
    for (let x = 1; x <= 55; x += 1) {
      const nov = new Map(dp);
      for (const [kl, chs] of dp) {
        const [k, s] = kl.split(',').map(Number);
        if (k === 10 || s + x > 100) continue;
        const key = `${k + 1},${s + x}`;
        const set = new Set(nov.get(key) ?? []);
        for (const c of chs) set.add(c + (x % 5 === 0 ? 1 : 0));
        nov.set(key, set);
      }
      dp = nov;
    }
    return Math.max(...dp.get('10,100'));
  },

  /* ── 10. Соседи на круге ───────────────────────────────────────── */

  // Сумма соседних 7, одно число 3: остальные определяются по цепочке; проверяем, что круг замкнулся.
  'sosedi-na-kruge-1': () => {
    const x = [3];
    for (let i = 1; i < 10; i += 1) x.push(7 - x[i - 1]);
    return x[9] + x[0] === 7 ? sum(x) : NaN;
  },
  // Числа целые или нет — первое определяет все; перебираем первое с шагом 1/2 на [−50; 50].
  'sosedi-na-kruge-2': () => {
    const v = [];
    for (let t = -100; t <= 100; t += 1) {
      const x = [t / 2];
      for (let i = 1; i < 9; i += 1) x.push(10 - x[i - 1]);
      if (x[8] + x[0] === 10) v.push(x[0]);
    }
    return v.length === 1 ? v[0] : NaN;
  },
  'sosedi-na-kruge-3': () => {
    const vid = new Set();
    for (const p of perestanovki([1, 2, 3, 4, 5, 6])) {
      const varianty = [];
      for (let s = 0; s < 6; s += 1) {
        const r = [...p.slice(s), ...p.slice(0, s)];
        varianty.push(r.join(), [...r].reverse().join());
      }
      vid.add(varianty.sort()[0]);
    }
    return vid.size;
  },
  'sosedi-na-kruge-4': () => {
    let best = Infinity;
    for (const p of perestanovki([2, 3, 4, 5, 6, 7, 8])) {
      const a = [1, ...p];
      best = Math.min(best, Math.max(...a.map((x, i) => x + a[(i + 1) % 8])));
    }
    return best;
  },
  'sosedi-na-kruge-5': () => {
    let best = Infinity;
    for (let m = 0; m < 1 << 15; m += 1) {
      const a = range(0, 14).map((i) => (m & (1 << i) ? 1 : -1));
      best = Math.min(best, sum(a.map((x, i) => x * a[(i + 1) % 15])));
    }
    return best;
  },
  // Шаги между соседями ±1, по кругу их сумма должна быть 0: все 2^n вариантов шагов.
  'sosedi-na-kruge-6': () =>
    range(3, 12).filter((n) => {
      for (let m = 0; m < 1 << n; m += 1) {
        let s = 0;
        for (let i = 0; i < n; i += 1) s += m & (1 << i) ? 1 : -1;
        if (s === 0) return true;
      }
      return false;
    }).length,
  // Каждое — сумма соседей. Целые от −3 до 3 у восьми чисел: собираем все возможные суммы.
  'sosedi-na-kruge-7': () => {
    const summy = new Set();
    const x = new Array(8).fill(0);
    const go = (i) => {
      if (i === 8) {
        if (x.every((v, j) => v === x[(j + 7) % 8] + x[(j + 1) % 8])) summy.add(sum(x));
        return;
      }
      for (let v = -3; v <= 3; v += 1) {
        x[i] = v;
        go(i + 1);
      }
    };
    go(0);
    return summy.size === 1 ? [...summy][0] : NaN;
  },
  // Сумма любых трёх подряд 15: первые два числа определяют все (x[i+2] = 15 − x[i] − x[i+1]).
  'sosedi-na-kruge-8': () => {
    const summy = new Set();
    for (let a = -30; a <= 30; a += 1)
      for (let b = -30; b <= 30; b += 1) {
        const x = [a, b];
        for (let i = 2; i < 10; i += 1) x.push(15 - x[i - 2] - x[i - 1]);
        if (range(0, 9).every((i) => x[i] + x[(i + 1) % 10] + x[(i + 2) % 10] === 15))
          summy.add(sum(x));
      }
    return summy.size === 1 ? [...summy][0] : NaN;
  },
  'sosedi-na-kruge-9': () => {
    let best = 0;
    for (let m = 0; m < 1 << 13; m += 1) {
      const a = range(0, 12).map((i) => (m >> i) & 1);
      if (a.some((v, i) => v && a[(i + 1) % 13] && a[(i + 2) % 13])) continue;
      best = Math.max(best, sum(a));
    }
    return best;
  },
  // n различных натуральных с суммой 50: n ≤ 9 (сумма 10 различных ≥ 55). Для каждого n ищем набор и
  // расстановку, где каждое число больше обоих соседей или меньше обоих.
  'sosedi-na-kruge-10': () => {
    const zigzag = (a) =>
      a.every((x, i) => {
        const l = a[(i + a.length - 1) % a.length];
        const r = a[(i + 1) % a.length];
        return (x > l && x > r) || (x < l && x < r);
      });
    let best = 0;
    for (let n = 3; n <= 10; n += 1) {
      let est = false;
      for (const nabor of nabory(range(1, 50), n, 50)) {
        // первое число на круге закрепляем — повороты не меняют свойства
        for (const p of perestanovki(nabor.slice(1))) {
          if (zigzag([nabor[0], ...p])) {
            est = true;
            break;
          }
        }
        if (est) break;
      }
      if (est) best = n;
    }
    return best;
  },
};

export default RESHATELI;
