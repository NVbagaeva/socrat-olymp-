import { LC } from '../../core/colors.ts';
import { add3, mul3, type V3 } from '../../math/vec.ts';
import { napravlenie, shagOsi, zum } from '../../math/kamera.ts';
import type { SceneSpec } from './Solid3D';

/**
 * Кадр 3D-фигуры без three.js: где тело, оси, рамка прямых и откуда
 * смотрит камера. Один расчёт и для экрана (Solid3D.tsx), и для чертежа
 * в SVG (chertezhSvg.ts) — картинка в файле та же, что на доске.
 */

export function center(spec: SceneSpec): { c: V3; r: number } {
  if (spec.poly) {
    const vs = spec.poly.vertices;
    const min = [0, 1, 2].map((k) => Math.min(...vs.map((v) => v[k]!)));
    const max = [0, 1, 2].map((k) => Math.max(...vs.map((v) => v[k]!)));
    const c: V3 = [(min[0]! + max[0]!) / 2, (min[1]! + max[1]!) / 2, (min[2]! + max[2]!) / 2];
    const r = Math.max(...vs.map((v) => Math.hypot(v[0] - c[0], v[1] - c[1], v[2] - c[2])));
    return { c, r };
  }
  const rd = spec.round;
  // Пустое пространство: начало координат в центре
  if (!rd) return { c: [0, 0, 0], r: 1.6 };
  const hh = rd.kind === 'sphere' ? rd.r : rd.h / 2;
  return { c: [0, 0, hh], r: Math.hypot(rd.r, hh) };
}

/** Габарит тела (без тела — null). */
export function gabarit(spec: SceneSpec): { min: V3; max: V3 } | null {
  if (spec.poly) {
    const vs = spec.poly.vertices;
    const min = [0, 1, 2].map((k) => Math.min(...vs.map((v) => v[k]!))) as V3;
    const max = [0, 1, 2].map((k) => Math.max(...vs.map((v) => v[k]!))) as V3;
    return { min, max };
  }
  const rd = spec.round;
  if (!rd) return null;
  return { min: [-rd.r, -rd.r, 0], max: [rd.r, rd.r, rd.kind === 'sphere' ? 2 * rd.r : rd.h] };
}

/**
 * Оси как на школьном чертеже: положительные полуоси выходят за тело,
 * отрицательные — короткие. В пустом пространстве — симметрично.
 * plus и minus — концы осей (minus < 0), shag — шаг делений.
 */
export function osiSceny(spec: SceneSpec): { plus: number; minus: number; shag: number } {
  const g = gabarit(spec);
  if (!g) return { plus: 1.5, minus: -1.5, shag: shagOsi(1.5) };
  const S = Math.max(g.max[0] - g.min[0], g.max[1] - g.min[1], g.max[2] - g.min[2]);
  const plus = Math.max(0, ...g.max) + 0.35 * S;
  const minus = Math.min(0, ...g.min) - 0.25 * S;
  return { plus, minus, shag: shagOsi(plus) };
}

export const CVET_OSI = [LC.crimson, LC.green, LC.blue] as const;

/** Деления на осях: точки без нуля, не у самых концов. */
export function deleniya(o: { plus: number; minus: number; shag: number }): number[] {
  const out: number[] = [];
  for (let k = 1; k * o.shag <= o.plus * 0.92; k++) out.push(k * o.shag);
  for (let k = 1; -k * o.shag >= o.minus * 0.92; k++) out.push(-k * o.shag);
  return out;
}

/** Что держит в кадре камера: тело, а с осями — и концы осей. */
export function kadr(spec: SceneSpec): { c: V3; r: number } {
  const t = center(spec);
  if (!spec.osi) return t;
  const o = osiSceny(spec);
  const tochki: V3[] = [];
  for (let a = 0; a < 3; a++)
    for (const v of [o.plus, o.minus]) tochki.push([a === 0 ? v : 0, a === 1 ? v : 0, a === 2 ? v : 0]);
  const g = gabarit(spec);
  if (g) tochki.push(g.min, g.max);
  const min = [0, 1, 2].map((k) => Math.min(...tochki.map((v) => v[k]!)));
  const max = [0, 1, 2].map((k) => Math.max(...tochki.map((v) => v[k]!)));
  const c: V3 = [(min[0]! + max[0]!) / 2, (min[1]! + max[1]!) / 2, (min[2]! + max[2]!) / 2];
  const r = Math.max(
    ...tochki.map((v) => Math.hypot(v[0] - c[0], v[1] - c[1], v[2] - c[2])),
    t.r + Math.hypot(t.c[0] - c[0], t.c[1] - c[1], t.c[2] - c[2]),
  );
  // Оси — тонкие линии к краям, тело — в середине: чуть плотнее кадр
  return { c, r: r * 0.9 };
}

/**
 * Рамка сцены, которой обрезаны прямые и лучи: тело (или оси пустого
 * пространства) с полями, с осями и всеми точками построений.
 */
export function ramka(spec: SceneSpec): { min: V3; max: V3 } {
  const tochki: V3[] = spec.tochki.map((t) => t.p);
  for (const l of spec.linii) {
    tochki.push(l.g.o);
    if (Number.isFinite(l.g.t1)) tochki.push(add3(l.g.o, mul3(l.g.d, l.g.t1)));
    if (l.g.osnovanie) tochki.push(l.g.osnovanie.h);
  }
  const g = gabarit(spec);
  if (g) tochki.push(g.min, g.max);
  if (spec.osi || !g) {
    const o = osiSceny(spec);
    tochki.push([o.minus, o.minus, o.minus], [o.plus, o.plus, o.plus]);
  }
  const min = [0, 1, 2].map((k) => Math.min(...tochki.map((v) => v[k]!))) as V3;
  const max = [0, 1, 2].map((k) => Math.max(...tochki.map((v) => v[k]!))) as V3;
  const S = g ? Math.max(g.max[0] - g.min[0], g.max[1] - g.min[1], g.max[2] - g.min[2]) : 1;
  const pole = 0.3 * S;
  return { min: [min[0] - pole, min[1] - pole, min[2] - pole], max: [max[0] + pole, max[1] + pole, max[2] + pole] };
}

/** Угол обзора камеры по вертикали, градусы. */
export const FOV = 28;

export interface Kamera {
  /** Куда смотрит камера и где глаз. */
  c: V3;
  glaz: V3;
  dist: number;
  /** Направление от центра к глазу и «верх» экрана — единичные. */
  dir: V3;
  up: V3;
  fov: number;
}

export function kameraSceny(spec: Pick<SceneSpec, 'poly' | 'round' | 'osi' | 'unfold' | 'zoom' | 'yaw' | 'pitch'>, _w: number, _h: number): Kamera {
  const { c, r } = kadr(spec as SceneSpec);
  // При развёртке объект растёт — отодвигаем камеру
  const k = 1 + spec.unfold * 1.4;
  const dist = ((r * k) / Math.sin((FOV * Math.PI) / 360)) * 1.08;
  const { dir, up } = napravlenie(spec.yaw, spec.pitch);
  /* Масштаб — уже угол обзора, а не камера ближе: подойди камера к телу,
     перспектива исказила бы его (цилиндр — в усечённый конус) и края
     ушли бы за окно. Так фигура только крупнее, форма та же. */
  const fov = (2 * Math.atan(Math.tan((FOV * Math.PI) / 360) / zum(spec.zoom || 1)) * 180) / Math.PI;
  return { c, glaz: add3(c, mul3(dir, dist)), dist, dir, up, fov };
}
