/**
 * Геометрия плана участка: площади, плитка, контур дома, расстояние
 * между объектами. Всё считается из данных плана (tipy.ts) — и
 * рисунок, и ответы берут числа отсюда.
 *
 * Мелкая сетка — полклетки (1 м при клетке 2 м): так лежат дорожки
 * шириной 1 м и уступы домов, поэтому объединения и контуры считаются
 * на ней точно, без дробей с хвостами.
 */

import type { Obekt, Plan, Pryamougolnik } from './tipy';

/** Шаг мелкой сетки, в клетках. */
const SHAG = 0.5;

/** Площадь набора прямоугольников без наложений, в клетках. */
export function kletok(chasti: readonly Pryamougolnik[]): number {
  return chasti.reduce((s, [, , w, h]) => s + w * h, 0);
}

/** Клетки в м²: площадь клетки — kletka². */
export function m2(plan: Plan, kl: number): number {
  return Math.round(kl * plan.kletka * plan.kletka * 1e6) / 1e6;
}

export function obekt(plan: Plan, id: string): Obekt {
  const o = plan.obekty.find((x) => x.id === id);
  if (o === undefined) throw new Error(`План ${plan.id}: нет объекта ${id}`);
  return o;
}

/** Ячейки мелкой сетки, покрытые прямоугольниками: «i:j». */
export function yacheyki(chasti: readonly Pryamougolnik[]): Set<string> {
  const out = new Set<string>();
  for (const [x, y, w, h] of chasti) {
    const i0 = Math.round(x / SHAG);
    const j0 = Math.round(y / SHAG);
    for (let j = j0; j < j0 + Math.round(h / SHAG); j += 1) {
      for (let i = i0; i < i0 + Math.round(w / SHAG); i += 1) out.add(`${i}:${j}`);
    }
  }
  return out;
}

/** Площадь объединения прямоугольников (наложения — один раз), в клетках. */
export function kletokObedineniya(chasti: readonly Pryamougolnik[]): number {
  return yacheyki(chasti).size * SHAG * SHAG;
}

/* ── Дорожки ──────────────────────────────────────────────────── */

export interface Dorozhki {
  /** Длины прямых участков, м — по порядку данных. */
  dliny: number[];
  /** Сумма длин, м. */
  summa: number;
  /** Площадь перекрёстков, посчитанных дважды, м². */
  povtor: number;
  /** Площадь всех дорожек без повторов, м². */
  ploshchad: number;
}

/** Дорожки шириной 1 м: длина участка в метрах равна его площади в м². */
export function dorozhki(plan: Plan): Dorozhki {
  const dliny = plan.dorozhki.map(([, , w, h]) => m2(plan, w * h));
  const summa = dliny.reduce((s, x) => s + x, 0);
  const ploshchad = m2(plan, kletokObedineniya(plan.dorozhki));
  return { dliny, summa, povtor: summa - ploshchad, ploshchad };
}

/** Площадь площадок, м². */
export function ploshchadPloshchadok(plan: Plan, ids?: readonly string[]): number {
  return plan.ploshchadki
    .filter((p) => ids === undefined || ids.includes(p.id))
    .reduce((s, p) => s + m2(plan, kletok(p.chasti)), 0);
}

/** Площадь одной плитки, м². */
export function ploshchadPlitki(plan: Plan): number {
  return (plan.plitka / 100) ** 2;
}

/* ── Контур (периметр фундамента) ─────────────────────────────── */

export type Tochka = readonly [x: number, y: number];

/**
 * Контур объединения прямоугольников — вершины по часовой стрелке
 * (на экране, y вниз), начиная с левого верхнего угла. Обход идёт по
 * граничным рёбрам мелкой сетки, соседние рёбра одного направления
 * склеиваются в сторону. Фигура должна быть одним куском без дыр.
 */
