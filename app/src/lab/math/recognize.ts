import type { P2 } from './vec.ts';

/**
 * Распознавание фигуры по нарисованному от руки штриху (перо задержали
 * в конце): прямая, окружность или многоугольник по углам (Рамер — Дуглас — Пекер).
 */
export type Shape =
  | { kind: 'line'; a: P2; b: P2 }
  | { kind: 'circle'; c: P2; r: number }
  | { kind: 'polygon'; pts: P2[] };

/* ── Пороги распознавания прямой (подкручивать здесь, логика ниже) ──
   Все «px» — пиксели экрана: в мировые единицы их переводит масштаб
   доски (opts.px — сколько мировых единиц в одном пикселе экрана),
   поэтому при любом зуме штрих распознаётся одинаково. */

/** Изгиб, который ещё считается прямой: наибольшее отклонение точки
 *  от хорды, делённое на длину хорды. 0.03 — до 3 % длины → отрезок. */
export const LINE_MAX_BOW = 0.03;

/** Дрожание руки по типу ввода, px: прибавляется к допуску выше. Оно не
 *  зависит от длины штриха, поэтому без него короткая линия пальцем
 *  никогда бы не выпрямлялась. */
export const LINE_JITTER_PX: Record<'mouse' | 'pen' | 'touch', number> = {
  mouse: 1.5,
  pen: 1.5,
  touch: 3,
};

/** Сколько штрих может «пятиться» вдоль хорды (вернуться назад), в долях
 *  допуска изгиба: штрих туда-обратно по одной линии — не отрезок. */
export const LINE_MAX_BACKTRACK = 1;

/** Короче этого (по пути, px) штрих не распознаётся вовсе: это точка/клик. */
export const MIN_SHAPE_PX = 12;

/** Концы ближе этого (px, и не дальше 20 % размера) — фигура замкнута. */
export const CLOSED_PX = 14;

export interface RecognizeOpts {
  /** Мировых единиц в одном пикселе экрана (1 / zoom). */
  px?: number;
  /** PointerEvent.pointerType: от него — допуск на дрожание. */
  pointerType?: string;
}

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

/**
 * Прямая ли штрих. Проверка — по сырым точкам (до сглаживания): метрика
 * изгиба на сглаженных точках занижалась бы. Длину пути не сравниваем с
 * хордой: на плотных точках (getCoalescedEvents) дрожание в пиксель
 * удлиняет путь на треть, и ровная линия не проходила.
 */
export function isLine(pts: readonly P2[], opts: RecognizeOpts = {}): boolean {
  if (pts.length < 2) return false;
  const px = opts.px ?? 1;
  const a = pts[0]!;
  const b = pts[pts.length - 1]!;
  const chord = Math.hypot(b.x - a.x, b.y - a.y);
  if (chord < MIN_SHAPE_PX * px) return false;
  const jitter = LINE_JITTER_PX[opts.pointerType as keyof typeof LINE_JITTER_PX] ?? LINE_JITTER_PX.mouse;
  const tol = chord * LINE_MAX_BOW + jitter * px;
  const ux = (b.x - a.x) / chord;
  const uy = (b.y - a.y) / chord;
  let ahead = 0;
  const back = tol * LINE_MAX_BACKTRACK;
  for (const p of pts) {
    if (distToLine(p, a, b) > tol) return false;
    // Продвижение вдоль хорды: не уходить за концы и не возвращаться назад
    const t = (p.x - a.x) * ux + (p.y - a.y) * uy;
    if (t < -back || t > chord + back || t < ahead - back) return false;
    ahead = Math.max(ahead, t);
  }
  return true;
}

export function recognize(pts: readonly P2[], opts: RecognizeOpts = {}): Shape | null {
  if (pts.length < 3) return null;
  const px = opts.px ?? 1;
  const a = pts[0]!;
  const b = pts[pts.length - 1]!;
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y);
  if (len < MIN_SHAPE_PX * px) return null;
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const closed = Math.hypot(b.x - a.x, b.y - a.y) < Math.max(CLOSED_PX * px, size * 0.2);
  if (!closed) return isLine(pts, opts) ? { kind: 'line', a, b } : null;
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
