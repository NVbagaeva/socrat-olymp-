/**
 * ОГЭ, задание 6: генераторы задач для тренажёра.
 *
 * По каждому типу задачника — функция (r: Sluchay) → Zadacha. Числа
 * подбираются так же, как в задачнике: знаменатель ответа вида 2ᵃ·5ᵇ,
 * то есть ответ — целое или конечная десятичная дробь (не больше двух
 * знаков после запятой, у чисел вида a · 10ⁿ — больше, как у ФИПИ), а
 * «неудобный» множитель 3, 7, 11… в промежуточной дроби сокращается
 * последним действием. В двух типах с числителем в ответе нужна
 * несократимая дробь — там знаменатель любой.
 *
 * Подбор — перебором с проверкой: попытки берут числа из того же
 * зерна, поэтому одно зерно — всегда одна и та же задача.
 */

import { sluchay, type Sluchay } from '@/lib/oge/chisla';
import * as D from './drob';
import type { Q } from './drob';
import { KODY_TIPOV, type KodTipa } from './tipy';
import {
  chislitel,
  chisloNaSkobku,
  deystvie,
  desyatichnayaDrob,
  desyatichnye,
  drobDrobey,
  drobIDesyatichnaya,
  drobSEdinicey,
  edinicaNaSummu,
  kvadratDrobi,
  nuli,
  otricatelnye,
  poryadok,
  razryady,
  skobkaMnozhitel,
  skobkaNaChislo,
  skobkaNaDrob,
  standartnyyVid,
  stepeni,
  znamenatel,
  type Chast,
  type Chlen,
  type Deystvie,
  type Etazh,
  type FormaChislitelya,
  type Para,
  type Zadacha,
  type Znak,
} from './zadachi';

/* ── Подбор ───────────────────────────────────────────────────── */

const POPYTOK = 200_000;

/** Перебор: первая удачная попытка. */
function podbor<T>(popytka: () => T | null): T {
  for (let i = 0; i < POPYTOK; i += 1) {
    const x = popytka();
    if (x !== null) return x;
  }
  throw new Error('Генератор задания 6 не подобрал числа');
}

/** Хороший ответ: не ноль, конечная дробь не длиннее n знаков, не больше max по модулю. */
function khoroshiy(x: Q, n = 2, max = 1000): boolean {
  return !D.nol(x) && D.znakovOk(x, n) && Math.abs(D.priblizhenno(x)) <= max;
}

/** Часть знаменателя, взаимно простая с 10: её должен сократить множитель. */
function neDesyatichnaya(z: bigint): number {
  let w = z;
  while (w % 2n === 0n) w /= 2n;
  while (w % 5n === 0n) w /= 5n;
  return Number(w);
}

/** Несократимая дробь c/z из диапазонов; null — сократимая. */
function para(r: Sluchay, c: [number, number], z: [number, number]): Para | null {
  const p: Para = [r.ot(c[0], c[1]), r.ot(z[0], z[1])];
  return D.nod(p[0], p[1]) === 1 && p[1] > 1 ? p : null;
}

/** Правильная несократимая дробь со знаменателем из диапазона. */
function pravilnaya(r: Sluchay, z: [number, number]): Para | null {
  const zz = r.ot(z[0], z[1]);
  const c = r.ot(1, zz - 1);
  return D.nod(c, zz) === 1 ? [c, zz] : null;
}

/** Смешанное число (или правильная дробь при cel = 0). */
function chast(r: Sluchay, cel: [number, number], z: [number, number]): Chast | null {
  const p = pravilnaya(r, z);
  return p === null ? null : { cel: r.ot(cel[0], cel[1]), c: p[0], z: p[1] };
}

const qP = (p: Para) => D.q(p[0], p[1]);
const chastQ = (t: Chast) => D.q(t.cel * t.z + t.c, t.z);
const znakQ = (a: Q, z: Znak, b: Q) => (z === '+' ? D.plyus(a, b) : D.minus(a, b));

/** Десятичная запись с одним знаком: 2,1 … 9,9 (без целых). */
function desyatOdin(r: Sluchay, ot: number, doo: number): string {
  for (;;) {
    const p = r.ot(ot, doo);
    if (p % 10 !== 0) return D.zapis(D.q(p, 10));
  }
}

