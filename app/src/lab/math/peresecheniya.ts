import { add3, cross3, dot3, len3, mul3, norm3, sub3, type V3 } from './vec.ts';
import { karkas, type Obj } from './tochki.ts';
import { imyaLinii, oporaGeom } from './pryamye.ts';
import { geometriyaPl, type Mir3, type PlOpora } from './ploskosti.ts';

/**
 * Пересечения 3D-фигуры доски: прямой (ребра, оси) с плоскостью (гранью),
 * двух прямых, двух плоскостей. Отрезки и лучи берутся целыми прямыми —
 * в задачах важны и следы вне тела. Точка и прямая пересечения хранят,
 * что пересекли, и пересчитываются, когда двигают опоры.
 */

/** Объект как прямая (точка o, направление d) или плоскость (точка o, единичная нормаль n). */
export type ObjGeom = { t: 'l'; o: V3; d: V3 } | { t: 'p'; o: V3; n: V3 };

export const ploskiy = (x: Obj): x is PlOpora => 'pl' in x || 'gran' in x;

export function objGeom(x: Obj, mir: Mir3, put: ReadonlySet<string> = new Set()): ObjGeom | null {
  if ('gran' in x) {
    const k = mir.poly ? karkas(mir.poly, x.gran) : null;
    return k && len3(k.n) > 1e-12 ? { t: 'p', o: k.o, n: norm3(k.n) } : null;
  }
  if ('pl' in x) {
    if (put.has(x.pl)) return null;
    const q = mir.ploskosti.find((p) => p.id === x.pl);
    const g = q ? geometriyaPl(q, mir, put) : null;
    return g ? { t: 'p', o: g.o, n: g.n } : null;
  }
  const g = oporaGeom(x, mir, put);
  return g ? { t: 'l', o: g.o, d: g.d } : null;
}

type Itog = { p: V3 } | { net: string };

function peresech(a: ObjGeom, b: ObjGeom): Itog {
  if (a.t === 'p' && b.t === 'p') return { net: 'Две плоскости пересекаются по прямой, а не в точке' };
  if (a.t === 'p') return peresech(b, a);
  if (b.t === 'p') {
    // Прямая и плоскость
    const dn = dot3(b.n, a.d);
    if (Math.abs(dn) < 1e-9 * len3(a.d)) {
      return Math.abs(dot3(b.n, sub3(a.o, b.o))) < 1e-7 ? { net: 'Прямая лежит в плоскости — общих точек бесконечно много' } : { net: 'Прямая параллельна плоскости — общей точки нет' };
    }
    return { p: add3(a.o, mul3(a.d, dot3(b.n, sub3(b.o, a.o)) / dn)) };
  }
  // Две прямые
  const m = cross3(a.d, b.d);
  const w = sub3(b.o, a.o);
  if (len3(m) < 1e-9 * len3(a.d) * len3(b.d)) {
    return len3(cross3(a.d, w)) < 1e-9 * Math.max(1, len3(a.d) * len3(w)) ? { net: 'Это одна и та же прямая' } : { net: 'Прямые параллельны — общей точки нет' };
  }
  if (Math.abs(dot3(w, norm3(m))) > 1e-7 * Math.max(1, len3(w))) return { net: 'Прямые скрещиваются — общей точки нет' };
  return { p: add3(a.o, mul3(a.d, dot3(cross3(w, b.d), m) / dot3(m, m))) };
}

/** Точка пересечения двух объектов; null — пересечения нет (или опор больше нет). */
export function tochkaPeresecheniya(a: Obj, b: Obj, mir: Mir3, put: ReadonlySet<string> = new Set()): V3 | null {
  const A = objGeom(a, mir, put);
  const B = objGeom(b, mir, put);
  if (!A || !B) return null;
  const r = peresech(A, B);
  return 'p' in r ? r.p : null;
}

/** Прямая пересечения двух плоскостей (граней); параллельные — null. */
export function pryamayaPeresecheniya(a: PlOpora, b: PlOpora, mir: Mir3, put: ReadonlySet<string> = new Set()): { o: V3; d: V3 } | null {
  const A = objGeom(a, mir, put);
  const B = objGeom(b, mir, put);
  if (A?.t !== 'p' || B?.t !== 'p') return null;
  const d = cross3(A.n, B.n);
  const dd = dot3(d, d);
  if (dd < 1e-16) return null;
  // Точка на обеих плоскостях — ближайшая к началу координат
  const h1 = dot3(A.n, A.o);
  const h2 = dot3(B.n, B.o);
  const o = mul3(add3(mul3(cross3(B.n, d), h1), mul3(cross3(d, A.n), h2)), 1 / dd);
  return { o, d };
}

/** Почему пересечения нет — для подсказки; null — пересечение есть. */
export function pochemuNetPeresech(a: Obj, b: Obj, mir: Mir3): string | null {
  const A = objGeom(a, mir);
  const B = objGeom(b, mir);
  if (!A || !B) return 'Не получилось: опоры больше нет';
  if (A.t === 'p' && B.t === 'p') {
    if (len3(cross3(A.n, B.n)) > 1e-8) return null;
    return Math.abs(dot3(A.n, sub3(B.o, A.o))) < 1e-7 ? 'Это одна и та же плоскость' : 'Плоскости параллельны — пересечения нет';
  }
  const r = peresech(A, B);
  return 'net' in r ? r.net : null;
}

/** Имя объекта в описании: «AC₁», «a», «оси z», «α», «(ABC)». */
export function imyaObj(x: Obj, mir: Mir3): string {
  if ('os' in x) return `оси ${'xyz'[x.os]}`;
  if ('r' in x) return (mir.poly?.labels[x.r[0]] ?? '?') + (mir.poly?.labels[x.r[1]] ?? '?');
  if ('gran' in x) return `(${(mir.poly?.faces[x.gran] ?? []).slice(0, 3).map((i) => mir.poly?.labels[i] ?? '').join('')})`;
  if ('pl' in x) return mir.ploskosti.find((p) => p.id === x.pl)?.imya ?? '?';
  const l = mir.linii.find((q) => q.id === x.l);
  return l ? imyaLinii(l, mir) : '?';
}
