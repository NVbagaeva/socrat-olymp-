/**
 * Геометрия карты местности: длины дорог, шоссе как прямые, катеты и
 * гипотенузы, все пути между пунктами. Ответы и разборы берут числа
 * только отсюда, а здесь — только из координат карты (tipy.ts).
 *
 * Карта без клеток: длины шоссе ученик узнаёт из текста условия
 * (karta.dannye), иногда складывая и вычитая данные отрезки — так же
 * их выводит и разбор (vyvodShosse).
 */

import { chislo } from '@/lib/oge/chisla';
import { vTex } from '@/lib/oge/matem';
import type { Doroga, Karta, Punkt } from './tipy';

export function punkt(karta: Karta, id: string): Punkt {
  const p = karta.punkty.find((x) => x.id === id);
  if (p === undefined) throw new Error(`Карта ${karta.id}: нет пункта ${id}`);
  return p;
}

export function doroga(karta: Karta, a: string, b: string): Doroga | undefined {
  return karta.dorogi.find((d) => (d.a === a && d.b === b) || (d.a === b && d.b === a));
}

/** Километров в единице карты. */
export const masshtab = (karta: Karta) => karta.setka ?? 1;

/** Расстояние по прямой между пунктами, км. */
export function km(karta: Karta, a: string, b: string): number {
  const p = punkt(karta, a);
  const q = punkt(karta, b);
  return Math.hypot(p.x - q.x, p.y - q.y) * masshtab(karta);
}

/** Длина дороги в клетках (шоссе) или единицах. */
const kletok = (p: Punkt, q: Punkt) => Math.abs(p.x - q.x) + Math.abs(p.y - q.y);

/** Склонение: 1 клетка, 2 клетки, 5 клеток. */
export function forma(n: number, odna: string, dve: string, pyat: string): string {
  const d = n % 100;
  const e = n % 10;
  if (d >= 11 && d <= 14) return pyat;
  if (e === 1) return odna;
  if (e >= 2 && e <= 4) return dve;
  return pyat;
}

/* ── Шоссе как прямые ─────────────────────────────────────────── */

/** Лежат ли пункты на одном шоссе: на одной прямой и связаны шоссе по ней. */
export function naOdnomShosse(karta: Karta, a: string, b: string): boolean {
  return putPoShosse(karta, a, b) !== null;
}

/**
 * Путь по одному прямому шоссе от a до b (пункты по порядку) или null.
 * Шоссе на картах только горизонтальные и вертикальные.
 */
export function putPoShosse(karta: Karta, a: string, b: string): string[] | null {
  const p = punkt(karta, a);
  const q = punkt(karta, b);
  if (a === b || (p.x !== q.x && p.y !== q.y)) return null;
  const vert = p.x === q.x;
  const t = (r: Punkt) => (vert ? r.y : r.x);
  const lo = Math.min(t(p), t(q));
  const hi = Math.max(t(p), t(q));
  const naLinii = karta.punkty
    .filter((r) => (vert ? r.x === p.x : r.y === p.y) && t(r) >= lo && t(r) <= hi)
    .sort((r, s) => (t(r) - t(s)) * (t(q) - t(p)));
  for (let i = 1; i < naLinii.length; i += 1) {
    if (doroga(karta, naLinii[i - 1]!.id, naLinii[i]!.id)?.vid !== 'shosse') return null;
  }
  return naLinii.map((r) => r.id);
}

/**
 * Угол прямоугольного треугольника: пункт на пересечении шоссе, по
 * которым идут a и b (a и b — на разных шоссе). null — такого нет.
 */
export function ugol(karta: Karta, a: string, b: string): Punkt | null {
  const p = punkt(karta, a);
  const q = punkt(karta, b);
  for (const c of karta.punkty) {
    if (c.id === a || c.id === b) continue;
    const vPryamom =
      ((c.x === p.x && c.y === q.y) || (c.x === q.x && c.y === p.y)) &&
      naOdnomShosse(karta, a, c.id) &&
      naOdnomShosse(karta, c.id, b);
    if (vPryamom) return c;
  }
  return null;
}

/* ── Длина отрезка шоссе с выводом ────────────────────────────── */