/* ── 1. Одно действие с дробями ───────────────────────────────── */

/** Знаменатели вида 2ᵃ·5ᵇ — для сложения и вычитания, как в задачнике. */
const ZNAM_25 = [2, 4, 5, 8, 10, 20, 25, 40, 50] as const;

function genDeystvie(r: Sluchay): Zadacha {
  const op = r.iz(['·', ':', '-', '+'] as const satisfies readonly Deystvie[]);
  return podbor(() => {
    if (op === '+' || op === '-') {
      const a = para(r, [1, 19], [2, 50]);
      const b = para(r, [1, 49], [2, 50]);
      if (a === null || b === null) return null;
      if (!ZNAM_25.includes(a[1] as never) || !ZNAM_25.includes(b[1] as never)) return null;
      if (a[1] === b[1]) return null;
      return khoroshiy(op === '+' ? D.plyus(qP(a), qP(b)) : D.minus(qP(a), qP(b)), 2)
        ? deystvie(a, op, b)
        : null;
    }
    const a = para(r, [1, 25], [2, 15]);
    const b = para(r, [1, 50], [2, 15]);
    if (a === null || b === null) return null;
    /* Множители, которые сокращаются крест-накрест. */
    const [p, q2] = op === '·' ? [b[0], b[1]] : [b[1], b[0]];
    if (D.nod(a[0], q2) === 1 && D.nod(p, a[1]) === 1) return null;
    const x = op === '·' ? D.umn(qP(a), qP(b)) : D.del(qP(a), qP(b));
    if (D.celoe(x) && r.ot(0, 3) > 0) return null;
    return khoroshiy(x, 2, 100) && !D.ravny(x, D.q(1)) ? deystvie(a, op, b) : null;
  });
}

/* ── 2. Скобка, умноженная на число ───────────────────────────── */

function genSkobkaMnozhitel(r: Sluchay): Zadacha {
  return podbor(() => {
    const a = para(r, [1, 19], [2, 36]);
    const b = para(r, [1, 19], [2, 36]);
    if (a === null || b === null || a[1] === b[1]) return null;
    const op = r.iz(['+', '-'] as const);
    const s = znakQ(qP(a), op, qP(b));
    if (D.nol(s)) return null;
    const w = neDesyatichnaya(s.z);
    if (w === 1) return null;
    let m: Para | number;
    if (r.ot(0, 1) === 0) {
      if (w > 30) return null;
      m = w * r.ot(1, Math.floor(30 / w));
    } else {
      if (w > 40) return null;
      const e = w * r.ot(1, Math.floor(40 / w));
      const fz = r.ot(2, 15);
      if (D.nod(e, fz) !== 1) return null;
      m = [e, fz];
    }
    const M = typeof m === 'number' ? D.q(m) : qP(m);
    return khoroshiy(D.umn(s, M), 2, 100) ? skobkaMnozhitel(a, op, b, m) : null;
  });
}

/* ── 3. Смешанные числа ───────────────────────────────────────── */

function genSmeshannye(r: Sluchay): Zadacha {
  const forma = r.ot(1, 2);
  return podbor(() => {
    const t1 = chast(r, [0, 3], [2, 20]);
    const t2 = chast(r, [0, 3], [2, 20]);
    if (t1 === null || t2 === null || t1.z === t2.z) return null;
    if (t1.cel === 0 && t2.cel === 0) return null;
    const op = r.iz(['+', '-'] as const);
    const s = znakQ(chastQ(t1), op, chastQ(t2));
    if (D.nol(s)) return null;
    if (forma === 1) {
      const w = neDesyatichnaya(s.z);
      if (w > 40) return null;
      const n = w * r.ot(1, Math.floor(40 / w));
      if (n < 2) return null;
      return khoroshiy(D.umn(s, D.q(n)), 2, 200) ? skobkaNaChislo(t1, op, t2, n) : null;
    }
    /* t0 : s = X — X берём конечной дробью, t0 = X · |s|. */
    const X = D.q(r.ot(2, 150), r.iz([1, 2, 4, 5, 10, 20]));
    if (!D.znakovOk(X, 2)) return null;
    const t0q = D.umn(X, D.modulQ(s));
    if (D.celoe(t0q) || t0q.z > 20n || D.priblizhenno(t0q) < 1 || D.priblizhenno(t0q) > 10)
      return null;
    const cel = t0q.c / t0q.z;
    const t0: Chast = { cel: Number(cel), c: Number(t0q.c - cel * t0q.z), z: Number(t0q.z) };
    return khoroshiy(D.del(t0q, s), 2, 100) ? chisloNaSkobku(t0, t1, op, t2) : null;
  });
}

