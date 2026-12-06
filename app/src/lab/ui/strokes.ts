import type { P2 } from '../math/vec';
import { dashArray, type Dash } from '../tools/kit';

/** Точка штриха: x, y и нажим 0…1. */
export type SP = [number, number, number];

/** Сглаживание: скользящее среднее (ширина окна k) с сохранением концов. */
export function smooth(pts: SP[], k = 2): SP[] {
  if (pts.length < 3) return pts;
  return pts.map((p, i) => {
    if (i === 0 || i === pts.length - 1) return p;
    let sx = 0;
    let sy = 0;
    let sp = 0;
    let n = 0;
    for (let j = Math.max(0, i - k); j <= Math.min(pts.length - 1, i + k); j++) {
      sx += pts[j]![0];
      sy += pts[j]![1];
      sp += pts[j]![2];
      n++;
    }
    return [sx / n, sy / n, sp / n];
  });
}

/**
 * Сглаживание готового штриха с оглядкой на плотность точек. Медленное
 * письмо даёт точки через 1–3 px, и в них сидит дрожь пальца — её
 * усредняем. Быстрое письмо даёт редкие точки (10–30 px): каждая из них
 * — настоящее место пера, и усреднение срезало бы дуги и углы букв,
 * поэтому такие точки остаются на месте. unit — мировых единиц в 1 px экрана.
 */
export function settle(pts: SP[], unit: number): SP[] {
  if (pts.length < 3) return pts;
  const CALM = 6 * unit;
  return pts.map((p, i) => {
    if (i === 0 || i === pts.length - 1) return p;
    const a = pts[i - 1]!;
    const b = pts[i + 1]!;
    const gap = (Math.hypot(p[0] - a[0], p[1] - a[1]) + Math.hypot(b[0] - p[0], b[1] - p[1])) / 2;
    if (gap >= CALM) return p;
    let sx = 0;
    let sy = 0;
    let sp = 0;
    let n = 0;
    for (let j = Math.max(0, i - 2); j <= Math.min(pts.length - 1, i + 2); j++) {
      sx += pts[j]![0];
      sy += pts[j]![1];
      sp += pts[j]![2];
      n++;
    }
    const w = 1 - gap / CALM;
    return [p[0] + (sx / n - p[0]) * w, p[1] + (sy / n - p[1]) * w, p[2] + (sp / n - p[2]) * w];
  });
}

/** Прореживание: точки ближе minDist выбрасываются. */
export function thin(pts: SP[], minDist: number): SP[] {
  const out: SP[] = [];
  for (const p of pts) {
    const l = out[out.length - 1];
    if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) >= minDist) out.push(p);
  }
  const last = pts[pts.length - 1];
  if (last && out[out.length - 1] !== last) out.push(last);
  return out;
}

/** Плавный путь через середины отрезков (квадратичные Безье). */
export function smoothPath(pts: readonly SP[] | readonly P2[]): string {
  const P = (pts as readonly (SP | P2)[]).map((p) => (Array.isArray(p) ? { x: p[0], y: p[1] } : p));
  if (!P.length) return '';
  if (P.length === 1) return `M${P[0]!.x} ${P[0]!.y}l0.01 0`;
  let d = `M${P[0]!.x.toFixed(1)} ${P[0]!.y.toFixed(1)}`;
  for (let i = 1; i < P.length - 1; i++) {
    const a = P[i]!;
    const b = P[i + 1]!;
    d += `Q${a.x.toFixed(1)} ${a.y.toFixed(1)} ${((a.x + b.x) / 2).toFixed(1)} ${((a.y + b.y) / 2).toFixed(1)}`;
  }
  const l = P[P.length - 1]!;
  d += `L${l.x.toFixed(1)} ${l.y.toFixed(1)}`;
  return d;
}

