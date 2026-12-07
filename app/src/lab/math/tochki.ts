import type { Polyhedron } from './polyhedra.ts';
import { add3, cross3, dot3, EPS, fmt, lerp3, mul3, sub3, type V3 } from './vec.ts';
import type { Liniya } from './pryamye.ts';
import type { Ploskost } from './ploskosti.ts';
import { imyaObj, tochkaPeresecheniya } from './peresecheniya.ts';

/**
 * Точки построений в 3D-фигуре доски. Точка хранит не координаты, а своё
 * место: ребро и долю, грань, ось, плоскость сетки, середину двух точек.
 * Поэтому она остаётся на месте, когда меняют размеры тела или начало
 * координат, а точку можно тащить только по её месту.
 */

/** Опора середины: вершина тела (индекс) или другая точка (id). */
export type Ref = { v: number } | { p: string };

export type Gde =
  /** На ребре от вершины a к вершине b: доля k от a. */
  | { t: 'rebro'; a: number; b: number; k: number }
  /** На грани f: o + u·e1 + v·e2 в каркасе грани (karkas). */
  | { t: 'gran'; f: number; u: number; v: number }
  /** На оси a (0 — x, 1 — y, 2 — z), координата k. */
  | { t: 'os'; a: 0 | 1 | 2; k: number }
  /** В плоскости сетки xOy. */
  | { t: 'svob'; x: number; y: number }
  | { t: 'seredina'; a: Ref; b: Ref }
  /** Пересечение двух объектов: прямой (ребра, оси) с плоскостью (гранью) или двух прямых. */
  | { t: 'peresech'; a: Obj; b: Obj };

/** Объект построения: прямая, ребро, ось, плоскость, грань тела. */
export type Obj = { l: string } | { r: [number, number] } | { os: 0 | 1 | 2 } | { pl: string } | { gran: number };

/** Прямые и плоскости, на которых держатся точки пересечения. */
export interface Ext {
  linii?: readonly Liniya[];
  ploskosti?: readonly Ploskost[];
}

export interface Tochka {
  id: string;
  imya: string;
  gde: Gde;
}

/** Точка, которую можно тащить: середина и пересечение зависят от других и не тащатся. */
export const podvizhna = (g: Gde): boolean => g.t !== 'seredina' && g.t !== 'peresech';

/* ── Положение ── */

/** Каркас грани: начало — первая вершина, оси — ко второй и к последней. */
export function karkas(poly: Polyhedron, f: number): { o: V3; e1: V3; e2: V3; n: V3 } | null {
  const idx = poly.faces[f];
  if (!idx || idx.length < 3) return null;
  const o = poly.vertices[idx[0]!]!;
  const e1 = sub3(poly.vertices[idx[1]!]!, o);
  const e2 = sub3(poly.vertices[idx[idx.length - 1]!]!, o);
  return { o, e1, e2, n: cross3(e1, e2) };
}

export const naOsi = (a: number, k: number): V3 => [a === 0 ? k : 0, a === 1 ? k : 0, a === 2 ? k : 0];

/** Координаты точки; null — места больше нет (тело сменили) или середина ссылается по кругу. */
export function polozhenie(t: Tochka, poly: Polyhedron | null, vse: readonly Tochka[], put: ReadonlySet<string> = new Set(), ext: Ext = {}): V3 | null {
  const g = t.gde;
  switch (g.t) {
    case 'rebro': {
      const A = poly?.vertices[g.a];
      const B = poly?.vertices[g.b];
      return A && B ? lerp3(A, B, g.k) : null;
    }
    case 'gran': {
      const k = poly ? karkas(poly, g.f) : null;
      return k ? add3(k.o, add3(mul3(k.e1, g.u), mul3(k.e2, g.v))) : null;
    }
    case 'os':
      return naOsi(g.a, g.k);
    case 'svob':
      return [g.x, g.y, 0];
    case 'seredina': {
      const dalshe = new Set(put).add(t.id);
      const A = refPolozhenie(g.a, poly, vse, dalshe, ext);
      const B = refPolozhenie(g.b, poly, vse, dalshe, ext);
      return A && B ? lerp3(A, B, 0.5) : null;
    }
    case 'peresech':
      return tochkaPeresecheniya(g.a, g.b, { poly, tochki: vse, linii: ext.linii ?? [], ploskosti: ext.ploskosti ?? [] }, new Set(put).add(t.id));
  }
}

export function refPolozhenie(r: Ref, poly: Polyhedron | null, vse: readonly Tochka[], put: ReadonlySet<string> = new Set(), ext: Ext = {}): V3 | null {
  if ('v' in r) return poly?.vertices[r.v] ?? null;
  if (put.has(r.p)) return null;
  const t = vse.find((x) => x.id === r.p);
  return t ? polozhenie(t, poly, vse, put, ext) : null;
}

