import { EPS, cross2, dist2, dot2, len2, sub2, type P2 } from './vec.ts';

/** Ориентированная площадь (формула шнурования). */
export function signedArea(pts: readonly P2[]): number {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    s += a.x * b.y - a.y * b.x;
  }
  return s / 2;
}
export const polygonArea = (pts: readonly P2[]): number => Math.abs(signedArea(pts));

export function perimeter(pts: readonly P2[]): number {
  let s = 0;
  for (let i = 0; i < pts.length; i++) s += dist2(pts[i]!, pts[(i + 1) % pts.length]!);
  return s;
}

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

/** Узлы сетки на границе многоугольника с целыми вершинами. */
export function boundaryLatticePoints(pts: readonly P2[]): number {
  let b = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const c = pts[(i + 1) % pts.length]!;
    b += gcd(Math.round(c.x - a.x), Math.round(c.y - a.y));
  }
  return b;
}

/** Узлы строго внутри (из формулы Пика: S = В + Г/2 − 1). */
export function interiorLatticePoints(pts: readonly P2[]): number {
  const s = polygonArea(pts);
  const b = boundaryLatticePoints(pts);
  return Math.round(s - b / 2 + 1);
}

/** Площадь по формуле Пика, считая узлы прямым перебором (независимая проверка). */
export function pickArea(pts: readonly P2[]): { inner: number; border: number; area: number } {
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  let inner = 0;
  let border = 0;
  for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const where = pointInPolygon({ x, y }, pts);
      if (where === 'border') border++;
      else if (where === 'inside') inner++;
    }
  }
  return { inner, border, area: inner + border / 2 - 1 };
}

export function onSegment(p: P2, a: P2, b: P2, eps = 1e-7): boolean {
  const ab = sub2(b, a);
  const ap = sub2(p, a);
  if (Math.abs(cross2(ab, ap)) > eps * Math.max(1, len2(ab))) return false;
  const t = dot2(ap, ab);
  return t >= -eps && t <= dot2(ab, ab) + eps;
}

export function pointInPolygon(p: P2, pts: readonly P2[]): 'inside' | 'border' | 'outside' {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i]!;
    const b = pts[j]!;
    if (onSegment(p, a, b)) return 'border';
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside ? 'inside' : 'outside';
}

/** Угол AOB в градусах, 0…180. */
export function angleDeg(a: P2, o: P2, b: P2): number {
  const u = sub2(a, o);
  const v = sub2(b, o);
  const l = len2(u) * len2(v);
  if (l < EPS) return 0;
  return (Math.acos(Math.max(-1, Math.min(1, dot2(u, v) / l))) * 180) / Math.PI;
}

/** Направленный угол от луча OA к лучу OB против часовой (экранные y вниз учитывать снаружи), 0…360. */
export function directedAngleDeg(a: P2, o: P2, b: P2): number {
  const t1 = Math.atan2(a.y - o.y, a.x - o.x);
  const t2 = Math.atan2(b.y - o.y, b.x - o.x);
  let d = ((t2 - t1) * 180) / Math.PI;
  d = ((d % 360) + 360) % 360;
  return d;
}

/** Пересечение прямых AB и CD (null, если параллельны). */
export function lineIntersection(a: P2, b: P2, c: P2, d: P2): P2 | null {
  const r = sub2(b, a);
  const s = sub2(d, c);
  const den = cross2(r, s);
  if (Math.abs(den) < EPS) return null;
  const t = cross2(sub2(c, a), s) / den;
  return { x: a.x + r.x * t, y: a.y + r.y * t };
}

/** Проекция точки на прямую AB. */
export function projectOnLine(p: P2, a: P2, b: P2): P2 {
  const ab = sub2(b, a);
  const l = dot2(ab, ab);
  if (l < EPS) return a;
  const t = dot2(sub2(p, a), ab) / l;
  return { x: a.x + ab.x * t, y: a.y + ab.y * t };
}

export function distToSegment(p: P2, a: P2, b: P2): number {
  const ab = sub2(b, a);
  const l = dot2(ab, ab);
  const t = l < EPS ? 0 : Math.max(0, Math.min(1, dot2(sub2(p, a), ab) / l));
  return dist2(p, { x: a.x + ab.x * t, y: a.y + ab.y * t });
}

export interface Circle {
  c: P2;
  r: number;
}

export function circumcircle(a: P2, b: P2, c: P2): Circle | null {
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
  if (Math.abs(d) < EPS) return null;
  const a2 = a.x * a.x + a.y * a.y;
  const b2 = b.x * b.x + b.y * b.y;
  const c2 = c.x * c.x + c.y * c.y;
  const x = (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / d;
  const y = (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d;
  return { c: { x, y }, r: dist2({ x, y }, a) };
}

export function incircle(a: P2, b: P2, c: P2): Circle | null {
  const la = dist2(b, c);
  const lb = dist2(a, c);
  const lc = dist2(a, b);
  const p = la + lb + lc;
  if (p < EPS) return null;
  const center = {
    x: (la * a.x + lb * b.x + lc * c.x) / p,
    y: (la * a.y + lb * b.y + lc * c.y) / p,
  };
  const s = polygonArea([a, b, c]);
  return { c: center, r: (2 * s) / p };
}

/** Основание биссектрисы из A на BC (делит BC в отношении AB:AC). */
export function bisectorFoot(a: P2, b: P2, c: P2): P2 {
  const lb = dist2(a, b);
  const lc = dist2(a, c);
  const t = lb / (lb + lc);
  return { x: b.x + (c.x - b.x) * t, y: b.y + (c.y - b.y) * t };
}

/** Вершины правильного n-угольника с радиусом описанной окружности r. */
export function regularPolygon(n: number, r: number, start = -Math.PI / 2): P2[] {
  return Array.from({ length: n }, (_, i) => {
    const t = start + (2 * Math.PI * i) / n;
    return { x: r * Math.cos(t), y: r * Math.sin(t) };
  });
}

/** Точки пересечения двух окружностей. */
export function circlesIntersection(c1: Circle, c2: Circle): P2[] {
  const d = dist2(c1.c, c2.c);
  if (d < EPS || d > c1.r + c2.r + EPS || d < Math.abs(c1.r - c2.r) - EPS) return [];
  const a = (c1.r * c1.r - c2.r * c2.r + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, c1.r * c1.r - a * a));
  const ux = (c2.c.x - c1.c.x) / d;
  const uy = (c2.c.y - c1.c.y) / d;
  const mx = c1.c.x + ux * a;
  const my = c1.c.y + uy * a;
  if (h < 1e-9) return [{ x: mx, y: my }];
  return [
    { x: mx - uy * h, y: my + ux * h },
    { x: mx + uy * h, y: my - ux * h },
  ];
}