/** Контур штриха переменной ширины (нажим стилуса) — заливаемый многоугольник. */
export function pressureOutline(pts: readonly SP[], width: number): string {
  if (pts.length < 2) {
    const p = pts[0];
    if (!p) return '';
    const r = (width * (0.5 + p[2])) / 2;
    return `M${p[0] - r} ${p[1]}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  }
  const left: P2[] = [];
  const right: P2[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[Math.min(pts.length - 1, i + 1)]!;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const r = (width * (0.35 + pts[i]![2] * 1.1)) / 2;
    const nx = (-dy / l) * r;
    const ny = (dx / l) * r;
    left.push({ x: pts[i]![0] + nx, y: pts[i]![1] + ny });
    right.push({ x: pts[i]![0] - nx, y: pts[i]![1] - ny });
  }
  return smoothPath(left) + 'L' + smoothPath(right.reverse()).slice(1) + 'Z';
}

export type Brush = 'gel' | 'ballpoint' | 'fountain' | 'pencil' | 'pastel' | 'highlighter';

export const BRUSHES: { id: Brush; title: string }[] = [
  { id: 'gel', title: 'Гелевая ручка' },
  { id: 'ballpoint', title: 'Шариковая ручка' },
  { id: 'fountain', title: 'Перо (каллиграфия)' },
  { id: 'pencil', title: 'Карандаш' },
  { id: 'pastel', title: 'Пастель' },
  { id: 'highlighter', title: 'Текстовыделитель' },
];

/** Контур с шириной из функции (нажим, направление). */
export function outlineBy(pts: readonly SP[], w: (i: number, dx: number, dy: number) => number): string {
  if (pts.length < 2) {
    const p = pts[0];
    if (!p) return '';
    const r = w(0, 1, 0) / 2;
    return `M${p[0] - r} ${p[1]}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  }
  const left: P2[] = [];
  const right: P2[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[Math.min(pts.length - 1, i + 1)]!;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const r = w(i, dx / l, dy / l) / 2;
    left.push({ x: pts[i]![0] - (dy / l) * r, y: pts[i]![1] + (dx / l) * r });
    right.push({ x: pts[i]![0] + (dy / l) * r, y: pts[i]![1] - (dx / l) * r });
  }
  return smoothPath(left) + 'L' + smoothPath(right.reverse()).slice(1) + 'Z';
}

/** Перо с плоским срезом под 45°: тонко вдоль среза, широко поперёк. */
export function calligraphyOutline(pts: readonly SP[], width: number): string {
  const nx = Math.cos(-Math.PI / 4);
  const ny = Math.sin(-Math.PI / 4);
  return outlineBy(pts, (i, dx, dy) => width * (0.25 + 1.6 * Math.abs(dx * ny - dy * nx)) * (0.7 + 0.6 * pts[i]![2]));
}

/** Шариковая ручка: почти ровная линия, нажим влияет слабо. */
export function ballpointOutline(pts: readonly SP[], width: number): string {
  return outlineBy(pts, (i) => width * 0.75 * (0.85 + 0.3 * pts[i]![2]));
}

/** Неровный ритм зерна карандаша и пастели, px холста: штрих, просвет, штрих… — мелко и без заметного периода. */
export const GRAIN_PENCIL = [2.1, 0.6, 1.0, 0.4, 3.4, 0.7, 1.5, 0.5, 0.8, 0.4, 2.7, 0.8];
export const GRAIN_PASTEL = GRAIN_PENCIL.map((k) => k * 2.2);

/** Вид линии пера: сплошная, пунктир, точки, штрихпунктир — те же, что у отрезков. */
export type StrokeDash = Dash;
export const isDashed = (d: StrokeDash | undefined): d is Exclude<StrokeDash, 'solid'> => !!d && d !== 'solid';

/** Раскладка штрихов и пробелов для canvas (в единицах, где толщина линии — w). */
export function dashPattern(d: StrokeDash | undefined, w: number): number[] {
  return dashArray(d, w)?.split(' ').map(Number) ?? [];
}

/**
 * Пунктирное перо — ровная линия: нажим не меняет толщину, иначе штрихи
 * разной ширины выглядят как обрывки. Толщина и прозрачность — по кисти.
 */
export function dashedLine(brush: Brush, width: number): { w: number; alpha: number } {
  switch (brush) {
    case 'highlighter':
      return { w: width * 4, alpha: 0.38 };
    case 'pastel':
      return { w: width * 3, alpha: 0.5 };
    case 'pencil':
      return { w: Math.max(1, width * 0.8), alpha: 0.62 };
    default:
      return { w: width, alpha: 1 };
  }
}

/** То же для SVG: строка stroke-dasharray. */
export const dashArrayOf = (d: StrokeDash | undefined, w: number) => dashArray(d, w);
