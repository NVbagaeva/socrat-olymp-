/**
 * Задание 8 ОГЭ: случайные задачи для тренажёра.
 *
 * По каждому типу — генератор параметров «как в задачнике»: те же виды
 * выражений и те же размеры чисел. Числа подбираются так, чтобы корни
 * сокращались (множители под точный квадрат, сопряжённые пары), а ответ
 * был целым или конечной десятичной дробью не длиннее двух знаков и не
 * больше 5000 — такой ответ считается без калькулятора. Неудачный
 * набор просто отбрасывается и тянется заново: зерно то же — задача та же.
 */

import { sluchay, type Sluchay } from '@/lib/oge/chisla';
import * as Q from './drob';
import { TIPY, type TipId } from './tipy';
import { reshit, type FormaStepeni, type Parametry, type Zadacha } from './zadachi';

const KVADRATY = [4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144];
const kvadrat = (n: number) => Number.isInteger(Math.sqrt(n));
/** Числа без квадратов — под корнем остаются «некрасивыми». */
const BEZ_KVADRATOV = [2, 3, 5, 6, 7, 10, 11, 13, 14, 15, 17, 19, 21, 22, 23];
const nod = (a: number, b: number): number => (b === 0 ? a : nod(b, a % b));

/** Ответ годится для бланка и счёта в уме. */
export function goden(q: Q.Drob): boolean {
  return q.p > 0n && Q.konechnaya(q) && Q.znakov(q) <= 2 && Q.sravnit(q, Q.drob(5000)) <= 0;
}

/** Смешанное число в записи значения: «2 4/13», «4/13». */
const smesh = (chisl: number, znam: number) => {
  const c = Math.floor(chisl / znam);
  const o = chisl % znam;
  return c === 0 ? `${o}/${znam}` : `${c} ${o}/${znam}`;
};

type Gen = (r: Sluchay) => Parametry | null;

/** Значение буквы, которая войдёт в ответ в степени e: чем выше степень, тем меньше число. */
const znach = (r: Sluchay, e: number) => `${r.ot(2, e <= 1 ? 15 : e === 2 ? 10 : e === 3 ? 6 : 4)}`;

/** Два разных значения для двух букв. */
function dvaZnacheniya(r: Sluchay, e1: number, e2: number): [string, string] | null {
  const x = znach(r, e1);
  const y = znach(r, e2);
  return x === y ? null : [x, y];
}

const korenDrobi: Gen = (r) => {
  if (r.ot(1, 10) <= 6) {
    const b = r.iz(['a', 'a', 'a', 'b', 'x', 'y', 'p', 'q']);
    const k = r.iz(KVADRATY);
    const E = r.iz([1, 2, 2, 3, -1, -2]);
    const n = r.ot(2, 16);
    const m = n + 2 * E;
    if (m < 2) return null;
    const vZnam = E > 0 && r.ot(1, 4) === 1;
    return {
      tip: 'koren-drobi',
      k,
      vZnam,
      chisl: [b, m],
      znam: [b, n],
      pri: { [b]: znach(r, Math.abs(E)) },
    };
  }
  const m = 2 * r.ot(1, 4);
  const n = 2 * r.ot(1, 3);
  const v = dvaZnacheniya(r, m / 2, n / 2);
  if (v === null) return null;
  return {
    tip: 'koren-drobi',
    k: r.iz(KVADRATY),
    chisl: ['x', m],
    znam: ['y', n],
    pri: { x: v[0], y: v[1] },
  };
};

const korenOdnochlena: Gen = (r) => {
  const vid = r.ot(1, 3);
  const c =
    vid === 1
      ? `1/${r.iz([4, 9, 16, 25, 36, 49, 64, 81, 100])}`
      : vid === 2
        ? `${r.iz([4, 9, 16, 25, 36, 49, 64, 81])}`
        : r.iz(['0.01', '0.04', '0.09', '0.16', '0.25', '0.36', '0.49', '0.64', '0.81']);
  const bukvy = r.iz([
    ['x', 'y'],
    ['a', 'b'],
    ['p', 'q'],
    ['c', 'd'],
  ] as const);
  const m = 2 * r.ot(1, 4);
  const n = 2 * r.ot(1, 4);
  const v = dvaZnacheniya(r, m / 2, n / 2);
  if (v === null || m + n > 12) return null;
  return {
    tip: 'koren-odnochlena',
    c,
    bukvy,
    e: [m, n],
    pri: { [bukvy[0]]: v[0], [bukvy[1]]: v[1] },
  };
};

