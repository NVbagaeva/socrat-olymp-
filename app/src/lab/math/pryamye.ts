import type { Polyhedron } from './polyhedra.ts';
import { add3, dot3, EPS, fmt, len3, mul3, sub3, type V3 } from './vec.ts';
import { naOsi, refPolozhenie, udalit as udalitTochku, type Ref, type Tochka } from './tochki.ts';

/**
 * Прямые, отрезки и лучи 3D-фигуры доски. Как и точки (tochki.ts), линия
 * хранит не координаты, а из чего построена: через две точки или вершины,
 * через точку параллельно или перпендикулярно другой линии, ребру, оси.
 * Подвинули точку — линия пересчиталась.
 */

/** Чему параллельна или перпендикулярна линия: другой линии, ребру тела, оси. */
export type Opora = { l: string } | { r: [number, number] } | { os: 0 | 1 | 2 };

export type Liniya =
  /** Через две точки: отрезок AB, прямая AB, луч AB (из A через B). */
  | { id: string; vid: 'otrezok' | 'pryamaya' | 'luch'; a: Ref; b: Ref }
  /** Через точку a параллельно или перпендикулярно опоре k; imya — строчная буква. */
  | { id: string; vid: 'parallel' | 'perp'; a: Ref; k: Opora; imya: string };

export type VidDvuh = 'otrezok' | 'pryamaya' | 'luch';
export const cherezDve = (l: Liniya): l is Extract<Liniya, { vid: VidDvuh }> => l.vid === 'otrezok' || l.vid === 'pryamaya' || l.vid === 'luch';

/** Где линия: o + t·d, t от t0 до t1 (у прямой — без концов). */
export interface Geom {
  o: V3;
  d: V3;
  t0: number;
  t1: number;
  /** Перпендикуляр: основание H и направление прямой, к которой он опущен. */
  osnovanie?: { h: V3; k: V3 };
}

interface Mir {
  poly: Polyhedron | null;
  tochki: readonly Tochka[];
  linii: readonly Liniya[];
}

/** Направление опоры (и точка на ней); null — опоры больше нет. */
export function oporaGeom(k: Opora, mir: Mir, put: ReadonlySet<string> = new Set()): { o: V3; d: V3 } | null {
  if ('os' in k) return { o: [0, 0, 0], d: naOsi(k.os, 1) };
  if ('r' in k) {
    const A = mir.poly?.vertices[k.r[0]];
    const B = mir.poly?.vertices[k.r[1]];
    return A && B && len3(sub3(B, A)) > EPS ? { o: A, d: sub3(B, A) } : null;
  }
  if (put.has(k.l)) return null;
  const l = mir.linii.find((x) => x.id === k.l);
  const g = l ? geometriya(l, mir, put) : null;
  return g ? { o: g.o, d: g.d } : null;
}

/** Положение линии; null — точки слились, опоры нет или ссылки идут по кругу. */
export function geometriya(l: Liniya, mir: Mir, put: ReadonlySet<string> = new Set()): Geom | null {
  const A = refPolozhenie(l.a, mir.poly, mir.tochki);
  if (!A) return null;
  if (cherezDve(l)) {
    const B = refPolozhenie(l.b, mir.poly, mir.tochki);
    if (!B || len3(sub3(B, A)) < 1e-9) return null;
    const d = sub3(B, A);
    if (l.vid === 'otrezok') return { o: A, d, t0: 0, t1: 1 };
    if (l.vid === 'luch') return { o: A, d, t0: 0, t1: Infinity };
    return { o: A, d, t0: -Infinity, t1: Infinity };
  }
  const k = oporaGeom(l.k, mir, new Set(put).add(l.id));
  if (!k) return null;
  if (l.vid === 'parallel') return { o: A, d: k.d, t0: -Infinity, t1: Infinity };
  // Перпендикуляр из A: основание H — проекция A на опору
  const H = osnovanie(A, k.o, k.d);
  const AH = sub3(H, A);
  if (len3(AH) < 1e-9) return null;
  return { o: A, d: AH, t0: -Infinity, t1: Infinity, osnovanie: { h: H, k: k.d } };
}

/** Проекция точки P на прямую (o, d). */
export function osnovanie(P: V3, o: V3, d: V3): V3 {
  return add3(o, mul3(d, dot3(sub3(P, o), d) / dot3(d, d)));
}

/** Параметры t, на которых линия внутри коробки [min, max]; не задевает — null. */
export function obrezat(g: Geom, min: V3, max: V3): [number, number] | null {
  let a = g.t0;
  let b = g.t1;
  for (let i = 0; i < 3; i++) {
    const d = g.d[i]!;
    const o = g.o[i]!;
    if (Math.abs(d) < 1e-12) {
      if (o < min[i]! - 1e-9 || o > max[i]! + 1e-9) return null;
      continue;
    }
    let u = (min[i]! - o) / d;
    let v = (max[i]! - o) / d;
    if (u > v) [u, v] = [v, u];
    a = Math.max(a, u);
    b = Math.min(b, v);
  }
  return a < b - 1e-9 ? [a, b] : null;
}

/* ── Имена ── */

