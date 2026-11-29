import { EPS, cross3, dot3, len3, mul3, norm3, sub3, add3, type V3 } from './vec.ts';

export interface Polyhedron {
  name: string;
  vertices: V3[];
  /** Грани — индексы вершин против часовой стрелки при взгляде снаружи. */
  faces: number[][];
  labels: string[];
}

export type Edge = [number, number];

export function edges(p: Polyhedron): Edge[] {
  const seen = new Set<string>();
  const out: Edge[] = [];
  for (const f of p.faces) {
    for (let i = 0; i < f.length; i++) {
      const a = f[i]!;
      const b = f[(i + 1) % f.length]!;
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push(a < b ? [a, b] : [b, a]);
      }
    }
  }
  return out;
}

export function centroid(pts: readonly V3[]): V3 {
  const s = pts.reduce<V3>((acc, p) => add3(acc, p), [0, 0, 0]);
  return mul3(s, 1 / pts.length);
}

/** Нормаль многоугольника (метод Ньюэлла), не нормированная: длина = 2·площадь. */
export function newell(pts: readonly V3[]): V3 {
  let x = 0;
  let y = 0;
  let z = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    x += (a[1] - b[1]) * (a[2] + b[2]);
    y += (a[2] - b[2]) * (a[0] + b[0]);
    z += (a[0] - b[0]) * (a[1] + b[1]);
  }
  return [x, y, z];
}

export const polygonArea3 = (pts: readonly V3[]): number => len3(newell(pts)) / 2;

export function faceNormal(p: Polyhedron, f: number[]): V3 {
  return norm3(newell(f.map((i) => p.vertices[i]!)));
}

export function surfaceArea(p: Polyhedron): number {
  return p.faces.reduce((s, f) => s + polygonArea3(f.map((i) => p.vertices[i]!)), 0);
}

/** Объём (через тетраэдры из центроида). */
export function volume(p: Polyhedron): number {
  const c = centroid(p.vertices);
  let v = 0;
  for (const f of p.faces) {
    const a = p.vertices[f[0]!]!;
    for (let i = 1; i + 1 < f.length; i++) {
      const b = p.vertices[f[i]!]!;
      const d = p.vertices[f[i + 1]!]!;
      v += dot3(sub3(a, c), cross3(sub3(b, c), sub3(d, c))) / 6;
    }
  }
  return Math.abs(v);
}

/** Грани выпуклой оболочки (перебор троек — точек мало, ≤ 30). */
export function convexHullFaces(pts: readonly V3[]): number[][] {
  const faces: number[][] = [];
  const seen = new Set<string>();
  const n = pts.length;
  const c = centroid(pts);
  const scale = Math.max(...pts.map((p) => len3(sub3(p, c))));
  const eps = 1e-7 * scale;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      for (let k = j + 1; k < n; k++) {
        const nrm = cross3(sub3(pts[j]!, pts[i]!), sub3(pts[k]!, pts[i]!));
        if (len3(nrm) < eps * scale) continue;
        const u = norm3(nrm);
        const d = dot3(u, pts[i]!);
        let pos = 0;
        let neg = 0;
        const on: number[] = [];
        for (let m = 0; m < n; m++) {
          const s = dot3(u, pts[m]!) - d;
          if (s > eps) pos++;
          else if (s < -eps) neg++;
          else on.push(m);
        }
        if (pos && neg) continue;
        const key = on.join(',');
        if (seen.has(key)) continue;
        seen.add(key);
        const out: V3 = pos ? mul3(u, -1) : u; // наружу
        faces.push(orderAround(pts, on, out));
      }
  return faces;
}

/** Упорядочить точки грани против часовой вокруг внешней нормали. */
function orderAround(pts: readonly V3[], idx: number[], normal: V3): number[] {
  const c = centroid(idx.map((i) => pts[i]!));
  const ref = norm3(sub3(pts[idx[0]!]!, c));
  const other = cross3(normal, ref);
  return [...idx].sort((a, b) => {
    const va = sub3(pts[a]!, c);
    const vb = sub3(pts[b]!, c);
    return Math.atan2(dot3(va, other), dot3(va, ref)) - Math.atan2(dot3(vb, other), dot3(vb, ref));
  });
}