/** Тело с началом координат в первой вершине (A): как в задачах с координатами. */
export function nachaloV(poly: Polyhedron): Polyhedron {
  const o = poly.vertices[0];
  if (!o) return poly;
  return { ...poly, vertices: poly.vertices.map((v) => sub3(v, o)) };
}

/* ── Имена ── */

const BUKVY = ['K', 'L', 'M', 'N', 'P', 'Q', 'R', 'T', 'E', 'F', 'G', 'H', 'U', 'V', 'W', 'X', 'Y', 'Z'];
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const indeks = (n: number) => String(n).replace(/[0-9]/g, (d) => SUB[Number(d)]!);

/** Следующая свободная буква: K, L, M, N, P…, потом K₁, L₁… (S и O — у вершин и центра). */
export function novoeImya(zanyato: Iterable<string>): string {
  const z = new Set(zanyato);
  for (let i = 0; ; i++) for (const b of BUKVY) if (!z.has(i ? b + indeks(i) : b)) return i ? b + indeks(i) : b;
}

/* Русские буквы, похожие на латинские: учитель не переключает раскладку */
const KIR: Record<string, string> = { А: 'A', В: 'B', Е: 'E', К: 'K', М: 'M', Н: 'H', О: 'O', Р: 'P', С: 'C', Т: 'T', Х: 'X', У: 'Y' };

/** Имя из поля ввода: латинская буква и, может быть, индекс («k1» → «K₁»); иначе null. */
export function normImya(s: string): string | null {
  const t = s.replace(/\s+/g, '').toUpperCase();
  const b = KIR[t[0] ?? ''] ?? t[0] ?? '';
  const r = (b + t.slice(1)).replace(/[0-9]/g, (d) => SUB[Number(d)]!);
  return /^[A-Z][₀-₉]{0,2}$/.test(r) ? r : null;
}

/* ── Притяжение ── */

const DOLI = [0, 1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4, 1];

/** Доля на ребре: к вершинам, середине, третям и четвертям — с притяжением. */
export function prityanutDolyu(k: number, por = 0.035): number {
  const c = Math.max(0, Math.min(1, k));
  for (const d of DOLI) if (Math.abs(c - d) < por) return d;
  return Math.round(c * 1000) / 1000;
}

/** Координата на оси или сетке: к половинам шага — с притяжением, иначе до сотых. */
export function kSetke(x: number, shag: number): number {
  const pol = shag / 2;
  const r = Math.round(x / pol) * pol;
  if (Math.abs(x - r) < pol * 0.3) return Math.round(r * 1e6) / 1e6;
  return Math.round(x * 100) / 100;
}

/* ── Луч из глаза ── */

export interface Luch {
  o: V3;
  d: V3;
}

/** Доля s точки A + s·(B − A), ближайшей к лучу (прямые параллельны — null). */
export function blizhayshayaDolya(l: Luch, A: V3, B: V3): number | null {
  const u = sub3(B, A);
  const w0 = sub3(A, l.o);
  const a = dot3(u, u);
  const b = dot3(u, l.d);
  const c = dot3(l.d, l.d);
  const dd = dot3(u, w0);
  const e = dot3(l.d, w0);
  const den = a * c - b * b;
  if (Math.abs(den) < EPS * Math.max(1, a * c)) return null;
  return (b * e - c * dd) / den;
}

/** Пересечение луча с плоскостью (точка p0, нормаль n); позади глаза или вдоль — null. */
export function luchPloskost(l: Luch, p0: V3, n: V3): { t: number; p: V3 } | null {
  const dn = dot3(n, l.d);
  if (Math.abs(dn) < EPS) return null;
  const t = dot3(n, sub3(p0, l.o)) / dn;
  return t > 0 ? { t, p: add3(l.o, mul3(l.d, t)) } : null;
}

/** Точка X плоскости грани — внутри (или на краю) выпуклой грани f. */
export function vGrani(poly: Polyhedron, f: number, X: V3): boolean {
  const idx = poly.faces[f];
  const k = karkas(poly, f);
  if (!idx || !k) return false;
  const m = Math.hypot(...k.n) || 1;
  let znak = 0;
  for (let i = 0; i < idx.length; i++) {
    const P = poly.vertices[idx[i]!]!;
    const Q = poly.vertices[idx[(i + 1) % idx.length]!]!;
    const s = dot3(cross3(sub3(Q, P), sub3(X, P)), k.n) / m;
    if (Math.abs(s) < 1e-7) continue;
    if (znak === 0) znak = Math.sign(s);
    else if (Math.sign(s) !== znak) return false;
  }
  return true;
}

