import { ballpointOutline, calligraphyOutline, pressureOutline, smoothPath, type Brush, type SP } from './strokes';

/** Контуры считаются один раз на массив точек: перенос, выделение и смена масштаба их не пересчитывают. */
const cache = new WeakMap<readonly SP[], Map<string, string>>();
function memo(pts: readonly SP[], key: string, make: () => string): string {
  let m = cache.get(pts);
  if (!m) cache.set(pts, (m = new Map()));
  let d = m.get(key);
  if (d === undefined) m.set(key, (d = make()));
  return d;
}

/** Как выглядит штрих данной кисти. Одно место для холста, предпросмотра и чужих штрихов. */
export function StrokeArt({ pts, color, width, brush, fill }: { pts: readonly SP[]; color: string; width: number; brush: Brush; fill?: string | null }) {
  const area = fill ? <path d={memo(pts, 'line', () => smoothPath(pts)) + 'Z'} fill={fill} fillOpacity={0.35} stroke="none" /> : null;
  switch (brush) {
    case 'highlighter':
      return <path d={memo(pts, 'line', () => smoothPath(pts))} fill="none" stroke={color} strokeOpacity={0.38} strokeWidth={width * 4} strokeLinecap="butt" strokeLinejoin="round" style={{ mixBlendMode: 'multiply' }} />;
    case 'pencil': {
      // Графит: ровная основа и поверх — неровный «зернистый» слой штрихами разной длины.
      // Раньше зерно давал SVG-фильтр (feTurbulence) — он пересчитывался при каждой перерисовке и тормозил большие доски.
      const d = memo(pts, 'line', () => smoothPath(pts));
      const w = Math.max(1, width * 0.8);
      return (
        <>
          {area}
          <path d={d} fill="none" stroke={color} strokeOpacity={0.62} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
          <path d={d} fill="none" stroke={color} strokeOpacity={0.4} strokeWidth={w * 0.6} strokeLinejoin="round" strokeDasharray={GRAIN_PENCIL} />
        </>
      );
    }
    case 'pastel': {
      // Пастель: широкая мягкая линия, плотность «рвётся» крупнее, чем у карандаша
      const d = memo(pts, 'line', () => smoothPath(pts));
      const w = width * 3;
      return (
        <>
          {area}
          <path d={d} fill="none" stroke={color} strokeOpacity={0.5} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
          <path d={d} fill="none" stroke={color} strokeOpacity={0.22} strokeWidth={w * 0.55} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={GRAIN_PASTEL} />
          <path d={d} fill="none" stroke={color} strokeOpacity={0.2} strokeWidth={w * 0.22} strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    }
    case 'fountain':
      return (
        <>
          {area}
          <path d={memo(pts, `f${width}`, () => calligraphyOutline(pts, width * 1.4))} fill={color} />
        </>
      );
    case 'ballpoint':
      return (
        <>
          {area}
          <path d={memo(pts, `b${width}`, () => ballpointOutline(pts, width))} fill={color} />
        </>
      );
    default:
      return (
        <>
          {area}
          <path d={memo(pts, `g${width}`, () => pressureOutline(pts, width))} fill={color} />
        </>
      );
  }
}

/** Неровный ритм зерна, px холста: штрих, просвет, штрих… — мелко и без заметного периода. */
const GRAIN = [2.1, 0.6, 1.0, 0.4, 3.4, 0.7, 1.5, 0.5, 0.8, 0.4, 2.7, 0.8];
const GRAIN_PENCIL = GRAIN.join(' ');
const GRAIN_PASTEL = GRAIN.map((k) => k * 2.2).join(' ');