/* ── 4. Скобка, делённая на дробь 1/n ─────────────────────────── */

function genNaDrob(r: Sluchay): Zadacha {
  return podbor(() => {
    const prostaya = chast(r, [0, 0], [2, 30]);
    const smesh = chast(r, [1, 3], [2, 30]);
    if (prostaya === null || smesh === null || prostaya.z === smesh.z) return null;
    const [t1, t2] = r.ot(0, 1) === 0 ? [prostaya, smesh] : [smesh, prostaya];
    const op = r.iz(['+', '-'] as const);
    const s = znakQ(chastQ(t1), op, chastQ(t2));
    if (D.nol(s)) return null;
    const w = neDesyatichnaya(s.z);
    if (w > 60) return null;
    const n = w * r.ot(1, Math.floor(60 / w));
    if (n < 10) return null;
    return khoroshiy(D.umn(s, D.q(n)), 2, 100) ? skobkaNaDrob(t1, op, t2, n) : null;
  });
}

/* ── 5. Квадрат дроби ─────────────────────────────────────────── */

function genKvadrat(r: Sluchay): Zadacha {
  return podbor(() => {
    const n = r.ot(2, 9);
    const k = r.ot(2, 40);
    const m = r.ot(2, 25);
    const A = D.q(k, n * n);
    const B = D.q(m, n);
    if (D.nod(k, n * n) === 1 || D.celoe(A) || D.celoe(B)) return null;
    return khoroshiy(D.minus(A, B), 2, 50) ? kvadratDrobi(k, n, m) : null;
  });
}

/* ── 6, 7. Многоэтажные дроби с 1/a ± 1/b ─────────────────────── */

/** Пара знаменателей «как у ФИПИ»: общий делитель есть, но один не делит другой. */
function paraZnamenateley(r: Sluchay): [number, number] | null {
  const a = r.ot(6, 99);
  const b = r.ot(6, 99);
  if (a >= b || D.nod(a, b) === 1 || b % a === 0 || D.nok(a, b) > 600) return null;
  return [a, b];
}

function genEdinica(r: Sluchay): Zadacha {
  return podbor(() => {
    const p = paraZnamenateley(r);
    if (p === null) return null;
    const op = r.iz(['+', '-'] as const);
    const s = znakQ(D.q(1, p[0]), op, D.q(1, p[1]));
    return khoroshiy(D.obratnaya(s), 2, 300) ? edinicaNaSummu(p[0], op, p[1]) : null;
  });
}

function genDrobDrobey(r: Sluchay): Zadacha {
  return podbor(() => {
    const p = paraZnamenateley(r);
    if (p === null) return null;
    const op = r.iz(['+', '-'] as const);
    const s = znakQ(D.q(1, p[0]), op, D.q(1, p[1]));
    const k = r.iz([1, 1, 1, 1, 2, 3, 5, 7]);
    const w = neDesyatichnaya(s.z);
    if (w > 99) return null;
    const c = w * r.ot(1, Math.floor(99 / w));
    if (c < 10 || D.nod(k, c) !== 1) return null;
    return khoroshiy(D.del(s, D.q(k, c)), 2, 100) ? drobDrobey(p[0], op, p[1], k, c) : null;
  });
}

/* ── 8. Десятичная дробь над 1 ± 1/n ──────────────────────────── */

