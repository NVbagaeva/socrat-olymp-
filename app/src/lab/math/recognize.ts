import type { P2 } from './vec.ts';

/**
 * Распознавание фигуры по нарисованному от руки штриху (перо задержали
 * в конце): прямая, окружность или многоугольник по углам (Рамер — Дуглас — Пекер).
 */
export type Shape =
  | { kind: 'line'; a: P2; b: P2 }
  | { kind: 'circle'; c: P2; r: number }
  | { kind: 'polygon'; pts: P2[] };

function distToLine(p: P2, a: P2, b: P2) {
  const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return Math.abs((b.x - a.x) * (a.y - p.y) - (a.x - p.x) * (b.y - a.y)) / l;
}

export function rdp(pts: readonly P2[], eps: number): P2[] {
  if (pts.length < 3) return [...pts];
  let idx = 0;
  let dmax = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = distToLine(pts[i]!, pts[0]!, pts[pts.length - 1]!);
    if (d > dmax) {
      dmax = d;
      idx = i;
    }
  }
  if (dmax <= eps) return [pts[0]!, pts[pts.length - 1]!];
  const left = rdp(pts.slice(0, idx + 1), eps);
  const right = rdp(pts.slice(idx), eps);
  return [...left.slice(0, -1), ...right];
}

export function recognize(pts: readonly P2[]): Shape | null {
  if (pts.length < 3) return null;
  const a = pts[0]!;
  const b = pts[pts.length - 1]!;
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y);
  if (len < 12) return null;
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const closed = Math.hypot(b.x - a.x, b.y - a.y) < Math.max(14, size * 0.2);
  if (!closed) {
    const dev = Math.max(...pts.map((p) => distToLine(p, a, b)));
    const chord = Math.hypot(b.x - a.x, b.y - a.y);
    if (dev < Math.max(6, chord * 0.06) && len < chord * 1.25) return { kind: 'line', a, b };
    return null;
  }
  // Окружность: расстояния до центра почти одинаковы
  const c = { x: xs.reduce((s, x) => s + x, 0) / xs.length, y: ys.reduce((s, y) => s + y, 0) / ys.length };
  const ds = pts.map((p) => Math.hypot(p.x - c.x, p.y - c.y));
  const r = ds.reduce((s, d) => s + d, 0) / ds.length;
  const sd = Math.sqrt(ds.reduce((s, d) => s + (d - r) ** 2, 0) / ds.length);
  // Замкнутый контур: делим в самой дальней от начала точке и упрощаем половины
  const ring = [...pts.slice(0, -1), a];
  let far = 0;
  ring.forEach((p, i) => {
    if (Math.hypot(p.x - a.x, p.y - a.y) > Math.hypot(ring[far]!.x - a.x, ring[far]!.y - a.y)) far = i;
  });
  const eps = size * 0.09;
  const poly = [...rdp(ring.slice(0, far + 1), eps).slice(0, -1), ...rdp(ring.slice(far), eps)];
  const corners = poly.length - 1;
  if (sd / r < 0.12 && corners > 5) return { kind: 'circle', c, r };
  if (corners >= 3 && corners <= 8) return { kind: 'polygon', pts: poly.slice(0, -1) };
  if (sd / r < 0.18) return { kind: 'circle', c, r };
  return null;
}
