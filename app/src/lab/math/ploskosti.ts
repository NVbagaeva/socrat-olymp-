import { box, type Polyhedron } from './polyhedra.ts';
import { sectionByPlane, type Section } from './section.ts';
import { add3, cross3, dot3, len3, mul3, norm3, sub3, type V3 } from './vec.ts';
import { karkas, refPolozhenie, type Obj, type Ref, type Tochka } from './tochki.ts';
import { cherezDve, imyaLinii, imyaRef, oporaGeom, type Liniya, type Opora } from './pryamye.ts';

/**
 * Плоскости 3D-фигуры доски. Как точки и прямые, плоскость хранит, из чего
 * построена: три точки, прямая и точка, две прямые, точка и параллельная
 * плоскость (или грань), точка и перпендикулярная прямая. Подвинули
 * точку — плоскость и её сечение тела пересчитались.
 */

/** Чему параллельна плоскость: другой плоскости или грани тела. */
export type PlOpora = { pl: string } | { gran: number };

export type Ploskost =
  | { id: string; vid: 'tri'; a: Ref; b: Ref; c: Ref; imya: string }
  | { id: string; vid: 'pryamaya'; k: Opora; a: Ref; imya: string }
  | { id: string; vid: 'dve'; k1: Opora; k2: Opora; imya: string }
  | { id: string; vid: 'parallel'; a: Ref; k: PlOpora; imya: string }
  | { id: string; vid: 'perp'; a: Ref; k: Opora; imya: string };

/** Плоскость: точка o на ней и единичная нормаль n. */
export interface PlGeom {
  o: V3;
  n: V3;
}

export interface Mir3 {
  poly: Polyhedron | null;
  tochki: readonly Tochka[];
  linii: readonly Liniya[];
  ploskosti: readonly Ploskost[];
}

const MALO = 1e-9;

function cherez(o: V3, n: V3): PlGeom | null {
  const l = len3(n);
  return l < MALO ? null : { o, n: mul3(n, 1 / l) };
}

/** Положение плоскости; null — опоры нет, точки на одной прямой, прямые скрещиваются. */
export function geometriyaPl(p: Ploskost, mir: Mir3, put: ReadonlySet<string> = new Set()): PlGeom | null {
  const dalshe = new Set(put).add(p.id);
  const T = (r: Ref) => refPolozhenie(r, mir.poly, mir.tochki, dalshe, mir);
  const O = (k: Opora) => oporaGeom(k, mir, dalshe);
  switch (p.vid) {
    case 'tri': {
      const A = T(p.a);
      const B = T(p.b);
      const C = T(p.c);
      if (!A || !B || !C) return null;
      const AB = sub3(B, A);
      const AC = sub3(C, A);
      // Точки на одной прямой — плоскость не одна
      if (len3(cross3(AB, AC)) < 1e-9 * Math.max(1, len3(AB) * len3(AC))) return null;
      return cherez(A, cross3(AB, AC));
    }
    case 'pryamaya': {
      const k = O(p.k);
      const A = T(p.a);
      if (!k || !A) return null;
      const n = cross3(k.d, sub3(A, k.o));
      return len3(n) < 1e-9 * Math.max(1, len3(k.d) * len3(sub3(A, k.o))) ? null : cherez(A, n);
    }
    case 'dve': {
      const k1 = O(p.k1);
      const k2 = O(p.k2);
      if (!k1 || !k2) return null;
      const m = cross3(k1.d, k2.d);
      const w = sub3(k2.o, k1.o);
      if (len3(m) < 1e-9 * len3(k1.d) * len3(k2.d)) {
        // Параллельные: плоскость через первую прямую и точку второй (если не та же прямая)
        const n = cross3(k1.d, w);
        return len3(n) < 1e-9 * Math.max(1, len3(k1.d) * len3(w)) ? null : cherez(k1.o, n);
      }
      // Пересекающиеся — в одной плоскости; скрещивающиеся — нет
      if (Math.abs(dot3(w, norm3(m))) > 1e-7 * Math.max(1, len3(w))) return null;
      return cherez(k1.o, m);
    }
    case 'parallel': {
      const A = T(p.a);
      if (!A) return null;
      if ('gran' in p.k) {
        const k = mir.poly ? karkas(mir.poly, p.k.gran) : null;
        return k ? cherez(A, k.n) : null;
      }
      if (put.has(p.k.pl)) return null;
      const id = p.k.pl;
      const q = mir.ploskosti.find((x) => x.id === id);
      const g = q ? geometriyaPl(q, mir, dalshe) : null;
      return g ? { o: A, n: g.n } : null;
    }
    case 'perp': {
      const k = O(p.k);
      const A = T(p.a);
      return k && A ? cherez(A, k.d) : null;
    }
  }
}

