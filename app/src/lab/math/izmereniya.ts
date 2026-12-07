import { add3, cross3, dot3, fmt, len3, mul3, norm3, sub3, type V3 } from './vec.ts';
import { refPolozhenie, type Obj, type Ref } from './tochki.ts';
import { imyaRef } from './pryamye.ts';
import type { Mir3 } from './ploskosti.ts';
import { imyaObj, objGeom, type ObjGeom } from './peresecheniya.ts';

/**
 * Измерения на чертеже 3D-фигуры: длина, расстояние и угол между двумя
 * построенными объектами — точкой (вершиной), прямой (ребром, осью),
 * плоскостью (гранью). Измерение хранит, между чем оно, и пересчитывается
 * вместе с ними; на чертеже — что измерено: перпендикуляр со знаком
 * прямого угла, дуга угла, общий перпендикуляр скрещивающихся прямых.
 */

/** Что измеряем: точка или вершина (Ref) либо прямая, ребро, ось, плоскость, грань (Obj). */
export type Cel = Ref | Obj;

export interface Izmerenie {
  id: string;
  a: Cel;
  b: Cel;
}

/** Что нарисовать и написать. */
export interface Chertezh {
  /** Полная запись: «ρ(B, AC₁) = 0,82», «∠(AC₁, α) = 35,26°». */
  text: string;
  /** Подпись на чертеже — только число: «0,82», «35,26°». */
  znachenie: string;
  /** Измеренный отрезок, перпендикуляр, стороны угла — сплошные. */
  linii: [V3, V3][];
  /** Вспомогательное — пунктиром: общий перпендикуляр, проекция. */
  punktir: [V3, V3][];
  /** Тонкое: дуги углов и значки прямого угла. */
  znaki: [V3, V3][];
  /** Где подпись. */
  metka: V3;
}

/** Где тело и какого оно размера: дуги и стороны углов — по его масштабу. */
export interface Masshtab {
  c: V3;
  s: number;
}

const tochechnaya = (x: Cel): x is Ref => 'p' in x || 'v' in x;
/** Порядок: точка, прямая, плоскость — разбирать меньше случаев. */
const rang = (x: Cel) => (tochechnaya(x) ? 0 : 'pl' in x || 'gran' in x ? 2 : 1);

type G = { t: 't'; p: V3 } | ObjGeom;

function geom(x: Cel, mir: Mir3): G | null {
  if (tochechnaya(x)) {
    const p = refPolozhenie(x, mir.poly, mir.tochki, undefined, mir);
    return p ? { t: 't', p } : null;
  }
  return objGeom(x, mir);
}

/** Имя в записи: «A», «AC₁», «a», «Oz», «α», «(ABC)». */
export function imyaCeli(x: Cel, mir: Mir3): string {
  if (tochechnaya(x)) return imyaRef(x, mir.poly, mir.tochki);
  if ('os' in x) return `O${'xyz'[x.os]}`;
  return imyaObj(x, mir);
}

const gradusy = (rad: number) => (rad * 180) / Math.PI;
const ugol = (u: V3, v: V3) => Math.acos(Math.max(-1, Math.min(1, dot3(norm3(u), norm3(v)))));
const proekciyaNaPryamuyu = (P: V3, o: V3, d: V3): V3 => add3(o, mul3(d, dot3(sub3(P, o), d) / dot3(d, d)));
const proekciyaNaPloskost = (P: V3, o: V3, n: V3): V3 => sub3(P, mul3(n, dot3(n, sub3(P, o))));
const mal = (v: V3, m = 1e-9) => len3(v) < m;

/** Значок прямого угла в вершине H между направлениями u и v. */
function pryamoy(H: V3, u: V3, v: V3, s: number): [V3, V3][] {
  if (mal(u) || mal(v)) return [];
  const a = add3(H, mul3(norm3(u), s));
  const b = add3(H, mul3(norm3(v), s));
  const c = add3(a, mul3(norm3(v), s));
  return [
    [a, c],
    [c, b],
  ];
}

/** Дуга радиуса r в вершине X от направления u к v (меньше 180°). */
function duga(X: V3, u: V3, v: V3, r: number, n = 18): [V3, V3][] {
  const e1 = norm3(u);
  const w = sub3(v, mul3(e1, dot3(v, e1)));
  if (mal(w)) return [];
  const e2 = norm3(w);
  const f = ugol(u, v);
  const pts: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = (f * i) / n;
    pts.push(add3(X, add3(mul3(e1, r * Math.cos(t)), mul3(e2, r * Math.sin(t)))));
  }
  return pts.slice(1).map((q, i) => [pts[i]!, q]);
}

/** Ближайшая к центру тела точка прямой. */
const blizhe = (o: V3, d: V3, m: Masshtab): V3 => proekciyaNaPryamuyu(m.c, o, d);

/** Направление d, повёрнутое к центру тела (от точки X). */
function kCentru(d: V3, X: V3, m: Masshtab): V3 {
  return dot3(d, sub3(m.c, X)) < 0 ? mul3(d, -1) : d;
}

