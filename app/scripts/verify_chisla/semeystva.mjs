/* Решатели семейств генератора задания 19 (src/lib/zadanie20/semeystva.ts).

   Каждый решатель получает набор параметров и заново находит ответы
   пунктов а, б, в перебором по конечному пространству — независимо от
   формул, по которым семейство пишет решение. Числа из вопросов (k2 и
   т. п.) решатель вычисляет из параметров так же, как условие задачи;
   ответы — только перебором. В комментарии к каждому решателю — почему
   пространство перебора полное. primer[буква] проверяет пример из
   решения по всем условиям задачи. */

const nod = (a, b) => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
};
const sum = (xs) => xs.reduce((s, x) => s + x, 0);
const celye = (xs) => Array.isArray(xs) && xs.every((x) => Number.isInteger(x));
const razlichny = (xs) => new Set(xs).size === xs.length;

/** Все перестановки массива. */
function* perestanovki(xs) {
  if (xs.length <= 1) {
    yield xs.slice();
    return;
  }
  for (let i = 0; i < xs.length; i += 1) {
    const ost = [...xs.slice(0, i), ...xs.slice(i + 1)];
    for (const p of perestanovki(ost)) yield [xs[i], ...p];
  }
}

/* ── 1. olimpiada ─────────────────────────────────────────────────── */
/* Баллы участников — последовательность из n целых чисел от 0 до T.
   Динамика по участникам перебирает все такие последовательности:
   состояние — (сумма баллов, число участников выше порога); сумма
   ограничена P. */
function dostizhimo(n, T, P, porog) {
  let reach = Array.from({ length: P + 1 }, () => new Uint8Array(n + 1));
  reach[0][0] = 1;
  for (let i = 0; i < n; i += 1) {
    const nov = Array.from({ length: P + 1 }, () => new Uint8Array(n + 1));
    for (let s = 0; s <= P; s += 1)
      for (let c = 0; c <= i; c += 1) {
        if (!reach[s][c]) continue;
        for (let v = 0; v <= T && s + v <= P; v += 1) nov[s + v][c + (v >= porog ? 1 : 0)] = 1;
      }
    reach = nov;
  }
  return reach[P];
}

function proverkaOlimpiady(pr, p, porog, skolko) {
  return (
    celye(pr) &&
    pr.length === p.n &&
    pr.every((x) => x >= 0 && x <= p.T) &&
    sum(pr) === p.P &&
    pr.filter((x) => x >= porog).length === skolko
  );
}

/* ── 2. shary ─────────────────────────────────────────────────────── */
/* Набор шаров — подмножество {1..U}. Перебираем наибольший номер x и
   динамикой — все подмножества {1..x−1} (по числу элементов и сумме).
   Условия: среднее всех A, без наибольшего — B. */
function sharyVse(U, A, B) {
  const maxS = (U * (U + 1)) / 2;
  const reach = Array.from({ length: U + 1 }, () => new Uint8Array(maxS + 1));
  reach[0][0] = 1;
  const est = [];
  for (let x = 1; x <= U; x += 1) {
    for (let n = 2; n <= x; n += 1) {
      const s = (n - 1) * B;
      if (n * A - x === s && s <= maxS && reach[n - 1][s]) est.push({ n, x });
    }
    for (let c = x - 1; c >= 0; c -= 1)
      for (let s = maxS - x; s >= 0; s -= 1) if (reach[c][s]) reach[c + 1][s + x] = 1;
  }
  return est;
}

function proverkaSharov(pr, p, skolko) {
  if (!celye(pr) || pr.length !== skolko || skolko < 2 || !razlichny(pr)) return false;
  if (!pr.every((x) => x >= 1 && x <= p.U)) return false;
  const x = Math.max(...pr);
  return sum(pr) === skolko * p.A && sum(pr) - x === (skolko - 1) * p.B;
}

/* ── 11. busy ─────────────────────────────────────────────────────── */
/* Поворотом круга ставим бусину с числом M на место 0; дальше каждый
   шаг ±k — перебор всех 2^(n−1) последовательностей знаков, круг должен
   замкнуться (последнее и первое отличаются на k), числа натуральные. */