const BUKVY = ['a', 'b', 'c', 'd', 'm', 'n', 'p', 'q', 's', 't', 'u', 'v', 'w'];
const SUB = '₀₁₂₃₄₅₆₇₈₉';

/** Следующая строчная буква для прямой: a, b, c, d, m, n…, потом a₁. */
export function novoeImyaLinii(linii: readonly Liniya[]): string {
  const z = new Set(linii.flatMap((l) => (cherezDve(l) ? [] : [l.imya])));
  for (let i = 0; ; i++)
    for (const b of BUKVY) {
      const n = i ? b + String(i).replace(/[0-9]/g, (x) => SUB[Number(x)]!) : b;
      if (!z.has(n)) return n;
    }
}

export function imyaRef(r: Ref, poly: Polyhedron | null, tochki: readonly Tochka[]): string {
  return 'v' in r ? (poly?.labels[r.v] ?? '?') : (tochki.find((x) => x.id === r.p)?.imya ?? '?');
}

/** Имя линии на чертеже: AB у построенной по двум точкам, буква — у остальных. */
export function imyaLinii(l: Liniya, mir: Mir): string {
  return cherezDve(l) ? imyaRef(l.a, mir.poly, mir.tochki) + imyaRef(l.b, mir.poly, mir.tochki) : l.imya;
}

function imyaOpory(k: Opora, mir: Mir): string {
  if ('os' in k) return `оси ${'xyz'[k.os]}`;
  if ('r' in k) return (mir.poly?.labels[k.r[0]] ?? '?') + (mir.poly?.labels[k.r[1]] ?? '?');
  const l = mir.linii.find((x) => x.id === k.l);
  return l ? imyaLinii(l, mir) : '?';
}

const VID: Record<VidDvuh, string> = { otrezok: 'Отрезок', pryamaya: 'Прямая', luch: 'Луч' };

/** Что это за линия — словами: «a — через K параллельно AB». */
export function opisanieLinii(l: Liniya, mir: Mir): string {
  const g = geometriya(l, mir);
  const n = imyaLinii(l, mir);
  if (cherezDve(l)) return l.vid === 'otrezok' && g ? `${VID.otrezok} ${n}, ${n} = ${fmt(len3(g.d))}` : `${VID[l.vid]} ${n}`;
  const A = imyaRef(l.a, mir.poly, mir.tochki);
  const k = imyaOpory(l.k, mir);
  if (l.vid === 'parallel') return `${n} — через ${A} параллельно ${k}`;
  const ras = g?.osnovanie ? `, расстояние ${fmt(len3(sub3(g.osnovanie.h, g.o)))}` : '';
  return `${n} — перпендикуляр из ${A} к ${k}${ras}`;
}

/* ── Удаление ── */

const naTochke = (r: Ref, net: ReadonlySet<string>) => 'p' in r && net.has(r.p);

/**
 * Убрать точку или линию со всем, что на них держится: середины на точке,
 * линии через неё, параллели и перпендикуляры к убранным линиям.
 */
export function udalitPostroenie(
  tochki: readonly Tochka[],
  linii: readonly Liniya[],
  chto: { tochka: string } | { liniya: string },
): { tochki: Tochka[]; linii: Liniya[] } {
  const ostalisT = 'tochka' in chto ? udalitTochku(tochki, chto.tochka) : [...tochki];
  const netT = new Set(tochki.filter((t) => !ostalisT.includes(t)).map((t) => t.id));
  const netL = new Set<string>('liniya' in chto ? [chto.liniya] : []);
  let ostalisL = linii.filter((l) => !netL.has(l.id));
  for (;;) {
    const lishnie = ostalisL.filter(
      (l) => naTochke(l.a, netT) || (cherezDve(l) ? naTochke(l.b, netT) : 'l' in l.k && netL.has(l.k.l)),
    );
    if (!lishnie.length) return { tochki: ostalisT, linii: ostalisL };
    for (const l of lishnie) netL.add(l.id);
    ostalisL = ostalisL.filter((l) => !netL.has(l.id));
  }
}

/** Такая линия уже есть: тот же вид и те же опоры (у прямой и отрезка — в любом порядке). */
export function takayaZhe(linii: readonly Liniya[], nova: Liniya): Liniya | null {
  const ravny = (x: Ref, y: Ref) => ('v' in x && 'v' in y && x.v === y.v) || ('p' in x && 'p' in y && x.p === y.p);
  const ravnyOpory = (x: Opora, y: Opora) =>
    ('l' in x && 'l' in y && x.l === y.l) ||
    ('os' in x && 'os' in y && x.os === y.os) ||
    ('r' in x && 'r' in y && ((x.r[0] === y.r[0] && x.r[1] === y.r[1]) || (x.r[0] === y.r[1] && x.r[1] === y.r[0])));
  for (const l of linii) {
    if (l.vid !== nova.vid) continue;
    if (cherezDve(l) && cherezDve(nova)) {
      if (ravny(l.a, nova.a) && ravny(l.b, nova.b)) return l;
      if (l.vid !== 'luch' && ravny(l.a, nova.b) && ravny(l.b, nova.a)) return l;
    }
    if (!cherezDve(l) && !cherezDve(nova) && ravny(l.a, nova.a) && ravnyOpory(l.k, nova.k)) return l;
  }
  return null;
}