export interface Otrezok {
  km: number;
  /** «Новая — Речное: 24 − 12 = 12 км (…)» — как узнать длину. */
  vyvod: string;
}

const imena = (karta: Karta, a: string, b: string) =>
  `${punkt(karta, a).imya} — ${punkt(karta, b).imya}`;

/**
 * Длина шоссе от a до b (на одной прямой). На карте с клетками — по
 * клеткам, без клеток — из данных условия: по цепочке данных отрезков
 * на этой прямой, со знаком «+» вперёд и «−» назад.
 */
export function vyvodShosse(karta: Karta, a: string, b: string): Otrezok {
  if (!naOdnomShosse(karta, a, b))
    throw new Error(`Карта ${karta.id}: ${a} и ${b} не на одном шоссе`);
  const dl = km(karta, a, b);
  if (karta.setka !== null) {
    const n = kletok(punkt(karta, a), punkt(karta, b));
    return {
      km: dl,
      vyvod: `${imena(karta, a, b)}: ${n} ${forma(n, 'клетка', 'клетки', 'клеток')}, ${n} · ${chislo(karta.setka)} = ${chislo(dl)} км`,
    };
  }
  const cep = cepochka(karta, a, b);
  if (cep === null) throw new Error(`Карта ${karta.id}: длину ${a}—${b} не вывести из условия`);
  if (cep.length === 1) return { km: dl, vyvod: `${imena(karta, a, b)}: ${chislo(dl)} км (дано)` };
  const p = punkt(karta, a);
  const q = punkt(karta, b);
  const t = (r: Punkt) => (p.x === q.x ? r.y : r.x);
  const vpered = Math.sign(t(q) - t(p));
  const chleny = cep.map(([u, v]) => {
    const d = km(karta, u, v);
    return { d, plus: Math.sign(t(punkt(karta, v)) - t(punkt(karta, u))) === vpered };
  });
  const plus = chleny.filter((c) => c.plus).map((c) => chislo(c.d));
  const minus = chleny.filter((c) => !c.plus).map((c) => chislo(c.d));
  const vyr = [plus.join(' + '), ...minus].join(' − ');
  const fakty = cep
    .map(([u, v]) => `${imena(karta, u, v)} ${chislo(km(karta, u, v))} км`)
    .join(', ');
  return { km: dl, vyvod: `${imena(karta, a, b)}: ${vyr} = ${chislo(dl)} км (${fakty})` };
}

/** Кратчайшая цепочка данных отрезков от a до b на одной прямой. */
function cepochka(karta: Karta, a: string, b: string): [string, string][] | null {
  const p = punkt(karta, a);
  const q = punkt(karta, b);
  const naLinii = (id: string) => {
    const r = punkt(karta, id);
    return p.x === q.x ? r.x === p.x : r.y === p.y;
  };
  const rebra = (karta.dannye ?? []).filter(([u, v]) => naLinii(u) && naLinii(v));
  const otkuda = new Map<string, [string, string] | null>([[a, null]]);
  const ochered = [a];
  while (ochered.length > 0) {
    const u = ochered.shift()!;
    if (u === b) break;
    for (const [x, y] of rebra) {
      for (const [s, t] of [
        [x, y],
        [y, x],
      ] as const) {
        if (s === u && !otkuda.has(t)) {
          otkuda.set(t, [s, t]);
          ochered.push(t);
        }
      }
    }
  }
  if (!otkuda.has(b)) return null;
  const out: [string, string][] = [];
  for (let u = b; u !== a;) {
    const e = otkuda.get(u)!;
    out.unshift(e);
    u = e[0];
  }
  return out;
}

/* ── Просёлок: гипотенуза ─────────────────────────────────────── */

/** Пифагор формулами: «$x^2 = 12^2 + 16^2 = 144 + 256 = 400$, $x = 20$ км». */
export function pifagor(k1: number, k2: number, g: number): string {
  const t = (x: number) => vTex(chislo(x));
  return `$x^2 = ${t(k1)}^2 + ${t(k2)}^2 = ${t(k1 * k1)} + ${t(k2 * k2)} = ${t(g * g)}$, $x = ${t(g)}$ км`;
}

