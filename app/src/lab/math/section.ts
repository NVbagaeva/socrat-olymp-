import { cross3, dot3, len3, lerp3, mul3, norm3, sub3, type V3 } from './vec.ts';
import { centroid, edges, polygonArea3, type Polyhedron } from './polyhedra.ts';

/** Точка на ребре: индекс ребра в edges(p) и параметр 0…1 от первой вершины ко второй. */
export interface EdgePoint {
  edge: number;
  t: number;
}

export interface Plane {
  n: V3; // единичная нормаль
  d: number; // n·x = d
}

export function planeThrough(a: V3, b: V3, c: V3): Plane | null {
  const n = cross3(sub3(b, a), sub3(c, a));
  const l = len3(n);
  if (l < 1e-9) return null;
  const u = mul3(n, 1 / l);
  return { n: u, d: dot3(u, a) };
}

export function edgePointPos(p: Polyhedron, ep: EdgePoint): V3 {
  const e = edges(p)[ep.edge];
  if (!e) return [0, 0, 0];
  return lerp3(p.vertices[e[0]]!, p.vertices[e[1]]!, ep.t);
}

export interface Section {
  points: V3[];
  area: number;
  sides: number;
  type: string;
}

/** Сечение выпуклого многогранника плоскостью: многоугольник по порядку обхода. */
export function sectionByPlane(p: Polyhedron, pl: Plane): Section | null {
  const scale = Math.max(...p.vertices.map((v) => len3(v))) || 1;
  const eps = 1e-9 * scale;
  const dist = p.vertices.map((v) => dot3(pl.n, v) - pl.d);
  const pts: V3[] = [];
  const add = (q: V3) => {
    if (!pts.some((r) => len3(sub3(r, q)) < 1e-7 * scale)) pts.push(q);
  };
  p.vertices.forEach((v, i) => {
    if (Math.abs(dist[i]!) <= eps) add(v);
  });
  for (const [a, b] of edges(p)) {
    const da = dist[a]!;
    const db = dist[b]!;
    if ((da > eps && db < -eps) || (da < -eps && db > eps)) {
      add(lerp3(p.vertices[a]!, p.vertices[b]!, da / (da - db)));
    }
  }
  if (pts.length < 3) return null;
  // Плоскость совпала с гранью — тоже сечение (сама грань).
  const c = centroid(pts);
  const ref = norm3(sub3(pts[0]!, c));
  const other = cross3(pl.n, ref);
  pts.sort((u, v) => {
    const a = sub3(u, c);
    const b = sub3(v, c);
    return Math.atan2(dot3(a, other), dot3(a, ref)) - Math.atan2(dot3(b, other), dot3(b, ref));
  });
  return { points: pts, area: polygonArea3(pts), sides: pts.length, type: polygonType(pts) };
}

export function sectionThrough(p: Polyhedron, a: EdgePoint, b: EdgePoint, c: EdgePoint): Section | null {
  const pl = planeThrough(edgePointPos(p, a), edgePointPos(p, b), edgePointPos(p, c));
  return pl ? sectionByPlane(p, pl) : null;
}

const close = (x: number, y: number, rel = 1e-6) => Math.abs(x - y) <= rel * Math.max(1, Math.abs(x), Math.abs(y));
const parallel = (u: V3, v: V3) => len3(cross3(u, v)) <= 1e-6 * len3(u) * len3(v);

/** Тип многоугольника сечения школьными словами. */
export function polygonType(pts: readonly V3[]): string {
  const n = pts.length;
  const side = (i: number) => sub3(pts[(i + 1) % n]!, pts[i]!);
  const L = Array.from({ length: n }, (_, i) => len3(side(i)));
  const allEq = L.every((l) => close(l, L[0]!));
  const right = (i: number) => Math.abs(dot3(side(i), side((i + 1) % n))) <= 1e-6 * L[i]! * L[(i + 1) % n]!;
  if (n === 3) {
    if (allEq) return 'равносторонний треугольник';
    const iso = close(L[0]!, L[1]!) || close(L[1]!, L[2]!) || close(L[0]!, L[2]!);
    const rt = right(0) || right(1) || right(2);
    if (rt && iso) return 'прямоугольный равнобедренный треугольник';
    if (rt) return 'прямоугольный треугольник';
    if (iso) return 'равнобедренный треугольник';
    return 'треугольник';
  }
  if (n === 4) {
    const p02 = parallel(side(0), side(2));
    const p13 = parallel(side(1), side(3));
    if (p02 && p13) {
      const rect = right(0);
      if (allEq) return rect ? 'квадрат' : 'ромб';
      return rect ? 'прямоугольник' : 'параллелограмм';
    }
    if (p02 || p13) return 'трапеция';
    return 'четырёхугольник';
  }
  const names: Record<number, string> = { 5: 'пятиугольник', 6: 'шестиугольник', 7: 'семиугольник', 8: 'восьмиугольник' };
  const base = names[n] ?? `${n}-угольник`;
  if (allEq) {
    const ang = Array.from({ length: n }, (_, i) => dot3(side(i), side((i + 1) % n)));
    if (ang.every((a) => close(a, ang[0]!))) return `правильный ${base}`;
  }
  return base;
}