function genDrobSEdinicey(r: Sluchay): Zadacha {
  return podbor(() => {
    const n = r.ot(2, 20);
    const op = r.iz(['+', '-'] as const);
    const x = desyatOdin(r, 2, 99);
    const S = znakQ(D.q(1), op, D.q(1, n));
    return khoroshiy(D.del(D.desyat(x), S), 2) ? drobSEdinicey(x, op, n) : null;
  });
}

/* ── 9. Дробная черта с десятичными ───────────────────────────── */

function genDesyatichnayaDrob(r: Sluchay): Zadacha {
  const forma = r.ot(1, 4);
  return podbor(() => {
    let verh: Etazh;
    let niz: Etazh;
    if (forma === 1) {
      verh = desyatOdin(r, 11, 99);
      niz = [desyatOdin(r, 2, 99), r.iz(['+', '-'] as const), desyatOdin(r, 2, 99)];
    } else if (forma === 2) {
      verh = [desyatOdin(r, 2, 99), r.iz(['+', '-'] as const), desyatOdin(r, 2, 99)];
      niz = desyatOdin(r, 2, 49);
    } else if (forma === 3) {
      verh = String(r.ot(5, 50));
      niz = [desyatOdin(r, 11, 199), '·', r.iz(['2', '3', '4', desyatOdin(r, 2, 9)])];
    } else {
      verh = [desyatOdin(r, 11, 99), '·', desyatOdin(r, 2, 99)];
      niz = desyatOdin(r, 2, 99);
    }
    const q = (e: Etazh) => {
      if (typeof e === 'string') return D.desyat(e);
      const a = D.desyat(e[0]);
      const b = D.desyat(e[2]);
      return e[1] === '+' ? D.plyus(a, b) : e[1] === '-' ? D.minus(a, b) : D.umn(a, b);
    };
    const V = q(verh);
    const N = q(niz);
    if (D.nol(N) || D.nol(V)) return null;
    const x = D.del(V, N);
    /* Ответ «красивый»: не больше двух знаков и не целое деление целых. */
    if (D.celoe(V) && D.celoe(N)) return null;
    return khoroshiy(x, 2, 100) ? desyatichnayaDrob(verh, niz) : null;
  });
}

/* ── 10. Одно действие с десятичными ──────────────────────────── */

function genDesyatichnye(r: Sluchay): Zadacha {
  const op = r.iz(['+', '-', '·', '/'] as const);
  if (op === '/') {
    return podbor(() => {
      const b = desyatOdin(r, 11, 49);
      const a = D.umn(D.desyat(b), D.q(r.ot(2, 12)));
      if (D.priblizhenno(a) > 20 || D.celoe(a)) return null;
      return desyatichnye(D.zapis(a), '/', b);
    });
  }
  return desyatichnye(desyatOdin(r, 11, 99), op, desyatOdin(r, 11, 99));
}

/* ── 11. Сначала умножение ────────────────────────────────────── */

function genPoryadok(r: Sluchay): Zadacha {
  return podbor(() => {
    const a = `${r.ot(0, 2) === 0 ? '-' : ''}${desyatOdin(r, 11, 99)}`;
    const b = desyatOdin(r, 2, 99);
    const c = r.ot(0, 2) === 0 ? r.iz(['1,5', '2,5', '0,5', '1,2']) : desyatOdin(r, 11, 89);
    const op = r.iz(['+', '-'] as const);
    const x = znakQ(D.desyat(a), op, D.umn(D.desyat(b), D.desyat(c)));
    return khoroshiy(x, 3) ? poryadok(a, op, b, c) : null;
  });
}

/* ── 12. Отрицательные множители ──────────────────────────────── */

function genOtricatelnye(r: Sluchay): Zadacha {
  const forma = r.iz([1, 2] as const);
  return podbor(() => {
    const a = r.ot(2, 13);
    const b = desyatOdin(r, 21, 99);
    const c = desyatOdin(r, 21, 99);
    const P = D.umn(D.q(a), D.desyat(b));
    const x = forma === 1 ? D.minus(P, D.desyat(c)) : D.plyus(D.desyat(c), P);
    return khoroshiy(x) ? otricatelnye(forma, a, b, c) : null;
  });
}

/* ── 13. Обыкновенная и десятичная вместе ─────────────────────── */