/** Координаты (u, v) точки X в каркасе грани. */
export function uvGrani(poly: Polyhedron, f: number, X: V3): { u: number; v: number } | null {
  const k = karkas(poly, f);
  if (!k) return null;
  const w = sub3(X, k.o);
  const a = dot3(k.e1, k.e1);
  const b = dot3(k.e1, k.e2);
  const c = dot3(k.e2, k.e2);
  const den = a * c - b * b;
  if (Math.abs(den) < EPS) return null;
  const p = dot3(k.e1, w);
  const q = dot3(k.e2, w);
  const r = (x: number) => Math.round(x * 1e6) / 1e6;
  return { u: r((c * p - b * q) / den), v: r((a * q - b * p) / den) };
}

/** Ближайшая к глазу грань под лучом. */
export function luchGran(l: Luch, poly: Polyhedron): { f: number; u: number; v: number; t: number } | null {
  let best: { f: number; u: number; v: number; t: number } | null = null;
  poly.faces.forEach((_, f) => {
    const k = karkas(poly, f);
    if (!k) return;
    const x = luchPloskost(l, k.o, k.n);
    if (!x || (best && x.t >= best.t) || !vGrani(poly, f, x.p)) return;
    const uv = uvGrani(poly, f, x.p);
    if (uv) best = { f, ...uv, t: x.t };
  });
  return best;
}

/* ── Удаление и описание ── */

/** Убрать точку и всё, что от неё зависит (середины с ней). */
export function udalit(vse: readonly Tochka[], id: string): Tochka[] {
  const net = new Set([id]);
  let ostalis = vse.filter((t) => t.id !== id);
  for (;;) {
    const zavisit = (r: Ref) => 'p' in r && net.has(r.p);
    const lishnie = ostalis.filter((t) => t.gde.t === 'seredina' && (zavisit(t.gde.a) || zavisit(t.gde.b)));
    if (!lishnie.length) return ostalis;
    for (const t of lishnie) net.add(t.id);
    ostalis = ostalis.filter((t) => !net.has(t.id));
  }
}

function nod(a: number, b: number): number {
  return b ? nod(b, a % b) : a;
}

/** Отношение долей k : (1 − k) — по возможности целыми: «1 : 2». */
export function otnoshenie(k: number): string {
  for (let q = 2; q <= 12; q++) {
    const p = Math.round(k * q);
    if (p > 0 && p < q && Math.abs(k - p / q) < 1e-6) {
      const g = nod(p, q - p);
      return `${p / g} : ${(q - p) / g}`;
    }
  }
  return `${fmt(k)} : ${fmt(1 - k)}`;
}

export const koordinaty = (p: V3): string => `(${fmt(p[0])}; ${fmt(p[1])}; ${fmt(p[2])})`;

/** Что это за точка — словами: «K — на ребре AB, AK : KB = 1 : 2». */
export function opisanie(t: Tochka, poly: Polyhedron | null, vse: readonly Tochka[], ext: Ext = {}): string {
  const g = t.gde;
  const n = t.imya;
  const imyaRef = (r: Ref) => ('v' in r ? (poly?.labels[r.v] ?? '?') : (vse.find((x) => x.id === r.p)?.imya ?? '?'));
  switch (g.t) {
    case 'rebro': {
      const A = poly?.labels[g.a] ?? '?';
      const B = poly?.labels[g.b] ?? '?';
      if (g.k < 1e-9) return `${n} — в вершине ${A}`;
      if (g.k > 1 - 1e-9) return `${n} — в вершине ${B}`;
      if (Math.abs(g.k - 0.5) < 1e-9) return `${n} — середина ребра ${A}${B}`;
      return `${n} — на ребре ${A}${B}, ${A}${n} : ${n}${B} = ${otnoshenie(g.k)}`;
    }
    case 'gran':
      return `${n} — на грани ${(poly?.faces[g.f] ?? []).map((i) => poly?.labels[i] ?? '').join('')}`;
    case 'os':
      return `${n} — на оси ${'xyz'[g.a]}`;
    case 'svob':
      return `${n} — в плоскости xOy`;
    case 'seredina':
      return `${n} — середина ${imyaRef(g.a)}${imyaRef(g.b)}`;
    case 'peresech': {
      const mir = { poly, tochki: vse, linii: ext.linii ?? [], ploskosti: ext.ploskosti ?? [] };
      return `${n} — пересечение ${imyaObj(g.a, mir)} и ${imyaObj(g.b, mir)}`;
    }
  }
}