const LAT = 'ABCDEFGHIKLMNOPQRTUVWXYZ'.split('');
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = (k: number) => String(k).split('').map((d) => SUB[Number(d)]).join('');

/** A, B, …; после алфавита — A₂, B₂ … */
export function letter(i: number): string {
  const l = LAT[i % LAT.length]!;
  return i < LAT.length ? l : l + sub(Math.floor(i / LAT.length) + 1);
}

function fromHull(name: string, vertices: V3[], labels?: string[]): Polyhedron {
  return { name, vertices, faces: convexHullFaces(vertices), labels: labels ?? vertices.map((_, i) => letter(i)) };
}

function ring(n: number, r: number, z: number): V3[] {
  return Array.from({ length: n }, (_, i) => {
    const t = -Math.PI / 2 - Math.PI / n + (2 * Math.PI * i) / n;
    return [r * Math.cos(t), r * Math.sin(t), z] as V3;
  });
}

/** Прямая призма: основание — правильный n-угольник со стороной a. */
export function prism(n: number, a = 1, h = 1): Polyhedron {
  const r = a / (2 * Math.sin(Math.PI / n));
  const bottom = ring(n, r, 0);
  const top = ring(n, r, h);
  const labels = [...bottom.map((_, i) => letter(i)), ...bottom.map((_, i) => letter(i) + '₁')];
  return fromHull(`${n}-угольная призма`, [...bottom, ...top], labels);
}

/** Правильная пирамида: вершина S. */
export function pyramid(n: number, a = 1, h = 1): Polyhedron {
  const r = a / (2 * Math.sin(Math.PI / n));
  const base = ring(n, r, 0);
  return fromHull(`${n}-угольная пирамида`, [...base, [0, 0, h]], [...base.map((_, i) => letter(i)), 'S']);
}

/** Правильная усечённая пирамида. */
export function frustum(n: number, a = 1, b = 0.5, h = 1): Polyhedron {
  const r1 = a / (2 * Math.sin(Math.PI / n));
  const r2 = b / (2 * Math.sin(Math.PI / n));
  const labels = [...ring(n, r1, 0).map((_, i) => letter(i)), ...ring(n, r1, 0).map((_, i) => letter(i) + '₁')];
  return fromHull('Усечённая пирамида', [...ring(n, r1, 0), ...ring(n, r2, h)], labels);
}

/** Прямоугольный параллелепипед ABCDA₁B₁C₁D₁. */
export function box(a = 1, b = 1, c = 1): Polyhedron {
  const v: V3[] = [
    [0, 0, 0],
    [a, 0, 0],
    [a, b, 0],
    [0, b, 0],
    [0, 0, c],
    [a, 0, c],
    [a, b, c],
    [0, b, c],
  ];
  const centered = v.map((p) => [p[0] - a / 2, p[1] - b / 2, p[2]] as V3);
  return fromHull(a === b && b === c ? 'Куб' : 'Прямоугольный параллелепипед', centered, [
    'A', 'B', 'C', 'D', 'A₁', 'B₁', 'C₁', 'D₁',
  ]);
}

export function cube(a = 1): Polyhedron {
  return box(a, a, a);
}

export function tetrahedron(a = 1): Polyhedron {
  // Основание ABC на z = 0, вершина D.
  const r = a / Math.sqrt(3);
  const base = ring(3, r, 0);
  const h = a * Math.sqrt(2 / 3);
  return fromHull('Тетраэдр', [...base, [0, 0, h]], ['A', 'B', 'C', 'D']);
}

