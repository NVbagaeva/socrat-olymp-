import { cross3, dot3, len3, sub3, type V3 } from './vec.ts';

export const distPoints = (a: V3, b: V3): number => len3(sub3(a, b));

/** Расстояние от точки до плоскости через a, b, c. */
export function distPointPlane(p: V3, a: V3, b: V3, c: V3): number {
  const n = cross3(sub3(b, a), sub3(c, a));
  return Math.abs(dot3(n, sub3(p, a))) / len3(n);
}

/** Расстояние от точки до прямой AB. */
export function distPointLine(p: V3, a: V3, b: V3): number {
  const ab = sub3(b, a);
  return len3(cross3(ab, sub3(p, a))) / len3(ab);
}

/** Расстояние между прямыми AB и CD (скрещивающимися или параллельными). */
export function distLines(a: V3, b: V3, c: V3, d: V3): number {
  const u = sub3(b, a);
  const v = sub3(d, c);
  const n = cross3(u, v);
  if (len3(n) < 1e-9 * len3(u) * len3(v)) return distPointLine(c, a, b);
  return Math.abs(dot3(n, sub3(c, a))) / len3(n);
}

/** Угол между прямыми, градусы 0…90. */
export function angleLines(a: V3, b: V3, c: V3, d: V3): number {
  const u = sub3(b, a);
  const v = sub3(d, c);
  const cos = Math.abs(dot3(u, v)) / (len3(u) * len3(v));
  return (Math.acos(Math.min(1, cos)) * 180) / Math.PI;
}

/** Угол между прямой AB и плоскостью через c, d, e, градусы 0…90. */
export function angleLinePlane(a: V3, b: V3, c: V3, d: V3, e: V3): number {
  const u = sub3(b, a);
  const n = cross3(sub3(d, c), sub3(e, c));
  const s = Math.abs(dot3(u, n)) / (len3(u) * len3(n));
  return (Math.asin(Math.min(1, s)) * 180) / Math.PI;
}

/** Угол между плоскостями, градусы 0…90. */
export function anglePlanes(a: V3, b: V3, c: V3, d: V3, e: V3, f: V3): number {
  const n1 = cross3(sub3(b, a), sub3(c, a));
  const n2 = cross3(sub3(e, d), sub3(f, d));
  const cos = Math.abs(dot3(n1, n2)) / (len3(n1) * len3(n2));
  return (Math.acos(Math.min(1, cos)) * 180) / Math.PI;
}