/** Измерить; null-подобный ответ — {net: почему}. */
export function izmerit(iz: Pick<Izmerenie, 'a' | 'b'>, mir: Mir3, m: Masshtab = { c: [0, 0, 0], s: 1 }): Chertezh | { net: string } {
  const [x, y] = rang(iz.a) <= rang(iz.b) ? [iz.a, iz.b] : [iz.b, iz.a];
  const A = geom(x, mir);
  const B = geom(y, mir);
  if (!A || !B) return { net: 'Не получилось: того, что измеряли, больше нет' };
  const nx = imyaCeli(x, mir);
  const ny = imyaCeli(y, mir);
  const r = m.s * 0.16;
  const z = m.s * 0.06;
  const rho = (v: number, kak = `ρ(${nx}, ${ny})`) => ({ text: `${kak} = ${fmt(v)}`, znachenie: fmt(v) });
  const ug = (rad: number, dop = '') => ({ text: `∠(${nx}, ${ny}) = ${fmt(gradusy(rad))}°${dop}`, znachenie: `${fmt(gradusy(rad))}°` });

  if (A.t === 't') {
    const P = A.p;
    if (B.t === 't') {
      if (mal(sub3(B.p, P))) return { net: 'Это одна и та же точка' };
      return { ...rho(len3(sub3(B.p, P)), `${nx}${ny}`), linii: [[P, B.p]], punktir: [], znaki: [], metka: mul3(add3(P, B.p), 0.5) };
    }
    const H = B.t === 'l' ? proekciyaNaPryamuyu(P, B.o, B.d) : proekciyaNaPloskost(P, B.o, B.n);
    const PH = sub3(P, H);
    if (mal(PH, 1e-7)) return { net: B.t === 'l' ? 'Точка лежит на прямой — расстояние 0' : 'Точка лежит в плоскости — расстояние 0' };
    // Вторая сторона значка: вдоль прямой или по плоскости к центру тела
    let v: V3 = B.t === 'l' ? B.d : sub3(proekciyaNaPloskost(m.c, B.o, B.n), H);
    if (B.t === 'p' && mal(v, 1e-6)) v = cross3(B.n, Math.abs(B.n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]);
    return { ...rho(len3(PH)), linii: [[P, H]], punktir: [], znaki: pryamoy(H, PH, kCentru(v, H, m), z), metka: mul3(add3(P, H), 0.5) };
  }

  if (A.t === 'l' && B.t === 'l') {
    const mm = cross3(A.d, B.d);
    if (mal(mm, 1e-9 * len3(A.d) * len3(B.d))) {
      // Параллельные: перпендикуляр между ними у центра тела
      const P = blizhe(B.o, B.d, m);
      const H = proekciyaNaPryamuyu(P, A.o, A.d);
      if (mal(sub3(P, H), 1e-7)) return { net: 'Это одна и та же прямая' };
      return { ...rho(len3(sub3(P, H))), linii: [[P, H]], punktir: [], znaki: [...pryamoy(H, sub3(P, H), kCentru(A.d, H, m), z), ...pryamoy(P, sub3(H, P), kCentru(B.d, P, m), z)], metka: mul3(add3(P, H), 0.5) };
    }
    const w0 = sub3(A.o, B.o);
    const a = dot3(A.d, A.d);
    const b = dot3(A.d, B.d);
    const c = dot3(B.d, B.d);
    const d = dot3(A.d, w0);
    const e = dot3(B.d, w0);
    const den = a * c - b * b;
    const P1 = add3(A.o, mul3(A.d, (b * e - c * d) / den));
    const P2 = add3(B.o, mul3(B.d, (a * e - b * d) / den));
    const u = kCentru(A.d, P1, m);
    let v = B.d;
    if (dot3(u, v) < 0) v = mul3(v, -1);
    const f = ugol(u, v);
    const dist = len3(sub3(P2, P1));
    if (dist < 1e-7 * Math.max(1, m.s)) {
      // Пересекаются: дуга угла в общей точке
      const metka = add3(P1, mul3(norm3(add3(norm3(u), norm3(v))), r * 1.5));
      const znaki = Math.abs(f - Math.PI / 2) < 1e-9 ? pryamoy(P1, u, v, z) : duga(P1, u, v, r);
      return { ...ug(f), linii: [], punktir: [], znaki, metka };
    }
    // Скрещиваются: общий перпендикуляр пунктиром, угол и расстояние
    const n = sub3(P2, P1);
    return {
      text: `∠(${nx}, ${ny}) = ${fmt(gradusy(f))}°, ρ = ${fmt(dist)}`,
      znachenie: `ρ = ${fmt(dist)}`,
      linii: [],
      punktir: [[P1, P2]],
      znaki: [...pryamoy(P1, n, u, z), ...pryamoy(P2, mul3(n, -1), kCentru(B.d, P2, m), z)],
      metka: mul3(add3(P1, P2), 0.5),
    };
  }

  if (A.t === 'l' && B.t === 'p') {
    const dn = dot3(B.n, A.d);
    if (Math.abs(dn) < 1e-9 * len3(A.d)) {
      const P = blizhe(A.o, A.d, m);
      const H = proekciyaNaPloskost(P, B.o, B.n);
      if (mal(sub3(P, H), 1e-7)) return { net: 'Прямая лежит в плоскости — угол 0°' };
      return { ...rho(len3(sub3(P, H))), linii: [[P, H]], punktir: [], znaki: pryamoy(H, sub3(P, H), kCentru(A.d, H, m), z), metka: mul3(add3(P, H), 0.5) };
    }
    const X = add3(A.o, mul3(A.d, dot3(B.n, sub3(B.o, A.o)) / dn));
    const u = norm3(kCentru(A.d, X, m));
    const f = Math.asin(Math.min(1, Math.abs(dot3(u, B.n))));
    if (Math.abs(f - Math.PI / 2) < 1e-9) {
      const v = kCentru(sub3(proekciyaNaPloskost(m.c, B.o, B.n), X), X, m);
      const v2 = mal(v, 1e-6) ? cross3(B.n, Math.abs(B.n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]) : v;
      return { ...ug(f), linii: [], punktir: [], znaki: pryamoy(X, u, v2, z), metka: add3(X, mul3(add3(u, norm3(v2)), r)) };
    }
    // Проекция прямой на плоскость; из точки прямой — перпендикуляр к плоскости
    const w = norm3(sub3(u, mul3(B.n, dot3(u, B.n))));
    const P = add3(X, mul3(u, r * 2));
    const H = proekciyaNaPloskost(P, B.o, B.n);
    return {
      ...ug(f),
      linii: [],
      punktir: [
        [P, H],
        [X, H],
      ],
      znaki: [...duga(X, u, w, r), ...pryamoy(H, sub3(P, H), sub3(X, H), z)],
      metka: add3(X, mul3(norm3(add3(u, w)), r * 1.5)),
    };
  }

  if (A.t === 'p' && B.t === 'p') {
    const d = cross3(A.n, B.n);
    if (mal(d, 1e-8)) {
      const P = proekciyaNaPloskost(m.c, B.o, B.n);
      const H = proekciyaNaPloskost(P, A.o, A.n);
      if (mal(sub3(P, H), 1e-7)) return { net: 'Это одна и та же плоскость' };
      return { ...rho(len3(sub3(P, H))), linii: [[P, H]], punktir: [], znaki: [], metka: mul3(add3(P, H), 0.5) };
    }
    // Линейный угол двугранного: в точке линии пересечения у центра тела
    const dd = dot3(d, d);
    const X0 = mul3(add3(mul3(cross3(B.n, d), dot3(A.n, A.o)), mul3(cross3(d, A.n), dot3(B.n, B.o))), 1 / dd);
    const X = blizhe(X0, d, m);
    let e1 = norm3(cross3(A.n, d));
    if (dot3(e1, sub3(m.c, X)) < 0) e1 = mul3(e1, -1);
    let e2 = norm3(cross3(B.n, d));
    if (dot3(e1, e2) < 0) e2 = mul3(e2, -1);
    const f = ugol(e1, e2);
    const R = r * 1.8;
    const znaki = Math.abs(f - Math.PI / 2) < 1e-9 ? pryamoy(X, e1, e2, z) : duga(X, e1, e2, r);
    return {
      ...ug(f),
      linii: [
        [X, add3(X, mul3(e1, R))],
        [X, add3(X, mul3(e2, R))],
      ],
      punktir: [[add3(X, mul3(norm3(d), -R)), add3(X, mul3(norm3(d), R))]],
      znaki,
      metka: add3(X, mul3(norm3(add3(e1, e2)), r * 1.5)),
    };
  }
  return { net: 'Не получилось измерить' };
}

const ravnyCeli = (a: Cel, b: Cel) => JSON.stringify(normCel(a)) === JSON.stringify(normCel(b));
const normCel = (x: Cel): Cel => ('r' in x && x.r[0] > x.r[1] ? { r: [x.r[1], x.r[0]] } : x);

/** Такое измерение уже есть (в любом порядке). */
export function takoeZhe(vse: readonly Izmerenie[], a: Cel, b: Cel): Izmerenie | null {
  return vse.find((iz) => (ravnyCeli(iz.a, a) && ravnyCeli(iz.b, b)) || (ravnyCeli(iz.a, b) && ravnyCeli(iz.b, a))) ?? null;
}

/** Измерения, чьи точки, прямые и плоскости ещё на месте (после удаления). */
export function zhivye(vse: readonly Izmerenie[], mir: Pick<Mir3, 'tochki' | 'linii' | 'ploskosti'>): Izmerenie[] {
  const est = (x: Cel) =>
    'p' in x ? mir.tochki.some((t) => t.id === x.p) : 'l' in x ? mir.linii.some((l) => l.id === x.l) : 'pl' in x ? mir.ploskosti.some((p) => p.id === x.pl) : true;
  return vse.filter((iz) => est(iz.a) && est(iz.b));
}