const minusPodKornem: Gen = (r) => {
  const oba = r.ot(1, 2) === 1;
  let chleny: [[boolean, number], [boolean, number]];
  if (oba) {
    const k1 = r.ot(2, 8);
    const k2 = r.ot(1, 8);
    if ((k1 + k2) % 2 !== 0) return null;
    chleny = [
      [true, k1],
      [true, k2],
    ];
  } else {
    const km = 2 * r.ot(1, 4);
    const kp = 2 * r.ot(1, 4);
    chleny =
      r.ot(1, 2) === 1
        ? [
            [true, km],
            [false, kp],
          ]
        : [
            [false, kp],
            [true, km],
          ];
  }
  return {
    tip: 'minus-pod-kornem',
    chleny,
    tochka: r.ot(1, 2) === 1,
    b: 'a',
    pri: { a: znach(r, (chleny[0][1] + chleny[1][1]) / 2) },
  };
};

const polnyyKvadrat: Gen = (r) => {
  const vid = r.ot(1, 3);
  const k = r.ot(2, 9);
  if (vid === 3) {
    const znak = r.iz([1, -1] as const);
    const a = r.ot(1, 12);
    const b = r.iz([-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    if (a + znak * k * b === 0) return null;
    return { tip: 'polnyy-kvadrat', p: 1, q: r.ot(2, 6), znak, pri: { a: `${a}`, b: `${b}` } };
  }
  const d = r.iz([3, 5, 7, 11, 13]);
  const t = r.ot(1, d - 1);
  const S = r.ot(2, 9);
  /* Свободная буква — дробь t/d, вторая — смешанное число: сумма целая. */
  const ostatok = S * d - k * t;
  if (ostatok <= 0 || ostatok % d === 0) return null;
  return vid === 1
    ? { tip: 'polnyy-kvadrat', p: 1, q: k, znak: 1, pri: { a: smesh(ostatok, d), b: `${t}/${d}` } }
    : { tip: 'polnyy-kvadrat', p: k, q: 1, znak: 1, pri: { a: `${t}/${d}`, b: smesh(ostatok, d) } };
};

const drobKorney: Gen = (r) => {
  if (r.ot(1, 2) === 1) {
    const k3 = r.ot(2, 25);
    const k1 = r.ot(2, 50);
    const k2 = r.ot(2, 50);
    if ((k1 * k2) % k3 !== 0 || (k1 * k2) / k3 > 100 || k1 === k3 || k2 === k3) return null;
    const bukvy = r.iz([
      ['x', 'y'],
      ['a', 'b'],
    ] as const);
    const x = r.ot(2, 20);
    const y = r.ot(2, 20);
    if (x === y || kvadrat(x * y)) return null;
    return {
      tip: 'drob-korney',
      forma: 'koef',
      k: [k1, k2, k3],
      bukvy,
      pri: { [bukvy[0]]: `${x}`, [bukvy[1]]: `${y}` },
    };
  }
  const k1 = r.iz([4, 9, 16, 25, 36, 49]);
  const k2 = r.iz([4, 9, 16, 25, 36, 49]);
  const Ea = r.ot(0, 2);
  const Eb = r.ot(0, 2);
  if (Ea + Eb === 0) return null;
  const e2 = r.ot(1, 7);
  const e3 = r.ot(1, 8);
  return {
    tip: 'drob-korney',
    forma: 'stepeni',
    k: [k1, k2],
    e: [e2 + 2 * Ea, e3 + 2 * Eb, e2, e3],
    pri: { a: znach(r, Ea), b: znach(r, Eb) },
  };
};

/**
 * Три числа, произведение которых — точный квадрат: A·B·s₁², A·C·s₂²,
 * B·C·s₃² (A, B, C попарно взаимно просты и без квадратов).
 */
function troyka(r: Sluchay, ot: number, doo: number): [number, number, number] | null {
  const A = r.iz([2, 3, 5, 7, 11]);
  const B = r.iz([2, 3, 5, 7, 11, 13]);
  const C = r.iz([1, 1, 2, 3, 5, 7]);
  if (nod(A, B) !== 1 || nod(A, C) !== 1 || nod(B, C) !== 1) return null;
  const s = () => r.iz([1, 1, 1, 2, 3]);
  const t: [number, number, number] = [A * B * s() ** 2, A * C * s() ** 2, B * C * s() ** 2];
  if (t.some((x) => x < ot || x > doo || kvadrat(x))) return null;
  if (new Set(t).size < 3) return null;
  return t;
}

const proizvedenieKorney: Gen = (r) => {
  const forma = r.iz(['chastnoe', 'proizv-pod', 'tri-pod', 'drob', 'dva'] as const);
  switch (forma) {
    case 'chastnoe': {
      const q = r.ot(2, 30);
      const s = r.ot(2, 6);
      if (kvadrat(q) || q * s * s > 300) return null;
      return { tip: 'proizvedenie-korney', forma, chisla: [`${q * s * s}`, `${q}`] };
    }
    case 'proizv-pod':
    case 'tri-pod': {
      const t = troyka(r, forma === 'tri-pod' ? 10 : 2, forma === 'tri-pod' ? 150 : 60);
      if (t === null) return null;
      const [a, b, c] = r.peremeshat(t);
      if (forma === 'proizv-pod' && kvadrat(a! * b!)) return null;
      return { tip: 'proizvedenie-korney', forma, chisla: [`${a}`, `${b}`, `${c}`] };
    }
    case 'drob': {
      const t = troyka(r, 2, 80);
      if (t === null) return null;
      const [a, b, c] = r.peremeshat(t);
      if ((a! * b!) % c! !== 0 || !kvadrat((a! * b!) / c!)) return null;
      return { tip: 'proizvedenie-korney', forma, chisla: [`${a}`, `${b}`, `${c}`] };
    }
    case 'dva': {
      const D = r.ot(2, 99);
      const n = r.ot(5, 90);
      if (D % 10 === 0 || (D * n) % 10 !== 0 || !kvadrat((D * n) / 10)) return null;
      const R = Math.sqrt((D * n) / 10);
      if (R < 3 || R > 20 || kvadrat(n)) return null;
      return {
        tip: 'proizvedenie-korney',
        forma,
        chisla: [`${Math.floor(D / 10)}.${D % 10}`, `${n}`],
      };
    }
  }
};

const mnozhiteli: Gen = (r) => {
  if (r.ot(1, 2) === 1) {
    const a = r.iz([2, 3, 5, 7, 11, 13, 17, 19]);
    const b = r.iz([2, 3, 5, 6, 7, 10, 11, 13]);
    if (nod(a, b) !== 1 || a * b > 60) return null;
    return {
      tip: 'mnozhiteli',
      forma: 'tri',
      k: [r.ot(2, 10), r.ot(2, 10)],
      chisla: [a, b, a * b],
    };
  }
  const osn = r.iz([2, 3, 5, 6, 7]);
  const t = r.ot(1, 5);
  const u = r.ot(1, 3);
  if (t === u) return null;
  const S = osn * t * u;
  const del = r.ot(2, 12);
  const chi = r.ot(1, del - 1);
  if (S % del !== 0 || nod(chi, del) !== 1) return null;
  return {
    tip: 'mnozhiteli',
    forma: 'drob',
    drob: [chi, del],
    chisla: [osn * t * t, osn * u * u],
  };
};

const korenIzStepeni: Gen = (r) => {
  const forma = r.iz(['stepen', 'stepen', 'proizv', 'dva-kornya'] as const);
  if (forma === 'stepen') {
    if (r.ot(1, 2) === 1) {
      return { tip: 'koren-iz-stepeni', forma, mnozh: [[r.ot(2, 12), 2 * r.ot(1, 4)]] };
    }
    return {
      tip: 'koren-iz-stepeni',
      forma,
      mnozh: [[r.iz([4, 9, 16, 25, 36, 49, 64]), r.iz([3, 5, 7])]],
    };
  }
  if (forma === 'proizv') {
    if (r.ot(1, 2) === 1) {
      const c = r.iz([4, 9, 16, 25, 36, 49, 64, 81, 100]);
      const n = r.ot(2, 9);
      if (n * n === c) return null;
      return {
        tip: 'koren-iz-stepeni',
        forma,
        mnozh: [
          [c, 1],
          [n, 2 * r.ot(1, 4)],
        ],
      };
    }
    const [x, y, z] = r.peremeshat([2, 3, 5, 7, 11, 13, 17, 19]);
    return {
      tip: 'koren-iz-stepeni',
      forma,
      mnozh: [
        [x!, 2 * r.ot(1, 3)],
        [y!, 2 * r.ot(1, 2)],
        [z!, 2],
      ],
    };
  }
  const p = r.iz(BEZ_KVADRATOV.slice(0, 11));
  const n1 = r.ot(2, 9);
  const n2 = r.ot(2, 9);
  if (n1 === n2 || n1 === p || n2 === p) return null;
  return {
    tip: 'koren-iz-stepeni',
    forma,
    p,
    mnozh: [
      [n1, 2 * r.ot(1, 2)],
      [n2, 2 * r.ot(1, 3)],
    ],
  };
};

const skobkaNaKoren: Gen = (r) => {
  const q = r.iz([2, 3, 5, 6, 7, 10, 11, 13, 14, 15]);
  const t = r.ot(2, 4);
  if (q * t * t > 80) return null;
  return { tip: 'skobka-na-koren', p: q * t * t, q, znak: r.ot(1, 4) === 1 ? 1 : -1 };
};

const kvadratKornya: Gen = (r) => {
  const forma = r.iz(['drob', 'obr', 'minus', 'plus'] as const);
  const a = r.iz(BEZ_KVADRATOV.slice(0, 11));
  const k = r.ot(2, 9);
  switch (forma) {
    case 'drob': {
      const n = r.ot(10, 200);
      const q = Q.drob(k * k * a, n);
      if (n === k * k * a || !Q.konechnaya(q) || Q.znakov(q) > 2) return null;
      return { tip: 'kvadrat-kornya', forma, k, p: a, n };
    }
    case 'obr':
      return { tip: 'kvadrat-kornya', forma, k, p: a, n: k * k * a * r.ot(2, 9) };
    case 'minus': {
      const q = r.iz(BEZ_KVADRATOV.slice(0, 7));
      if (q === a) return null;
      return { tip: 'kvadrat-kornya', forma, p: a, q, r: r.ot(1, a * q - 1) };
    }
    case 'plus': {
      const n = r.iz(KVADRATY);
      const d10 = r.ot(1, 3) === 1 ? r.ot(1, 99) : n;
      if (d10 % 10 === 0) return null;
      return { tip: 'kvadrat-kornya', forma, n, d: `${Math.floor(d10 / 10)}.${d10 % 10}` };
    }
  }
};

const raznostKvadratov: Gen = (r) => {
  if (r.ot(1, 2) === 1) {
    const q = r.ot(2, 7);
    const p = q * q + r.ot(1, 30);
    if (kvadrat(p)) return null;
    return { tip: 'raznost-kvadratov', p, q, koren: false };
  }
  const p = r.ot(3, 60);
  const q = r.ot(2, p - 1);
  if (kvadrat(p) || kvadrat(q)) return null;
  return { tip: 'raznost-kvadratov', p, q, koren: true };
};

const kvadratDvuchlena: Gen = (r) => {
  const forma = r.iz(['minus', 'plus', 'summa'] as const);
  if (forma === 'summa') {
    const b = r.ot(2, 15);
    if (kvadrat(b)) return null;
    return { tip: 'kvadrat-dvuchlena', forma, a: r.ot(2, 6), b };
  }
  const p = r.ot(2, 50);
  if (kvadrat(p)) return null;
  return { tip: 'kvadrat-dvuchlena', forma, p, q: r.ot(2, 9) };
};

const korenIzKvadrata: Gen = (r) => {
  if (r.ot(1, 3) === 1) return { tip: 'koren-iz-kvadrata', forma: 'chislo', n: r.ot(2, 40) };
  const c = r.iz([2, 3, 5, 6, 7]);
  const k = r.ot(2, 7);
  const m = Math.floor(Math.sqrt(k * k * c)) + r.ot(1, 2);
  if (m * m <= k * k * c) return null;
  return { tip: 'koren-iz-kvadrata', forma: 'koren', k, c, m };
};

const sopryazhennye: Gen = (r) => {
  const a = r.ot(2, 9);
  const d = r.iz([1, 1, 2, 4, 5]);
  if (r.ot(1, 2) === 1) {
    const b = a * a - d;
    if (b < 2 || kvadrat(b)) return null;
    return { tip: 'sopryazhennye', forma: 'plus', a, b };
  }
  const b = a * a + d;
  if (kvadrat(b)) return null;
  return { tip: 'sopryazhennye', forma: 'minus', a, b };
};

/** Показатели формы FormaStepeni с итоговым показателем E. */
function pokazateli(r: Sluchay, forma: FormaStepeni, E: number): number[] | null {
  const minus = () => r.ot(1, 10) <= 3;
  switch (forma) {
    case 'drob':
    case 'delenie': {
      const m = r.ot(4, 25);
      const n = minus() ? -r.ot(2, 15) : r.ot(3, 20);
      const k = m + n - E;
      return k >= 2 ? [m, n, k] : null;
    }
    case 'stepen-drob': {
      const m = minus() ? -r.ot(2, 6) : r.ot(2, 9);
      const n = r.ot(2, 7) * (minus() ? -1 : 1);
      const k = m * n - E;
      return k !== 0 && k !== 1 ? [m, n, k] : null;
    }
    case 'umn': {
      const n = r.ot(2, 9);
      const k = minus() ? -r.ot(2, 6) : r.ot(2, 7);
      const m = E - n * k;
      return m !== 0 && m !== 1 ? [m, n, k] : null;
    }
    case 'stepen-delenie': {
      const m = r.ot(2, 7);
      const n = -r.ot(2, 9);
      const k = m * n - E;
      return k !== 0 && k !== 1 ? [m, n, k] : null;
    }
    case 'tri': {
      const m = r.ot(2, 9);
      const n = r.ot(2, 9);
      const k = r.ot(2, 15);
      const l = m * n + k - E;
      return l >= 2 ? [m, n, k, l] : null;
    }
    case 'dve-drobi': {
      const a = -r.ot(5, 20);
      const b = -a - E;
      return b >= 2 ? [a, b] : null;
    }
    case 'skobki': {
      const a = r.ot(2, 5);
      const b = r.ot(2, 9);
      const c = r.ot(3, 9);
      const d = r.ot(2, 9);
      const ch = (a + b) * c - E;
      return ch % (1 + d) === 0 && ch / (1 + d) >= 2 ? [a, b, c, d, ch / (1 + d)] : null;
    }
  }
}

const stepenBukvy: Gen = (r) => {
  const forma = r.iz(['drob', 'delenie', 'stepen-drob', 'umn', 'stepen-delenie', 'tri'] as const);
  const b = r.iz(['a', 'a', 'a', 'b', 'c', 'd', 'm', 'n', 'p', 'q', 'x', 'y', 'z']);
  const E = r.iz([-2, -1, 1, 2, 2, 3, 3, 4, 5]);
  const a = E < 0 ? r.iz([2, 4, 5, 8, 10]) : E === 1 ? r.ot(2, 20) : Number(znach(r, E));
  const e = pokazateli(r, forma, E);
  if (e === null) return null;
  return {
    tip: 'stepen-bukvy',
    forma,
    b,
    e,
    tochka: forma === 'umn' || forma === 'tri' ? r.ot(1, 2) === 1 : true,
    pri: { [b]: `${a}` },
  };
};

/** Разложить n = x·y, x, y ≥ 2. */
function mnozhiteliChisla(r: Sluchay, n: number): [number, number] | null {
  const pary: [number, number][] = [];
  for (let x = 2; x * 2 <= n; x += 1) if (n % x === 0 && n / x >= 2) pary.push([x, n / x]);
  return pary.length === 0 ? null : r.iz(pary);
}

const stepenDvuhBukv: Gen = (r) => {
  const l = r.ot(10, 24);
  if (r.ot(1, 5) <= 2) {
    /* b = √k: буква b сокращается целиком, как в задачнике. */
    const Ex = r.ot(1, 4);
    const nk = mnozhiteliChisla(r, l);
    if (nk === null) return null;
    return {
      tip: 'stepen-dvuh-bukv',
      forma: 'a(b)',
      bukvy: ['a', 'b'],
      e: [l + Ex, nk[0], nk[1], l],
      tochka: true,
      pri: { a: `${r.ot(2, 7)}`, b: `sqrt(${r.iz([2, 3, 5, 6, 7])})` },
    };
  }
  const bukvy = r.iz([
    ['a', 'b'],
    ['m', 'n'],
    ['x', 'y'],
    ['p', 'q'],
    ['c', 'd'],
    ['z', 't'],
  ] as const);
  const Ex = r.ot(-2, 4);
  const Ey = r.ot(-3, 3);
  if (Ex === 0 && Ey === 0) return null;
  const v = dvaZnacheniya(r, Math.abs(Ex), Math.abs(Ey));
  if (v === null) return null;
  const forma = r.iz(['a(b)', '(a)b'] as const);
  let e: [number, number, number, number];
  if (forma === 'a(b)') {
    const nk = mnozhiteliChisla(r, l + Ey);
    if (nk === null) return null;
    e = [l + Ex, nk[0], nk[1], l];
  } else {
    const mn = mnozhiteliChisla(r, l + Ex);
    if (mn === null) return null;
    e = [mn[0], mn[1], l + Ey, l];
  }
  return {
    tip: 'stepen-dvuh-bukv',
    forma,
    bukvy,
    e,
    tochka: r.ot(1, 3) === 1,
    pri: { [bukvy[0]]: v[0], [bukvy[1]]: v[1] },
  };
};

const odnoOsnovanie: Gen = (r) => {
  const forma = r.iz(['umn', 'stepen-drob', 'dve-drobi', 'drob', 'skobki'] as const);
  const n = r.iz([2, 3, 5, 6, 7, 10, 11, 12, 13]);
  const E = r.iz([-2, -1, 1, 2, 2, 3, 3, 4]);
  if (E < 0 && ![2, 5, 10].includes(n)) return null;
  const e = pokazateli(r, forma, E);
  return e === null ? null : { tip: 'odno-osnovanie', forma, n, e };
};

const STEPENI: readonly (readonly [number, number, number])[] = (() => {
  const s: [number, number, number][] = [];
  for (const g of [2, 3, 5]) {
    for (let i = 1; g ** i <= 128; i += 1) s.push([g ** i, g, i]);
  }
  return s;
})();

const obshcheeOsnovanie: Gen = (r) => {
  const [p, g, i] = r.iz(STEPENI);
  const [q, g2, j] = r.iz(STEPENI);
  if (g !== g2 || p === q || (i === 1 && j === 1)) return null;
  const a = r.ot(2, 8);
  const b = r.ot(1, 3) === 1 ? 1 : r.ot(2, 6);
  const E = i * a - j * b;
  if (E < -2 || E > 6 || E === 0 || (E < 0 && g === 3)) return null;
  return { tip: 'obshchee-osnovanie', p, a, q, b };
};

const raznyeOsnovaniya: Gen = (r) => {
  const a = r.ot(2, 11);
  const b = r.ot(2, 11);
  if (a === b || a * b > 99) return null;
  const forma = r.iz(['razlozhit', 'sobrat', 'skobka'] as const);
  const Ea = r.ot(0, 3);
  const Eb = r.ot(0, 3);
  if (Ea + Eb === 0) return null;
  if (forma === 'sobrat') {
    const k = r.ot(5, 12);
    return { tip: 'raznye-osnovaniya', forma, a, b, e: [k + Ea, k + Eb, k] };
  }
  const n = r.ot(4, 10);
  if (n - Ea < 2 || n - Eb < 2) return null;
  return { tip: 'raznye-osnovaniya', forma, a, b, e: [n, n - Ea, n - Eb] };
};

export const GENERATORY: Readonly<Record<TipId, Gen>> = {
  'koren-drobi': korenDrobi,
  'koren-odnochlena': korenOdnochlena,
  'minus-pod-kornem': minusPodKornem,
  'polnyy-kvadrat': polnyyKvadrat,
  'drob-korney': drobKorney,
  'proizvedenie-korney': proizvedenieKorney,
  mnozhiteli,
  'koren-iz-stepeni': korenIzStepeni,
  'skobka-na-koren': skobkaNaKoren,
  'kvadrat-kornya': kvadratKornya,
  'raznost-kvadratov': raznostKvadratov,
  'kvadrat-dvuchlena': kvadratDvuchlena,
  'koren-iz-kvadrata': korenIzKvadrata,
  sopryazhennye,
  'stepen-bukvy': stepenBukvy,
  'stepen-dvuh-bukv': stepenDvuhBukv,
  'odno-osnovanie': odnoOsnovanie,
  'obshchee-osnovanie': obshcheeOsnovanie,
  'raznye-osnovaniya': raznyeOsnovaniya,
};

/** Задача типа tip по случайности r: наборы перебираются, пока ответ не «хороший». */
export function sluchaynaya(r: Sluchay, tip: TipId): Zadacha {
  const gen = GENERATORY[tip];
  for (let i = 0; i < 200000; i += 1) {
    const p = gen(r);
    if (p === null) continue;
    const z = reshit(p);
    if (goden(z.otvet)) return z;
  }
  throw new Error(`Не подобрать задачу типа ${tip}`);
}

/**
 * Задача тренажёра: тип выбран или случайный (null), зерно → задача.
 * Одно зерно — одна задача на сервере и в браузере.
 */
export function variant(zerno: number, tip: TipId | null = null): Zadacha {
  const r = sluchay(zerno);
  const t = tip ?? r.iz(TIPY).id;
  return sluchaynaya(r, t);
}