export function kontur(chasti: readonly Pryamougolnik[]): Tochka[] {
  const s = yacheyki(chasti);
  const est = (i: number, j: number) => s.has(`${i}:${j}`);
  /** Рёбра «откуда → куда»: внутренность фигуры — справа по ходу. */
  const dalshe = new Map<string, [number, number]>();
  const k = (i: number, j: number) => `${i}:${j}`;
  for (const key of s) {
    const [i, j] = key.split(':').map(Number) as [number, number];
    if (!est(i, j - 1)) dalshe.set(k(i, j), [i + 1, j]);
    if (!est(i + 1, j)) dalshe.set(k(i + 1, j), [i + 1, j + 1]);
    if (!est(i, j + 1)) dalshe.set(k(i + 1, j + 1), [i, j + 1]);
    if (!est(i - 1, j)) dalshe.set(k(i, j + 1), [i, j]);
  }
  /* Старт — самая верхняя из левых вершин: от неё ребро идёт вправо. */
  const vershiny = [...dalshe.keys()].map((x) => x.split(':').map(Number) as [number, number]);
  const start = vershiny.sort((a, b) => a[1] - b[1] || a[0] - b[0])[0];
  if (start === undefined) return [];
  const put: [number, number][] = [start];
  let tek = start;
  for (let n = 0; n <= dalshe.size; n += 1) {
    const sled = dalshe.get(k(tek[0], tek[1]));
    if (sled === undefined) throw new Error('Контур не замкнут');
    if (sled[0] === start[0] && sled[1] === start[1]) break;
    put.push(sled);
    tek = sled;
  }
  if (put.length !== dalshe.size) throw new Error('Фигура не одним куском');
  /* Склеиваем рёбра одного направления: оставляем только углы. */
  const ugly = put.filter((t, idx) => {
    const a = put[(idx - 1 + put.length) % put.length]!;
    const b = put[(idx + 1) % put.length]!;
    return !((a[0] === t[0] && t[0] === b[0]) || (a[1] === t[1] && t[1] === b[1]));
  });
  return ugly.map(([i, j]) => [i * SHAG, j * SHAG] as const);
}

/** Длины сторон контура в клетках — по часовой стрелке от левого верхнего угла. */
export function storonyKontura(t: readonly Tochka[]): number[] {
  return t.map((a, i) => {
    const b = t[(i + 1) % t.length]!;
    return Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
  });
}

/* ── Расстояние между объектами ───────────────────────────────── */

export interface Rasstoyanie {
  /** Разности координат ближайших точек, в клетках (≥ 0). */
  dx: number;
  dy: number;
  /** Ближайшие точки: на первом и на втором объекте. */
  a: Tochka;
  b: Tochka;
}

/** Ближайшие точки двух отрезков [p0, p1] и [q0, q1] на одной оси. */
function blizhe(p0: number, p1: number, q0: number, q1: number): [number, number] {
  if (p1 < q0) return [p1, q0];
  if (q1 < p0) return [p0, q1];
  /* Проекции перекрываются: точка — середина общей части. */
  const m = (Math.max(p0, q0) + Math.min(p1, q1)) / 2;
  return [m, m];
}

/**
 * Расстояние между двумя наборами прямоугольников — между ближайшими
 * точками по прямой. Ворота — прямоугольник нулевой толщины.
 */
export function rasstoyanie(
  pa: readonly Pryamougolnik[],
  pb: readonly Pryamougolnik[],
): Rasstoyanie {
  let luchshee: Rasstoyanie | null = null;
  for (const [ax, ay, aw, ah] of pa) {
    for (const [bx, by, bw, bh] of pb) {
      const [xa, xb] = blizhe(ax, ax + aw, bx, bx + bw);
      const [ya, yb] = blizhe(ay, ay + ah, by, by + bh);
      const r = { dx: Math.abs(xb - xa), dy: Math.abs(yb - ya), a: [xa, ya], b: [xb, yb] } as const;
      if (luchshee === null || r.dx ** 2 + r.dy ** 2 < luchshee.dx ** 2 + luchshee.dy ** 2) {
        luchshee = r;
      }
    }
  }
  if (luchshee === null) throw new Error('Расстояние до пустого объекта');
  return luchshee;
}

/** Ворота как отрезок на заборе — прямоугольник нулевой толщины. */
export function vorotaKakChast(plan: Plan): Pryamougolnik {
  const { storona, ot, dl } = plan.vorota;
  if (storona === 'verkh') return [ot, 0, dl, 0];
  if (storona === 'niz') return [ot, plan.h, dl, 0];
  if (storona === 'levo') return [0, ot, 0, dl];
  return [plan.w, ot, 0, dl];
}