export function octahedron(a = 1): Polyhedron {
  const s = a / Math.SQRT2;
  const v: V3[] = [
    [s, 0, s],
    [0, s, s],
    [-s, 0, s],
    [0, -s, s],
    [0, 0, 0],
    [0, 0, 2 * s],
  ].map((p) => [p[0]!, p[1]!, p[2]!] as V3);
  // Вершины: экватор ABCD, низ E, верх F; z от 0.
  return fromHull('Октаэдр', v);
}

const PHI = (1 + Math.sqrt(5)) / 2;

function lift(vs: V3[], edge: number): V3[] {
  // Масштаб к длине ребра edge и опускание на z = 0.
  const all = vs;
  let min = Infinity;
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) min = Math.min(min, len3(sub3(all[i]!, all[j]!)));
  const k = edge / min;
  const scaled = all.map((p) => mul3(p, k));
  const z0 = Math.min(...scaled.map((p) => p[2]));
  return scaled.map((p) => [p[0], p[1], p[2] - z0] as V3);
}

export function icosahedron(a = 1): Polyhedron {
  const v: V3[] = [];
  for (const s1 of [-1, 1])
    for (const s2 of [-1, 1]) {
      v.push([0, s1, s2 * PHI], [s1, s2 * PHI, 0], [s2 * PHI, 0, s1]);
    }
  // Поворот, чтобы грань лежала внизу: ось z — к центру грани.
  return fromHull('Икосаэдр', lift(faceDown(v), a));
}

export function dodecahedron(a = 1): Polyhedron {
  const v: V3[] = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) v.push([x, y, z]);
  for (const s1 of [-1, 1])
    for (const s2 of [-1, 1]) {
      v.push([0, s1 / PHI, s2 * PHI], [s1 / PHI, s2 * PHI, 0], [s2 * PHI, 0, s1 / PHI]);
    }
  return fromHull('Додекаэдр', lift(faceDown(v), a));
}

/** Повернуть тело так, чтобы одна из граней легла горизонтально внизу. */
function faceDown(v: V3[]): V3[] {
  const faces = convexHullFaces(v);
  const f = faces[0]!;
  const n = norm3(newell(f.map((i) => v[i]!))); // внешняя нормаль
  const target: V3 = [0, 0, -1];
  const axis = cross3(n, target);
  const s = len3(axis);
  const c = dot3(n, target);
  if (s < EPS) return c > 0 ? v : v.map((p) => [p[0], -p[1], -p[2]] as V3);
  const u = mul3(axis, 1 / s);
  const ang = Math.atan2(s, c);
  return v.map((p) => rotateVec(p, u, ang));
}

function rotateVec(v: V3, u: V3, ang: number): V3 {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  return add3(add3(mul3(v, c), mul3(cross3(u, v), s)), mul3(u, dot3(u, v) * (1 - c)));
}

export type SolidKind =
  | 'tetrahedron'
  | 'cube'
  | 'octahedron'
  | 'dodecahedron'
  | 'icosahedron'
  | 'prism'
  | 'pyramid'
  | 'box'
  | 'frustum';

export interface SolidParams {
  kind: SolidKind;
  n?: number;
  a?: number;
  b?: number;
  c?: number;
  h?: number;
}

export function makeSolid(p: SolidParams): Polyhedron {
  const n = Math.max(3, Math.min(12, Math.round(p.n ?? 4)));
  switch (p.kind) {
    case 'tetrahedron':
      return tetrahedron(p.a ?? 1);
    case 'cube':
      return cube(p.a ?? 1);
    case 'octahedron':
      return octahedron(p.a ?? 1);
    case 'dodecahedron':
      return dodecahedron(p.a ?? 1);
    case 'icosahedron':
      return icosahedron(p.a ?? 1);
    case 'prism':
      return prism(n, p.a ?? 1, p.h ?? 1);
    case 'pyramid':
      return pyramid(n, p.a ?? 1, p.h ?? 1);
    case 'box':
      return box(p.a ?? 1, p.b ?? 1.5, p.c ?? 1);
    case 'frustum':
      return frustum(n, p.a ?? 1, p.b ?? 0.5, p.h ?? 1);
  }
}