/** Множители, которые «прячутся» в знаменателях и сокращаются при делении. */
const PROSTYE = [3, 7, 11, 13, 17, 19, 23, 29] as const;

function genDrobIDesyat(r: Sluchay): Zadacha {
  const forma = r.iz([1, 2] as const);
  return podbor(() => {
    /* Частное |a : b| = v — конечная дробь. */
    const v = D.q(r.ot(1, 49), r.iz([2, 4, 5, 10, 20, 25]));
    if (D.celoe(v) || !D.znakovOk(v, 2)) return null;
    const P = r.iz(PROSTYE);
    const d = P * r.ot(1, 4);
    const c = r.ot(1, 40);
    if (D.nod(c, d) !== 1 || d > 60) return null;
    const b: Para = [c, d];
    const aq = D.umn(v, qP(b));
    if (aq.z > 60n || aq.c > 40n || D.celoe(aq) || aq.z % BigInt(P) !== 0n) return null;
    const a: Para = [Number(aq.c), Number(aq.z)];
    /* Как у ФИПИ: знаменатели разные, но с общим множителем. */
    if (a[1] === d || a[1] < 10 || d < 10 || D.nod(a[1], d) === 1) return null;
    const e = r.ot(0, 3) === 0 ? D.zapis(D.q(r.ot(101, 999), 100)) : desyatOdin(r, 11, 99);
    const op = r.iz(['+', '-'] as const);
    const x = znakQ(D.protiv(v), op, D.desyat(e));
    return khoroshiy(x, 2) ? drobIDesyatichnaya(forma, a, b, op, e) : null;
  });
}

/* ── 14. Дробь с заданным знаменателем ────────────────────────── */

function genZnamenatel(r: Sluchay): Zadacha {
  return podbor(() => {
    const a = pravilnaya(r, [2, 13]);
    const b = pravilnaya(r, [2, 13]);
    if (a === null || b === null || a[1] === b[1]) return null;
    const L = D.nok(a[1], b[1]);
    if (L < 12) return null;
    const N = L * r.iz([2, 3]);
    if (N > 100) return null;
    const op = r.iz(['+', '-'] as const);
    const s = znakQ(qP(a), op, qP(b));
    const v = D.priblizhenno(s);
    return v > 0 && v < 1 ? znamenatel(a, op, b, N) : null;
  });
}

/* ── 15. Несократимая дробь ───────────────────────────────────── */

/** Ответ типа «числитель»: дробь от 0 до 1, знаменатель от 3 до 150. */
function khoroshayaDrob(x: Q): boolean {
  const v = D.priblizhenno(x);
  return v > 0 && v < 1 && x.z >= 3n && x.z <= 150n;
}

