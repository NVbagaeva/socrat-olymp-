import type { V3 } from './vec';

/**
 * Камера 3D-фигуры доски: ракурс (yaw, pitch) и масштаб. Камера ходит по
 * сфере вокруг центра сцены. Наклон не упирается в полюс: «верх» экрана
 * берётся из самого ракурса (производная по наклону), поэтому фигуру можно
 * перевернуть через верх, а вид сверху — ровно сверху.
 */
export interface Rakurs {
  yaw: number;
  pitch: number;
  zoom: number;
}

/** Направление от центра к камере и «верх» экрана — единичные, взаимно перпендикулярны. */
export function napravlenie(yaw: number, pitch: number): { dir: V3; up: V3 } {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  return { dir: [cp * cy, cp * sy, sp], up: [-sp * cy, -sp * sy, cp] };
}

/** Наклон в (−π, π]: после оборота через полюс число не растёт без конца. */
export function normNaklon(p: number): number {
  const t = 2 * Math.PI;
  const r = ((((p + Math.PI) % t) + t) % t) - Math.PI;
  return r === -Math.PI ? Math.PI : r;
}

export const ZUM_MIN = 0.4;
export const ZUM_MAX = 4;
export const zum = (z: number): number => Math.min(ZUM_MAX, Math.max(ZUM_MIN, z));

/**
 * Поворот перетаскиванием на (dx, dy) пикселей. Вверх ногами (камера за
 * полюсом) горизонтальное движение крутит в обратную сторону — иначе
 * фигура едет против пальца.
 */
export function povernut(r: { yaw: number; pitch: number }, dx: number, dy: number): { yaw: number; pitch: number } {
  const znak = Math.cos(r.pitch) < 0 ? -1 : 1;
  return { yaw: r.yaw - dx * 0.01 * znak, pitch: normNaklon(r.pitch + dy * 0.01) };
}

/** Стандартные виды. Спереди и сверху ось x идёт вправо; сбоку — ось y. */
export const VIDY = {
  sbros: { yaw: -0.95, pitch: 0.42, zoom: 1 },
  speredi: { yaw: -Math.PI / 2, pitch: 0 },
  sverhu: { yaw: -Math.PI / 2, pitch: Math.PI / 2 },
  sboku: { yaw: 0, pitch: 0 },
} as const;

/** Шаг делений оси: 1, 2 или 5 · 10ᵏ, чтобы на длину пришлось 2–5 делений. */
export function shagOsi(dlina: number): number {
  const syroy = dlina / 4;
  const k = 10 ** Math.floor(Math.log10(syroy));
  for (const m of [1, 2, 5, 10]) if (m * k >= syroy) return m * k;
  return 10 * k;
}
