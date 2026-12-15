import type { Brush, SP, StrokeDash } from './strokes';

/** Ширина линии кисти на экране — те же формулы, что у контуров в strokes.ts. */
export function widthAt(s: { width: number; zoom: number; brush: Brush }, pressure: number, dx: number, dy: number): number {
  const w = s.width * s.zoom;
  switch (s.brush) {
    case 'highlighter':
      return w * 4;
    case 'pastel':
      return w * 3;
    case 'pencil':
      return Math.max(1, w * 0.8);
    case 'ballpoint':
      return w * 0.75 * (0.85 + 0.3 * pressure);
    case 'fountain': {
      const n = Math.SQRT1_2;
      return w * 1.4 * (0.25 + 1.6 * Math.abs(dx * -n - dy * n)) * (0.7 + 0.6 * pressure);
    }
    default:
      return w * (0.35 + pressure * 1.1);
  }
}

/** У прямой остаются только концы. До потери точек фиксируем среднюю
 * толщину штриха в единицах доски, чтобы поворот её уже не менял.
 * Маркер расширяет сам StrokeArt, пунктир не зависит от нажима. */
export function straightWidth(pts: readonly SP[], brush: Brush, width: number, dash?: StrokeDash): number {
  if (pts.length < 2 || brush === 'highlighter') return width;
  if (dash && dash !== 'solid' && brush !== 'pencil' && brush !== 'pastel') return width;
  const dx = pts[pts.length - 1]![0] - pts[0]![0];
  const dy = pts[pts.length - 1]![1] - pts[0]![1];
  const length = Math.hypot(dx, dy) || 1;
  const pressure = pts.reduce((sum, p) => sum + p[2], 0) / pts.length;
  return widthAt({ brush, width, zoom: 1 }, pressure, dx / length, dy / length);
}