function genChislitel(r: Sluchay): Zadacha {
  const forma = r.ot(1, 6) as FormaChislitelya;
  return podbor(() => {
    switch (forma) {
      case 1: {
        const x = chast(r, [0, 0], [3, 45]);
        const y = chast(r, [0, 0], [3, 45]);
        if (x === null || y === null || x.z === y.z) return null;
        const s = D.plyus(chastQ(x), chastQ(y));
        return khoroshayaDrob(s) && D.nok(x.z, y.z) > Math.max(x.z, y.z)
          ? chislitel(1, [x, y])
          : null;
      }
      case 2: {
        const y = chast(r, [1, 8], [3, 33]);
        const x0 = pravilnaya(r, [3, 33]);
        if (y === null || x0 === null || x0[1] === y.z) return null;
        const x: Chast = { cel: y.cel + 1, c: x0[0], z: x0[1] };
        const s = D.minus(chastQ(x), chastQ(y));
        return khoroshayaDrob(s) ? chislitel(2, [x, y]) : null;
      }
      case 3: {
        /* 1 a/b · c/d, где d — числитель неправильной дроби (как 67/44 · 16/67). */
        const x = chast(r, [1, 1], [11, 60]);
        if (x === null) return null;
        const d = x.z + x.c;
        const c = r.ot(1, x.z - 1);
        if (D.nod(c, d) !== 1 || d > 99) return null;
        const y: Chast = { cel: 0, c, z: d };
        return khoroshayaDrob(D.umn(chastQ(x), chastQ(y))) ? chislitel(3, [x, y]) : null;
      }
      case 4: {
        const x = pravilnaya(r, [3, 20]);
        const y = chast(r, [1, 3], [2, 9]);
        if (x === null || y === null) return null;
        const Y = chastQ(y);
        if (D.nod(x[0], Number(Y.c)) === 1) return null;
        const s = D.del(qP(x), Y);
        return khoroshayaDrob(s) ? chislitel(4, [{ cel: 0, c: x[0], z: x[1] }, y]) : null;
      }
      case 5: {
        const x = chast(r, [0, 0], [3, 21]);
        const y = chast(r, [1, 4], [2, 15]);
        const z = chast(r, [0, 0], [3, 40]);
        if (x === null || y === null || z === null) return null;
        const Y = chastQ(y);
        const Z = chastQ(z);
        if (D.nodB(Y.c, Z.z) === 1n && D.nodB(Z.c, Y.z) === 1n) return null;
        const s = D.plyus(chastQ(x), D.umn(Y, Z));
        return khoroshayaDrob(s) ? chislitel(5, [x, y, z]) : null;
      }
      case 6: {
        const x = chast(r, [1, 6], [2, 9]);
        if (x === null) return null;
        const X = chastQ(x);
        const d = Number(X.c) * r.ot(1, 3);
        const c = r.ot(1, 12);
        if (d > 99 || D.nod(c, d) !== 1) return null;
        const z = chast(r, [0, 0], [3, 40]);
        if (z === null) return null;
        const y: Chast = { cel: 0, c, z: d };
        const s = D.minus(D.umn(X, chastQ(y)), chastQ(z));
        return khoroshayaDrob(s) ? chislitel(6, [x, y, z]) : null;
      }
    }
  });
}

/* ── 16, 17. Степени отрицательного числа ─────────────────────── */

/** Коэффициент со знаком: «-0,7», «0,3». */
const sZnakom = (r: Sluchay, s: string) => `${r.ot(0, 1) === 0 ? '-' : ''}${s}`;

function genStepen10(r: Sluchay): Zadacha {
  const forma = r.iz([1, 2] as const);
  return podbor(() => {
    const k = sZnakom(r, `0,${r.ot(1, 9)}`);
    const p = r.iz([2, 3]);
    const c = sZnakom(r, String(r.ot(10, 120)));
    const chleny: Chlen[] = forma === 1 ? [{ k, p }, { k: c }] : [{ k: c }, { k, p }];
    const x = chleny.reduce(
      (s, ch) =>
        D.plyus(s, ch.p === undefined ? D.desyat(ch.k) : D.umn(D.desyat(ch.k), D.q((-10) ** ch.p))),
      D.q(0),
    );
    return khoroshiy(x, 2, 1000) ? stepeni(-10, chleny) : null;
  });
}

function genDveStepeni(r: Sluchay): Zadacha {
  const desyat = r.ot(0, 1) === 0;
  return podbor(() => {
    const osn = desyat ? -10 : -r.ot(2, 8);
    const [p1, p2] = r.iz(
      desyat
        ? ([
            [3, 2],
            [4, 2],
            [4, 3],
          ] as const)
        : ([
            [4, 3],
            [3, 2],
            [4, 2],
          ] as const),
    );
    const k1 = desyat
      ? sZnakom(r, `0,${r.ot(1, 9)}`)
      : sZnakom(r, D.zapis(D.q(r.ot(1, 12), r.iz([1, 10]))));
    const k2 = desyat
      ? sZnakom(r, String(r.ot(2, 9)))
      : sZnakom(r, D.zapis(D.q(r.ot(1, 30), r.iz([1, 1, 10]))));
    const c = sZnakom(r, String(r.ot(10, desyat ? 99 : 30)));
    const chleny: Chlen[] = [{ k: k1, p: p1 }, { k: k2, p: p2 }, { k: c }];
    const x = chleny.reduce(
      (s, ch) =>
        D.plyus(s, ch.p === undefined ? D.desyat(ch.k) : D.umn(D.desyat(ch.k), D.q(osn ** ch.p))),
      D.q(0),
    );
    if (D.desyat(k1).c === 0n || D.desyat(k2).c === 0n) return null;
    return khoroshiy(x, 2, 20000) ? stepeni(osn, chleny) : null;
  });
}