/** Причина, по которой плоскость не строится, — для подсказки. */
export function pochemuNet(p: Ploskost): string {
  switch (p.vid) {
    case 'tri':
      return 'Три точки на одной прямой — через них проходит много плоскостей';
    case 'pryamaya':
      return 'Точка лежит на прямой — нужна точка вне её';
    case 'dve':
      return 'Прямые скрещиваются (или это одна прямая) — плоскость через них не провести';
    default:
      return 'Не получилось: опоры плоскости больше нет';
  }
}

/**
 * Кусок плоскости в рамке сцены: многоугольник сечения коробки [min, max].
 * Плоскость мимо рамки — null.
 */
export function vRamke(g: PlGeom, min: V3, max: V3): V3[] | null {
  const r = sub3(max, min);
  const b = box(r[0], r[1], r[2]);
  // box() — с центром основания в нуле: сдвигаем в угол рамки
  const sdvig: V3 = [min[0] + r[0] / 2, min[1] + r[1] / 2, min[2]];
  const korobka: Polyhedron = { ...b, vertices: b.vertices.map((v) => add3(v, sdvig)) };
  return sectionByPlane(korobka, { n: g.n, d: dot3(g.n, g.o) })?.points ?? null;
}

/** Сечение тела плоскостью: многоугольник, его вид и площадь. */
export function sechenie(poly: Polyhedron, g: PlGeom): Section | null {
  return sectionByPlane(poly, { n: g.n, d: dot3(g.n, g.o) });
}

/* ── Имена и описания ── */

const BUKVY = ['α', 'β', 'γ', 'δ', 'π', 'ω'];
const SUB = '₀₁₂₃₄₅₆₇₈₉';

/** Следующая греческая буква: α, β, γ, δ, π, ω, потом α₁. */
export function novoeImyaPl(ploskosti: readonly Ploskost[]): string {
  const z = new Set(ploskosti.map((p) => p.imya));
  for (let i = 0; ; i++)
    for (const b of BUKVY) {
      const n = i ? b + String(i).replace(/[0-9]/g, (x) => SUB[Number(x)]!) : b;
      if (!z.has(n)) return n;
    }
}

function imyaOpory(k: Opora, mir: Mir3): string {
  if ('os' in k) return `ось ${'xyz'[k.os]}`;
  if ('r' in k) return (mir.poly?.labels[k.r[0]] ?? '?') + (mir.poly?.labels[k.r[1]] ?? '?');
  const l = mir.linii.find((x) => x.id === k.l);
  return l ? imyaLinii(l, mir) : '?';
}

/** Что это за плоскость — словами: «α — через K, L, M». */
export function opisaniePl(p: Ploskost, mir: Mir3): string {
  const R = (r: Ref) => imyaRef(r, mir.poly, mir.tochki);
  const n = p.imya;
  switch (p.vid) {
    case 'tri':
      return `${n} = (${R(p.a)}${R(p.b)}${R(p.c)})`;
    case 'pryamaya':
      return `${n} — через ${imyaOpory(p.k, mir)} и ${R(p.a)}`;
    case 'dve':
      return `${n} — через ${imyaOpory(p.k1, mir)} и ${imyaOpory(p.k2, mir)}`;
    case 'parallel': {
      const k = p.k;
      const chemu =
        'gran' in k
          ? `(${(mir.poly?.faces[k.gran] ?? []).slice(0, 3).map((i) => mir.poly?.labels[i] ?? '').join('')})`
          : (mir.ploskosti.find((x) => x.id === k.pl)?.imya ?? '?');
      return `${n} — через ${R(p.a)} параллельно ${chemu}`;
    }
    case 'perp':
      return `${n} — через ${R(p.a)} перпендикулярно ${imyaOpory(p.k, mir)}`;
  }
}

/* ── Зависимости ── */

const ravnyRef = (x: Ref, y: Ref) => ('v' in x && 'v' in y && x.v === y.v) || ('p' in x && 'p' in y && x.p === y.p);
const ravnyOpory = (x: Opora, y: Opora) =>
  ('l' in x && 'l' in y && x.l === y.l) ||
  ('os' in x && 'os' in y && x.os === y.os) ||
  ('r' in x && 'r' in y && ((x.r[0] === y.r[0] && x.r[1] === y.r[1]) || (x.r[0] === y.r[1] && x.r[1] === y.r[0])));

/** Плоскость держится на убранной точке, прямой или плоскости. */
export function zavisitPl(p: Ploskost, net: { tochki: ReadonlySet<string>; linii: ReadonlySet<string>; ploskosti: ReadonlySet<string> }): boolean {
  const T = (r: Ref) => 'p' in r && net.tochki.has(r.p);
  const L = (k: Opora) => 'l' in k && net.linii.has(k.l);
  switch (p.vid) {
    case 'tri':
      return T(p.a) || T(p.b) || T(p.c);
    case 'pryamaya':
    case 'perp':
      return T(p.a) || L(p.k);
    case 'dve':
      return L(p.k1) || L(p.k2);
    case 'parallel':
      return T(p.a) || ('pl' in p.k && net.ploskosti.has(p.k.pl));
  }
}

