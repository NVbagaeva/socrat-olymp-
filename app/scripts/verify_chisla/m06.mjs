/* Решатели главы 6 «Основная теорема арифметики».
   Перебираются сами числа, наборы делителей или карточек; простые
   множители и делимость считаются заново, а не берутся из решения.
   Границы перебора обоснованы у каждой задачи. */

const nod = (a, b) => (b === 0 ? a : nod(b, a % b));
const nok = (a, b) => (a / nod(a, b)) * b;

/** Число делителей — прямым перебором до корня. */
function chisloDeliteley(n) {
  let k = 0;
  for (let d = 1; d * d <= n; d += 1) if (n % d === 0) k += d * d === n ? 1 : 2;
  return k;
}

/** Разложение на простые: Map простое → показатель. */
function razlozhit(n) {
  const m = new Map();
  for (let p = 2; p * p <= n; p += 1)
    while (n % p === 0) {
      m.set(p, (m.get(p) ?? 0) + 1);
      n /= p;
    }
  if (n > 1) m.set(n, (m.get(n) ?? 0) + 1);
  return m;
}

/** Наибольшее и все возможные количества различных множителей > 1 с произведением N:
    обход всех наборов различных делителей по возрастанию. */
function kolichestva(N) {
  const del = [];
  for (let d = 2; d <= N; d += 1) if (N % d === 0) del.push(d);
  const res = new Set();
  const shag = (ost, i, k) => {
    if (ost === 1) {
      res.add(k);
      return;
    }
    for (let j = i; j < del.length && del[j] <= ost; j += 1)
      if (ost % del[j] === 0) shag(ost / del[j], j + 1, k + 1);
  };
  shag(N, 0, 0);
  return res;
}
const nabor = (arr, N) =>
  new Set(arr).size === arr.length &&
  arr.every((t) => Number.isInteger(t) && t > 1) &&
  arr.reduce((p, t) => p * t, 1) === N;

const sostavnoe = (n) => n > 3 && [...razlozhit(n).values()].reduce((s, e) => s + e, 0) >= 2;
const vzaimno = (arr) => arr.every((a, i) => arr.every((b, j) => i === j || nod(a, b) === 1));

/** Самое большое семейство попарно взаимно простых составных чисел < L. */
function maksSemeystvo(L) {
  const s = [];
  for (let n = 4; n < L; n += 1) if (sostavnoe(n)) s.push(n);
  let best = 0;
  const shag = (i, vzyato) => {
    best = Math.max(best, vzyato.length);
    for (let j = i; j < s.length; j += 1)
      if (vzyato.every((t) => nod(t, s[j]) === 1)) shag(j + 1, [...vzyato, s[j]]);
  };
  shag(0, []);
  return best;
}

/** Наименьшая сумма k попарно взаимно простых составных чисел; ищем среди чисел ≤ L.
    Перебор полон, если найденная сумма ≤ L: у набора с суммой ≤ L каждое число ≤ L. */
function minSumma(k, L) {
  const s = [];
  for (let n = 4; n <= L; n += 1) if (sostavnoe(n)) s.push(n);
  let best = Infinity;
  const shag = (i, vzyato, sum) => {
    if (sum >= best) return;
    if (vzyato.length === k) {
      best = sum;
      return;
    }
    for (let j = i; j < s.length; j += 1)
      if (vzyato.every((t) => nod(t, s[j]) === 1)) shag(j + 1, [...vzyato, s[j]], sum + s[j]);
  };
  shag(0, [], 0);
  if (best > L) throw new Error('граница перебора мала');
  return best;
}

/** Произведение — точный квадрат: все показатели в разложении чётны. */
function kvadrat(arr) {
  const e = new Map();
  for (const t of arr) for (const [p, k] of razlozhit(t)) e.set(p, (e.get(p) ?? 0) + k);
  return [...e.values()].every((k) => k % 2 === 0);
}

/** Сочетания из arr по k. */
function* sochetaniya(arr, k, i = 0, tek = []) {
  if (tek.length === k) {
    yield tek;
    return;
  }
  for (let j = i; j <= arr.length - (k - tek.length); j += 1)
    yield* sochetaniya(arr, k, j + 1, [...tek, arr[j]]);
}

const KART = Array.from({ length: 30 }, (_, i) => i + 1);

/** Пары a < b с НОК 180: оба числа — делители 180, поэтому a, b ≤ 180. */
function paryNOK() {
  const res = [];
  for (let a = 1; a <= 180; a += 1)
    for (let b = a + 1; b <= 180; b += 1) if (nok(a, b) === 180) res.push([a, b]);
  return res;
}