/* ── 18. Числа вида a · 10ⁿ ───────────────────────────────────── */

function genStandart(r: Sluchay): Zadacha {
  const forma = r.ot(1, 2);
  return podbor(() => {
    if (forma === 1) {
      const a = desyatOdin(r, 11, 29);
      const k = -r.ot(2, 5);
      const b = String(r.ot(2, 9));
      const m = -r.ot(2, 5);
      const x = D.umn(D.umn(D.desyat(a), D.desyat(b)), D.stepen(D.q(10), k + m));
      return khoroshiy(x, 8) ? standartnyyVid(a, k, 1, b, m) : null;
    }
    const a = r.ot(2, 16);
    const p = a === 2 && r.ot(0, 1) === 0 ? 4 : 2;
    const k = r.ot(-2, 3);
    const b = r.ot(3, 19);
    const m = r.ot(-6, 5);
    if (k === 0 || m === 0) return null;
    const x = D.umn(D.q(a ** p * b), D.stepen(D.q(10), k * p + m));
    const v = D.priblizhenno(x);
    return v >= 0.001 && v <= 1e7 && D.znakovOk(x, 4) && !D.celoe(D.q(a ** p * b, 10))
      ? standartnyyVid(String(a), k, p, String(b), m)
      : null;
  });
}

/* ── 19. Нули в произведении ──────────────────────────────────── */

function genNuli(r: Sluchay): Zadacha {
  return podbor(() => {
    const d = r.ot(2, 9);
    const e1 = -r.ot(1, 4);
    const e2 = -r.ot(0, 4);
    const e3 = r.ot(1, 5);
    const E = e1 + e2 + e3;
    if (E < -3 || E > 3) return null;
    const chisla = [e1, e2, e3].map((e) => D.zapis(D.umn(D.q(d), D.stepen(D.q(10), e))));
    const x = D.q(d * d * d).c;
    return khoroshiy(D.umn(D.q(x), D.stepen(D.q(10), E)), 4, 1e6) ? nuli(chisla) : null;
  });
}

/* ── 20. Сумма разрядов ───────────────────────────────────────── */

function genRazryady(r: Sluchay): Zadacha {
  const pokazateli = r
    .peremeshat([2, 1, 0, -1, -2, -3, -4])
    .slice(0, 3)
    .sort((a, b) => b - a);
  return razryady(
    pokazateli.map((p) => [r.ot(1, 9), p] as const),
    r.ot(0, 2) === 0 ? 'znachenie' : 'summa',
  );
}

/* ── Вариант тренажёра ────────────────────────────────────────── */

export const GENERATORY: Record<KodTipa, (r: Sluchay) => Zadacha> = {
  deystvie: genDeystvie,
  'skobka-mnozhitel': genSkobkaMnozhitel,
  smeshannye: genSmeshannye,
  'delenie-na-drob': genNaDrob,
  'kvadrat-drobi': genKvadrat,
  'edinica-na-summu': genEdinica,
  'drob-drobey': genDrobDrobey,
  'drob-s-edinicey': genDrobSEdinicey,
  'desyatichnaya-drob': genDesyatichnayaDrob,
  desyatichnye: genDesyatichnye,
  poryadok: genPoryadok,
  otricatelnye: genOtricatelnye,
  'drob-i-desyatichnaya': genDrobIDesyat,
  znamenatel: genZnamenatel,
  chislitel: genChislitel,
  'stepen-10': genStepen10,
  'dve-stepeni': genDveStepeni,
  'standartnyy-vid': genStandart,
  nuli: genNuli,
  razryady: genRazryady,
};

/**
 * Задача тренажёра по зерну: тип выбран — задача этого типа, не выбран —
 * случайный тип из того же зерна. Одно зерно — одна задача.
 */
export function zadachaTrenazhera(zerno: number, tip?: KodTipa): Zadacha {
  const r = sluchay(zerno);
  const kod = tip ?? r.iz(KODY_TIPOV);
  return GENERATORY[kod](r);
}