type Net = { tochki: Set<string>; linii: Set<string>; ploskosti: Set<string> };

const naObj = (x: Obj, net: Net) => ('l' in x && net.linii.has(x.l)) || ('pl' in x && net.ploskosti.has(x.pl));

/**
 * Убрать точку, прямую или плоскость со всем, что на них держится:
 * середины и пересечения, прямые через точку, параллели к убранной
 * прямой, плоскости через убранное — пока есть что убирать.
 */
export function udalitVse(
  mir: Pick<Mir3, 'tochki' | 'linii' | 'ploskosti'>,
  chto: { tochka: string } | { liniya: string } | { ploskost: string },
): { tochki: Tochka[]; linii: Liniya[]; ploskosti: Ploskost[] } {
  const net: Net = {
    tochki: new Set('tochka' in chto ? [chto.tochka] : []),
    linii: new Set('liniya' in chto ? [chto.liniya] : []),
    ploskosti: new Set('ploskost' in chto ? [chto.ploskost] : []),
  };
  const T = (r: Ref) => 'p' in r && net.tochki.has(r.p);
  const L = (k: Opora) => 'l' in k && net.linii.has(k.l);
  for (let bylo = -1; ; ) {
    for (const t of mir.tochki) {
      const g = t.gde;
      if ((g.t === 'seredina' && (T(g.a) || T(g.b))) || (g.t === 'peresech' && (naObj(g.a, net) || naObj(g.b, net)))) net.tochki.add(t.id);
    }
    for (const l of mir.linii) {
      const lishnyaya = cherezDve(l) ? T(l.a) || T(l.b) : l.vid === 'peresech' ? naObj(l.p1, net) || naObj(l.p2, net) : T(l.a) || L(l.k);
      if (lishnyaya) net.linii.add(l.id);
    }
    for (const p of mir.ploskosti) if (zavisitPl(p, net)) net.ploskosti.add(p.id);
    const stalo = net.tochki.size + net.linii.size + net.ploskosti.size;
    if (stalo === bylo) break;
    bylo = stalo;
  }
  return {
    tochki: mir.tochki.filter((t) => !net.tochki.has(t.id)),
    linii: mir.linii.filter((l) => !net.linii.has(l.id)),
    ploskosti: mir.ploskosti.filter((p) => !net.ploskosti.has(p.id)),
  };
}

/** Такая плоскость уже построена теми же опорами (порядок точек и прямых — любой). */
export function takayaZhePl(ploskosti: readonly Ploskost[], nova: Ploskost): Ploskost | null {
  for (const p of ploskosti) {
    if (p.vid !== nova.vid) continue;
    if (p.vid === 'tri' && nova.vid === 'tri') {
      const a = [p.a, p.b, p.c];
      const b = [nova.a, nova.b, nova.c];
      if (b.every((r) => a.some((q) => ravnyRef(q, r)))) return p;
    }
    if ((p.vid === 'pryamaya' && nova.vid === 'pryamaya') || (p.vid === 'perp' && nova.vid === 'perp'))
      if (ravnyRef(p.a, nova.a) && ravnyOpory(p.k, nova.k)) return p;
    if (p.vid === 'dve' && nova.vid === 'dve')
      if ((ravnyOpory(p.k1, nova.k1) && ravnyOpory(p.k2, nova.k2)) || (ravnyOpory(p.k1, nova.k2) && ravnyOpory(p.k2, nova.k1))) return p;
    if (p.vid === 'parallel' && nova.vid === 'parallel' && ravnyRef(p.a, nova.a)) {
      const x = p.k;
      const y = nova.k;
      if (('pl' in x && 'pl' in y && x.pl === y.pl) || ('gran' in x && 'gran' in y && x.gran === y.gran)) return p;
    }
  }
  return null;
}

/** Точка X плоскости многоугольника pts — внутри выпуклого многоугольника (или на краю). */
export function vKuske(pts: readonly V3[], n: V3, X: V3): boolean {
  let znak = 0;
  for (let i = 0; i < pts.length; i++) {
    const P = pts[i]!;
    const Q = pts[(i + 1) % pts.length]!;
    const s = dot3(cross3(sub3(Q, P), sub3(X, P)), n);
    if (Math.abs(s) < 1e-12) continue;
    if (znak === 0) znak = Math.sign(s);
    else if (Math.sign(s) !== znak) return false;
  }
  return true;
}

/** Точка X лежит в плоскости g (для проверок и подсказок). */
export const vPloskosti = (g: PlGeom, X: V3): boolean => Math.abs(dot3(g.n, sub3(X, g.o))) < 1e-7;