/**
 * Длина просёлка (или расстояния по прямой) a — b: катеты по шоссе до
 * угла и теорема Пифагора. Шаги разбора — две строки.
 */
export function vyvodPryamoy(karta: Karta, a: string, b: string): { km: number; shagi: string[] } {
  const c = ugol(karta, a, b);
  if (c === null) throw new Error(`Карта ${karta.id}: у ${a}—${b} нет угла на шоссе`);
  const k1 = vyvodShosse(karta, a, c.id);
  const k2 = vyvodShosse(karta, c.id, b);
  const g = km(karta, a, b);
  return {
    km: g,
    shagi: [
      `Отрезок ${imena(karta, a, b)} — гипотенуза прямоугольного треугольника: шоссе сходятся под прямым углом в пункте ${c.imya}. Катеты: ${k1.vyvod}; ${k2.vyvod}.`,
      `По теореме Пифагора: ${pifagor(k1.km, k2.km, g)}.`,
    ],
  };
}

/* ── Пути ─────────────────────────────────────────────────────── */

/** Все простые пути из a в b по дорогам карты. */
export function vsePuti(karta: Karta, a: string, b: string): string[][] {
  const out: string[][] = [];
  const sosedi = (u: string) =>
    karta.dorogi.flatMap((d) => (d.a === u ? [d.b] : d.b === u ? [d.a] : []));
  const idti = (put: string[]) => {
    const u = put[put.length - 1]!;
    if (u === b) {
      out.push(put);
      return;
    }
    for (const v of sosedi(u)) if (!put.includes(v)) idti([...put, v]);
  };
  idti([a]);
  return out;
}

/** Участок пути: прямой кусок шоссе (может проходить через пункты) или просёлок. */
export interface Uchastok {
  vid: 'shosse' | 'prosyolok';
  ot: string;
  do: string;
  km: number;
}

/** Путь → участки: соседние куски шоссе на одной прямой склеены. */
export function uchastki(karta: Karta, put: readonly string[]): Uchastok[] {
  const out: Uchastok[] = [];
  for (let i = 1; i < put.length; i += 1) {
    const a = put[i - 1]!;
    const b = put[i]!;
    const d = doroga(karta, a, b);
    if (d === undefined) throw new Error(`Карта ${karta.id}: нет дороги ${a}—${b}`);
    const prev = out[out.length - 1];
    if (d.vid === 'shosse' && prev?.vid === 'shosse' && naOdnomShosse(karta, prev.ot, b)) {
      prev.do = b;
      prev.km = km(karta, prev.ot, b);
    } else {
      out.push({ vid: d.vid, ot: a, do: b, km: km(karta, a, b) });
    }
  }
  return out;
}

/** Сколько км пути по шоссе и сколько по просёлку. */
export function sostav(
  karta: Karta,
  put: readonly string[],
): { shosse: number; prosyolok: number } {
  const u = uchastki(karta, put);
  const sum = (vid: Uchastok['vid']) =>
    u.filter((x) => x.vid === vid).reduce((s, x) => s + x.km, 0);
  return { shosse: sum('shosse'), prosyolok: sum('prosyolok') };
}

/**
 * Время в пути, минуты, в виде дроби числитель/знаменатель — чтобы
 * сравнивать и проверять «целое ли» без ошибок округления.
 */
export function minutyDrob(
  karta: Karta,
  put: readonly string[],
  [v1, v2]: readonly [number, number],
): { ch: number; zn: number } {
  const s = sostav(karta, put);
  return { ch: Math.round((s.shosse * v2 + s.prosyolok * v1) * 60), zn: v1 * v2 };
}

export function minuty(karta: Karta, put: readonly string[], v: readonly [number, number]): number {
  const { ch, zn } = minutyDrob(karta, put, v);
  return ch / zn;
}

/** Конечная ли десятичная дробь ch/zn (знаменатель — только 2 и 5). */
export function konechnaya(ch: number, zn: number): boolean {
  let z = zn / nod(Math.abs(ch), zn);
  while (z % 2 === 0) z /= 2;
  while (z % 5 === 0) z /= 5;
  return z === 1;
}

export function nod(a: number, b: number): number {
  return b === 0 ? a : nod(b, a % b);
}
