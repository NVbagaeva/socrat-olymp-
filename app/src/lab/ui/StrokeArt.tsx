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
    case 'pencil':
      return (
        <>
          {area}
          <path d={memo(pts, 'line', () => smoothPath(pts))} fill="none" stroke={color} strokeOpacity={0.85} strokeWidth={Math.max(1, width * 0.8)} strokeLinecap="round" strokeLinejoin="round" filter="url(#lab-f-pencil)" />
        </>
      );
    case 'pastel':
      return (
        <>
          {area}
          <path d={memo(pts, 'line', () => smoothPath(pts))} fill="none" stroke={color} strokeOpacity={0.8} strokeWidth={width * 3} strokeLinecap="round" strokeLinejoin="round" filter="url(#lab-f-pastel)" />
        </>
      );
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

/** Фильтры фактуры: карандаш — зерно, пастель — рваный край. Лежат в слое объектов, чтобы попадать в PNG. */
export function BrushFilters() {
  return (
    <defs>
      <filter id="lab-f-pencil" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="3" result="n" />
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.3" result="grain" />
        <feComposite in="SourceGraphic" in2="grain" operator="in" result="g" />
        <feDisplacementMap in="g" in2="n" scale="1.2" />
      </filter>
      <filter id="lab-f-pastel" x="-20%" y="-20%" width="140%" height="140%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="7" result="n" />
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.7" result="grain" />
        <feComposite in="SourceGraphic" in2="grain" operator="in" result="g" />
        <feDisplacementMap in="g" in2="n" scale="4" />
      </filter>
    </defs>
  );
}