const RESHATELI = {
  'm06-r': {
    proverka:
      'обход всех наборов различных делителей > 1 числа N (по возрастанию) с произведением N; N = 6^5 и N = 6^10',
    reshit() {
      const k5 = kolichestva(6 ** 5);
      return { а: k5.has(5), б: k5.has(6), в: Math.max(...kolichestva(6 ** 10)) };
    },
    primer: {
      а: (arr) => arr.length === 5 && nabor(arr, 6 ** 5),
      в: (arr, v) => arr.length === v && nabor(arr, 6 ** 10),
    },
  },

  'm06-z1': {
    proverka:
      'число делителей — прямым перебором; а) и б) все N < 200 и все нечётные N < 1000; в) N подряд от 1 до первого с 20 делителями',
    reshit() {
      let a = false;
      for (let n = 1; n < 200; n += 1) if (chisloDeliteley(n) === 15) a = true;
      let b = false;
      for (let n = 1; n < 1000; n += 2) if (chisloDeliteley(n) === 15) b = true;
      let v = 1;
      while (chisloDeliteley(v) !== 20) v += 1;
      return { а: a, б: b, в: v };
    },
    primer: {
      а: (n) => n < 200 && chisloDeliteley(n) === 15,
      в: (n, v) => n === v && chisloDeliteley(n) === 20,
    },
  },

  'm06-z2': {
    proverka: 'все пары a + b = 360, 1 ≤ a ≤ 359; НОД — алгоритмом Евклида',
    reshit() {
      const pary = Array.from({ length: 359 }, (_, i) => [i + 1, 359 - i]);
      return {
        а: pary.some(([a, b]) => nod(a, b) === 72),
        б: pary.some(([a, b]) => nod(a, b) === 80),
        в: Math.max(...pary.map(([a, b]) => nok(a, b))),
      };
    },
    primer: {
      а: ([a, b]) => a >= 1 && b >= 1 && a + b === 360 && nod(a, b) === 72,
      в: ([a, b], v) => a >= 1 && b >= 1 && a + b === 360 && nok(a, b) === v,
    },
  },

  'm06-z3': {
    proverka:
      'обход всех наборов попарно взаимно простых составных чисел: < 60, < 100; для суммы — среди чисел ≤ 250 (у набора с суммой ≤ 250 каждое число ≤ 250)',
    reshit() {
      return { а: maksSemeystvo(60) >= 4, б: maksSemeystvo(100) >= 5, в: minSumma(5, 250) };
    },
    primer: {
      а: (arr) => arr.length === 4 && arr.every((t) => t < 60 && sostavnoe(t)) && vzaimno(arr),
      в: (arr, v) =>
        arr.length === 5 &&
        arr.every(sostavnoe) &&
        vzaimno(arr) &&
        arr.reduce((s, t) => s + t, 0) === v,
    },
  },

  'm06-z4': {
    proverka:
      'а) все тройки из 21…30; б) все способы убрать 2 карточки; в) убираем 0, 1, 2, … карточек всеми способами до первого квадрата',
    reshit() {
      const a = [...sochetaniya(KART.slice(20), 3)].some(kvadrat);
      const ostavit = (ubrat) => KART.filter((t) => !ubrat.includes(t));
      const b = [...sochetaniya(KART, 2)].some((u) => kvadrat(ostavit(u)));
      let v = null;
      for (let k = 0; v === null; k += 1)
        for (const u of sochetaniya(KART, k))
          if (kvadrat(ostavit(u))) {
            v = 30 - k;
            break;
          }
      return { а: a, б: b, в: v };
    },
    primer: {
      а: (arr) =>
        arr.length === 3 &&
        new Set(arr).size === 3 &&
        arr.every((t) => t > 20 && t <= 30) &&
        kvadrat(arr),
      в: (arr, v) =>
        arr.length === v &&
        new Set(arr).size === v &&
        arr.every((t) => Number.isInteger(t) && t >= 1 && t <= 30) &&
        kvadrat(arr),
    },
  },

  'm06-z5': {
    proverka: 'все пары a < b ≤ 180 (оба интервала делят НОК = 180); НОК через НОД',
    reshit() {
      const p = paryNOK();
      return { а: p.some(([a, b]) => a + b === 56), б: p.some(([, b]) => b < 15), в: p.length };
    },
    primer: {
      а: ([a, b]) => a !== b && nok(a, b) === 180 && a + b === 56,
      // пример — варианты пар показателей (у a, у b) для каждого простого из решения;
      // собираем из них все упорядоченные пары и сверяем с перебором
      в: (pr, v) => {
        let pary = [[1, 1]];
        for (const [p, var_] of Object.entries(pr)) {
          pary = pary.flatMap(([a, b]) =>
            var_.map(([x, y]) => [a * Number(p) ** x, b * Number(p) ** y]),
          );
        }
        const raznye = pary.filter(([a, b]) => a < b);
        const vse = new Set(pary.map((t) => t.join()));
        return (
          vse.size === pary.length &&
          pary.every(([a, b]) => nok(a, b) === 180) &&
          raznye.length === v &&
          paryNOK().every(([a, b]) => vse.has(`${a},${b}`))
        );
      },
    },
  },
};

export default RESHATELI;
