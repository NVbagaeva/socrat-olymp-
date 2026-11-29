/** Векторы на плоскости и в пространстве. */
export interface P2 {
  x: number;
  y: number;
}
export type V3 = [number, number, number];

export const EPS = 1e-9;

export const p2 = (x: number, y: number): P2 => ({ x, y });
export const add2 = (a: P2, b: P2): P2 => ({ x: a.x + b.x, y: a.y + b.y });
export const sub2 = (a: P2, b: P2): P2 => ({ x: a.x - b.x, y: a.y - b.y });
export const mul2 = (a: P2, k: number): P2 => ({ x: a.x * k, y: a.y * k });
export const dot2 = (a: P2, b: P2): number => a.x * b.x + a.y * b.y;
export const cross2 = (a: P2, b: P2): number => a.x * b.y - a.y * b.x;
export const len2 = (a: P2): number => Math.hypot(a.x, a.y);
export const dist2 = (a: P2, b: P2): number => Math.hypot(a.x - b.x, a.y - b.y);
export const lerp2 = (a: P2, b: P2, t: number): P2 => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});
export const rot2 = (a: P2, ang: number): P2 => {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  return { x: a.x * c - a.y * s, y: a.x * s + a.y * c };
};

export const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul3 = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot3 = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross3 = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const len3 = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const norm3 = (a: V3): V3 => {
  const l = len3(a);
  return l < EPS ? [0, 0, 0] : mul3(a, 1 / l);
};
export const lerp3 = (a: V3, b: V3, t: number): V3 => add3(a, mul3(sub3(b, a), t));

/** Поворот точки p вокруг оси (o, единичный u) на угол ang (Родриг). */
export function rotateAround(p: V3, o: V3, u: V3, ang: number): V3 {
  const v = sub3(p, o);
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const r = add3(add3(mul3(v, c), mul3(cross3(u, v), s)), mul3(u, dot3(u, v) * (1 - c)));
  return add3(o, r);
}

/** Округление для показа: 2.0000001 → 2. */
export function round(x: number, digits = 2): number {
  const k = 10 ** digits;
  const r = Math.round(x * k) / k;
  return Object.is(r, -0) ? 0 : r;
}

/** Число по-русски: десятичная запятая. */
export function fmt(x: number, digits = 2): string {
  return String(round(x, digits)).replace('.', ',').replace('-', '−');
}