function busyKrugi(n, k, M, f) {
  const a = new Array(n);
  a[0] = M;
  const rec = (i) => {
    if (i === n) {
      if (Math.abs(a[n - 1] - a[0]) === k) f(a);
      return;
    }
    for (const z of [k, -k]) {
      a[i] = a[i - 1] + z;
      if (a[i] >= 1) rec(i + 1);
    }
  };
  rec(1);
}

function proverkaBus(pr, p, n) {
  return (
    celye(pr) &&
    pr.length === n &&
    pr.every((x) => x >= 1) &&
    pr.includes(p.M) &&
    pr.every((x, i) => Math.abs(x - pr[(i + 1) % n]) === p.k)
  );
}

/* ── 12. panno ────────────────────────────────────────────────────── */
/* Представления N суммой cnt квадратов натуральных чисел s1 ≥ s2 ≥ …:
   каждая сторона не больше √N — перебор конечный. */
function predstavimo(N, cnt, maks = Math.floor(Math.sqrt(N))) {
  if (cnt === 0) return N === 0;
  for (let s = Math.min(maks, Math.floor(Math.sqrt(N))); s >= 1; s -= 1)
    if (predstavimo(N - s * s, cnt - 1, s)) return true;
  return false;
}

const RESHATELI_SEMEYSTV = {
  olimpiada: {
    proverka: 'динамика по всем последовательностям баллов n участников (0..T) с суммой P',
    reshit(p) {
      const k2 = p.kb ?? Math.floor(p.P / p.B) + 1;
      const poB = dostizhimo(p.n, p.T, p.P, p.B);
      const poC = dostizhimo(p.n, p.T, p.P, p.C);
      let min = -1;
      for (let c = 0; c <= p.n && min < 0; c += 1) if (poC[c]) min = c;
      return { а: poB[p.k1] === 1, б: poB[k2] === 1, в: min };
    },
    primer: {
      а: (pr, _v, p) => proverkaOlimpiady(pr, p, p.B, p.k1),
      б: (pr, _v, p) => proverkaOlimpiady(pr, p, p.B, p.kb),
      в: (pr, v, p) => proverkaOlimpiady(pr, p, p.C, v),
    },
  },

  shary: {
    proverka: 'наибольший номер x ≤ U и динамика по всем подмножествам {1..x−1}',
    reshit(p) {
      const est = sharyVse(p.U, p.A, p.B);
      const poN = est.some((e) => e.n === p.k1);
      const poX = est.some((e) => e.x === p.X);
      // va = 1: а) про наибольший номер X, б) про число шаров k1
      return {
        а: p.va === 1 ? poX : poN,
        б: p.va === 1 ? poN : poX,
        в: Math.max(...est.map((e) => e.n)),
      };
    },
    primer: {
      а: (pr, _v, p) => proverkaSharov(pr, p, p.k1),
      б: (pr, _v, p) => proverkaSharov(pr, p, p.k1),
      в: (pr, v, p) => proverkaSharov(pr, p, v),
    },
  },

  tir: {
    proverka: 'перебор числа выстрелов n и попаданий w ≤ n',
    reshit(p) {
      const ok = (n, w) => w >= 0 && w <= n && p.q1 * w > p.p1 * n && p.q2 * w < p.p2 * n;
      let a = false;
      for (let w = 0; w <= p.N1; w += 1) if (ok(p.N1, w)) a = true;
      // б) w/n > p1/q1 ⇒ n < W2·q1/p1 — выстрелов конечное число
      let b = false;
      for (let n = p.W2; n * p.p1 < p.W2 * p.q1; n += 1) if (ok(n, p.W2)) b = true;
      // в) перебор n по возрастанию: первое найденное — наименьшее
      let v = -1;
      for (let n = 1; n <= 100000 && v < 0; n += 1)
        for (let w = 0; w <= n; w += 1)
          if (ok(n, w)) {
            v = n;
            break;
          }
      return { а: a, б: b, в: v };
    },
    primer: {
      а: (pr, _v, p) =>
        pr.n === p.N1 &&
        Number.isInteger(pr.w) &&
        pr.w >= 0 &&
        pr.w <= pr.n &&
        p.q1 * pr.w > p.p1 * pr.n &&
        p.q2 * pr.w < p.p2 * pr.n,
      б: (pr, _v, p) =>
        pr.w === p.W2 &&
        Number.isInteger(pr.n) &&
        pr.n >= 1 &&
        pr.w <= pr.n &&
        p.q1 * pr.w > p.p1 * pr.n &&
        p.q2 * pr.w < p.p2 * pr.n,
      в: (pr, v, p) =>
        pr.n === v &&
        Number.isInteger(pr.w) &&
        pr.w >= 0 &&
        pr.w <= pr.n &&
        p.q1 * pr.w > p.p1 * pr.n &&
        p.q2 * pr.w < p.p2 * pr.n,
    },
  },

  marki: {
    proverka: 'перебор числа дорогих марок y ≤ S/b, число дешёвых определяется стоимостью',
    reshit(p) {
      const vsego = new Set();
      for (let y = 1; y * p.b < p.S; y += 1) {
        const ost = p.S - p.b * y;
        if (ost % p.a === 0 && ost / p.a >= 1) vsego.add(ost / p.a + y);
      }
      return { а: vsego.has(p.K1), б: vsego.has(p.K2), в: Math.max(...vsego) };
    },
    primer: {
      а: (pr, _v, p) =>
        Number.isInteger(pr.x) &&
        Number.isInteger(pr.y) &&
        pr.x >= 1 &&
        pr.y >= 1 &&
        p.a * pr.x + p.b * pr.y === p.S &&
        pr.x + pr.y === p.K1,
      б: (pr, _v, p) =>
        Number.isInteger(pr.x) &&
        Number.isInteger(pr.y) &&
        pr.x >= 1 &&
        pr.y >= 1 &&
        p.a * pr.x + p.b * pr.y === p.S &&
        pr.x + pr.y === p.K2,
      в: (pr, v, p) =>
        Number.isInteger(pr.x) &&
        Number.isInteger(pr.y) &&
        pr.x >= 1 &&
        pr.y >= 1 &&
        p.a * pr.x + p.b * pr.y === p.S &&
        pr.x + pr.y === v,
    },
  },

  kartochki: {
    proverka: 'все k! перестановок карточек 1..k',
    reshit(p) {
      const cifry = Array.from({ length: p.k }, (_, i) => i + 1);
      const c = p.c ?? 1;
      const E = p.E ?? 9;
      let a = false;
      let b = false;
      let v = -1;
      for (const per of perestanovki(cifry)) {
        const N = Number(per.join(''));
        if (per[0] === c && N % p.D === 0) a = true;
        if (N % E === 0) b = true;
        if (N % p.D === 0 && N > v) v = N;
      }
      return { а: a, б: b, в: v };
    },
    primer: {
      а: (pr, _v, p) => {
        const s = String(pr);
        return (
          s.length === p.k &&
          [...s].sort().join('') === Array.from({ length: p.k }, (_, i) => i + 1).join('') &&
          s[0] === '1' &&
          pr % p.D === 0
        );
      },
      б: (pr, _v, p) => {
        const s = String(pr);
        return (
          s.length === p.k &&
          [...s].sort().join('') === Array.from({ length: p.k }, (_, i) => i + 1).join('') &&
          pr % (p.E ?? 9) === 0
        );
      },
      в: (pr, v, p) => {
        const s = String(pr);
        return (
          pr === v &&
          s.length === p.k &&
          [...s].sort().join('') === Array.from({ length: p.k }, (_, i) => i + 1).join('') &&
          pr % p.D === 0
        );
      },
    },
  },

  lenty: {
    proverka: 'все пары делителей L (обе длины делят НОК)',
    reshit(p) {
      const del = [];
      for (let d = 1; d <= p.L; d += 1) if (p.L % d === 0) del.push(d);
      const pary = [];
      for (const a of del)
        for (const b of del)
          if (nod(a, b) === p.g && (a * b) / nod(a, b) === p.L) pary.push([a, b]);
      return {
        а: pary.some(([a]) => a === p.Y1),
        б: pary.some(([a]) => a === p.Y2),
        в: Math.min(...pary.map(([a, b]) => a + b)),
      };
    },
    primer: {
      а: ([a, b], _v, p) =>
        nod(a, b) === p.g && (a * b) / nod(a, b) === p.L && (a === p.Y1 || b === p.Y1),
      б: ([a, b], _v, p) =>
        nod(a, b) === p.g && (a * b) / nod(a, b) === p.L && (a === p.Y2 || b === p.Y2),
      в: ([a, b], v, p) => nod(a, b) === p.g && (a * b) / nod(a, b) === p.L && a + b === v,
    },
  },

  gryadki: {
    proverka: 'все разбиения S на различные натуральные слагаемые',
    reshit(p) {
      const vse = new Set();
      const nechet = new Set();
      const chet = new Set();
      const rec = (ost, min, cnt, vseNechet, vseChet) => {
        if (ost === 0) {
          vse.add(cnt);
          if (vseNechet) nechet.add(cnt);
          if (vseChet) chet.add(cnt);
          return;
        }
        for (let x = min; x <= ost; x += 1)
          rec(ost - x, x + 1, cnt + 1, vseNechet && x % 2 === 1, vseChet && x % 2 === 0);
      };
      rec(p.S, 1, 0, true, true);
      // va = 1: в а) на каждой грядке чётное число саженцев
      return {
        а: (p.va === 1 ? chet : vse).has(p.k1),
        б: vse.has(p.k2),
        в: Math.max(...nechet),
      };
    },
    primer: {
      а: (pr, _v, p) =>
        celye(pr) &&
        pr.length === p.k1 &&
        razlichny(pr) &&
        pr.every((x) => x >= 1) &&
        sum(pr) === p.S,
      б: (pr, _v, p) =>
        celye(pr) &&
        pr.length === p.k2 &&
        razlichny(pr) &&
        pr.every((x) => x >= 1) &&
        sum(pr) === p.S,
      в: (pr, v, p) =>
        celye(pr) &&
        pr.length === v &&
        razlichny(pr) &&
        pr.every((x) => x >= 1 && x % 2 === 1) &&
        sum(pr) === p.S,
    },
  },

  vozhatye: {
    proverka: 'перебор n от 1 до R = B − AC (при n + C > R доля строго между A и A + 1)',
    reshit(p) {
      const R = p.B - p.A * p.C;
      const dolya = new Map();
      for (let n = 1; n <= R; n += 1) {
        if ((p.A * n + p.B) % (n + p.C) === 0) dolya.set(n, (p.A * n + p.B) / (n + p.C));
      }
      const zn = [...dolya.values()];
      return { а: zn.includes(p.V1), б: zn.includes(p.V2), в: dolya.size };
    },
    primer: {
      а: (n, _v, p) => Number.isInteger(n) && n >= 1 && p.A * n + p.B === p.V1 * (n + p.C),
      б: (n, _v, p) => Number.isInteger(n) && n >= 1 && p.A * n + p.B === p.V2 * (n + p.C),
      в: (ns, v, p) =>
        celye(ns) &&
        ns.length === v &&
        razlichny(ns) &&
        ns.every((n) => n >= 1 && (p.A * n + p.B) % (n + p.C) === 0),
    },
  },

  ryukzak: {
    proverka: 'перебор банок x ≤ M/a и пакетов x ≤ y ≤ 2x',
    reshit(p) {
      const X2 = p.xb ?? Math.floor(p.M / (p.a + p.b)) + 1;
      let a = false;
      let b = false;
      let v = 0;
      for (let x = 1; x * p.a <= p.M; x += 1)
        for (let y = x; y <= 2 * x; y += 1) {
          if (p.a * x + p.b * y > p.M) continue;
          // va = 1: в а) спрашивается число пакетов, иначе — всех предметов
          if ((p.va === 1 ? y : x + y) === p.k1) a = true;
          if (x === X2) b = true;
          v = Math.max(v, x + y);
        }
      return { а: a, б: b, в: v };
    },
    primer: {
      а: (pr, _v, p) =>
        pr.x >= 1 &&
        pr.x <= pr.y &&
        pr.y <= 2 * pr.x &&
        p.a * pr.x + p.b * pr.y <= p.M &&
        pr.x + pr.y === p.k1,
      б: (pr, _v, p) =>
        pr.x === p.xb && pr.x <= pr.y && pr.y <= 2 * pr.x && p.a * pr.x + p.b * pr.y <= p.M,
      в: (pr, v, p) =>
        pr.x >= 1 &&
        pr.x <= pr.y &&
        pr.y <= 2 * pr.x &&
        p.a * pr.x + p.b * pr.y <= p.M &&
        pr.x + pr.y === v,
    },
  },

  kod: {
    proverka: 'все трёхзначные числа 100..999',
    reshit(p) {
      const cifry = (n) => [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];
      const kody = [];
      for (let n = 100; n <= 999; n += 1) {
        const d = cifry(n);
        if (d[0] * d[1] * d[2] === p.P) kody.push(sum(d));
      }
      return { а: kody.includes(p.s1), б: kody.includes(p.s2), в: kody.length };
    },
    primer: {
      а: (n, _v, p) => {
        const d = [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];
        return n >= 100 && n <= 999 && d[0] * d[1] * d[2] === p.P && sum(d) === p.s1;
      },
      б: (n, _v, p) => {
        const d = [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];
        return n >= 100 && n <= 999 && d[0] * d[1] * d[2] === p.P && sum(d) === p.s2;
      },
      в: (ns, v, p) =>
        celye(ns) &&
        ns.length === v &&
        razlichny(ns) &&
        ns.every(
          (n) =>
            n >= 100 &&
            n <= 999 &&
            Math.floor(n / 100) * (Math.floor(n / 10) % 10) * (n % 10) === p.P,
        ),
    },
  },

  busy: {
    proverka: 'бусина с M на месте 0 и все 2^(n−1) последовательностей шагов ±k',
    reshit(p) {
      const S1 = p.S ?? (p.n1 * (2 * p.M - p.k)) / 2;
      let a = false;
      busyKrugi(p.n1, p.k, p.M, (x) => {
        if (sum(x) === S1) a = true;
      });
      let b = false;
      busyKrugi(p.n2, p.k, p.M, () => {
        b = true;
      });
      let v = Infinity;
      busyKrugi(p.n3, p.k, p.M, (x) => {
        v = Math.min(v, sum(x));
      });
      return { а: a, б: b, в: v };
    },
    primer: {
      а: (pr, _v, p) =>
        proverkaBus(pr, p, p.n1) && sum(pr) === (p.S ?? (p.n1 * (2 * p.M - p.k)) / 2),
      б: (pr, _v, p) => proverkaBus(pr, p, p.n2),
      в: (pr, v, p) => proverkaBus(pr, p, p.n3) && sum(pr) === v,
    },
  },

  panno: {
    proverka: 'перебор сторон s1 ≥ s2 ≥ … ≥ 1, каждая не больше √N',
    reshit(p) {
      let v = 1;
      while (!predstavimo(p.N3, v)) v += 1;
      // va = 1: в а) спрашивается про два панно
      return { а: predstavimo(p.N1, p.va === 1 ? 2 : 3), б: predstavimo(p.N2, 3), в: v };
    },
    primer: {
      а: (pr, _v, p) =>
        celye(pr) &&
        pr.length === 3 &&
        pr.every((s) => s >= 1) &&
        sum(pr.map((s) => s * s)) === p.N1,
      б: (pr, _v, p) =>
        celye(pr) &&
        pr.length === 3 &&
        pr.every((s) => s >= 1) &&
        sum(pr.map((s) => s * s)) === p.N2,
      в: (pr, v, p) =>
        celye(pr) &&
        pr.length === v &&
        pr.every((s) => s >= 1) &&
        sum(pr.map((s) => s * s)) === p.N3,
    },
  },
};

export default RESHATELI_SEMEYSTV;
