import type { Polyhedron } from './polyhedra.ts';
import { add3, cross3, dot3, fmt, len3, mul3, sub3, type V3 } from './vec.ts';
import { karkas, novoeImya, refPolozhenie, vGrani, type Ref } from './tochki.ts';
import { geometriyaPl, sechenie, type Mir3, type Ploskost } from './ploskosti.ts';

/**
 * Сечение по шагам — методом следов, как у доски: есть точки плоскости на
 * поверхности тела; две точки в одной грани — сторона сечения; в
 * параллельных гранях стороны параллельны; иначе прямую из грани продлеваем
 * до пересечения с прямой ребра — получаем след в соседней грани. Шаги
 * считаются заново из построения: подвинули точку — шаги тоже.
 */

export interface TochkaShaga {
  imya: string;
  p: V3;
  /** След — вспомогательная точка вне тела (на продолжении ребра). */
  sled?: boolean;
}

export interface Shag {
  text: string;
  /** Точки, появившиеся на этом шаге. */
  tochki: TochkaShaga[];
  /** Стороны сечения, проведённые на этом шаге. */
  storony: [V3, V3][];
  /** Вспомогательные продолжения прямых и рёбер — пунктиром. */
  vspom: [V3, V3][];
  /** Последний шаг — сечение целиком. */
  itog?: V3[];
}

type Izvestnaya = { imya: string; p: V3 };

/** Имя грани, как в учебнике: от вершины с меньшим номером, к меньшему соседу — «(ABB₁A₁)». */
function imyaGrani(poly: Polyhedron, f: number): string {
  const F = poly.faces[f] ?? [];
  const n = F.length;
  const i0 = F.indexOf(Math.min(...F));
  const vpered = F[(i0 + 1) % n]! < F[(i0 + n - 1) % n]!;
  const por = F.map((_, k) => F[(i0 + (vpered ? k : n - k)) % n]!);
  return `(${por.map((i) => poly.labels[i] ?? '').join('')})`;
}

/** Точки, которыми задана плоскость (если они есть у её построения). */
function opornye(p: Ploskost): Ref[] {
  switch (p.vid) {
    case 'tri':
      return [p.a, p.b, p.c];
    case 'pryamaya':
    case 'parallel':
    case 'perp':
      return [p.a];
    case 'dve':
      return [];
  }
}

/** Шаги построения сечения тела плоскостью p; не выходит — {net: почему}. */
export function shagiSecheniya(p: Ploskost, mir: Mir3, zanyato: readonly string[]): { shagi: Shag[] } | { net: string } {
  const poly = mir.poly;
  if (!poly) return { net: 'Сечение по шагам — у многогранников' };
  const g = geometriyaPl(p, mir);
  if (!g) return { net: 'Плоскость не построена' };
  const s = sechenie(poly, g);
  if (!s) return { net: 'Плоскость не пересекает тело' };
  const scale = Math.max(...poly.vertices.map((v) => len3(v))) || 1;
  const eps = 1e-7 * scale;
  const ravny = (a: V3, b: V3) => len3(sub3(a, b)) < eps;
  const vAlfa = (X: V3) => Math.abs(dot3(g.n, sub3(X, g.o))) < eps;
  const grani = poly.faces.map((_, f) => karkas(poly, f)!);
  const vPloskostiGrani = (X: V3, f: number) => {
    const k = grani[f]!;
    return Math.abs(dot3(k.n, sub3(X, k.o))) < eps * len3(k.n);
  };
  const centr = mul3(poly.vertices.reduce((m, q) => add3(m, q), [0, 0, 0] as V3), 1 / poly.vertices.length);
  const naPoverhnosti = (X: V3) => grani.some((_, f) => vPloskostiGrani(X, f) && vGrani(poly, f, X));

  // Имена: вершины тела и точки построений — свои, новые — следующие свободные буквы
  const imena = new Set(zanyato);
  const imyaDlya = (X: V3): string => {
    const v = poly.vertices.findIndex((q) => ravny(q, X));
    if (v >= 0) return poly.labels[v]!;
    for (const t of mir.tochki) {
      const q = refPolozhenie({ p: t.id }, poly, mir.tochki, undefined, mir);
      if (q && ravny(q, X)) return t.imya;
    }
    const n = novoeImya(imena);
    imena.add(n);
    return n;
  };

  const izv: Izvestnaya[] = [];
  const uzhe = (X: V3) => izv.find((q) => ravny(q.p, X));
  const dobavit = (X: V3, sled = false): { t: Izvestnaya; nova: TochkaShaga | null } => {
    const est = uzhe(X);
    if (est) return { t: est, nova: null };
    const t = { imya: imyaDlya(X), p: X };
    izv.push(t);
    const v = poly.vertices.some((q) => ravny(q, X));
    return { t, nova: v ? null : { imya: t.imya, p: X, ...(sled ? { sled } : {}) } };
  };

  // Дано: точки построения на поверхности тела и вершины в плоскости
  for (const r of opornye(p)) {
    const X = refPolozhenie(r, poly, mir.tochki, undefined, mir);
    if (X && vAlfa(X) && naPoverhnosti(X)) dobavit(X);
  }
  poly.vertices.forEach((v) => {
    if (vAlfa(v)) dobavit(v);
  });
  const shagi: Shag[] = [];
  if (izv.length) shagi.push({ text: `Дано: ${izv.map((t) => t.imya).join(', ')} — точки плоскости ${p.imya} на поверхности тела`, tochki: [], storony: [], vspom: [] });

  // Стороны сечения и их грани
  const n = s.points.length;
  const storony = s.points.map((P, i) => [P, s.points[(i + 1) % n]!] as [V3, V3]);
  const granStorony = storony.map(([P, Q]) => grani.findIndex((_, f) => vPloskostiGrani(P, f) && vPloskostiGrani(Q, f)));
  const gotovo = new Set<number>(); // проведённые стороны
  const liniyaGrani = new Map<number, [V3, V3]>(); // грань → её сторона сечения

  const provesti = (i: number, cherez: Izvestnaya[], text: (konci: string) => string) => {
    const [P, Q] = storony[i]!;
    const a = dobavit(P);
    const b = dobavit(Q);
    const vspom: [V3, V3][] = [];
    // Точка вне стороны (след) — пунктир от неё до ближнего конца
    for (const t of cherez) {
      if (ravny(t.p, P) || ravny(t.p, Q)) continue;
      const blizh = len3(sub3(t.p, P)) < len3(sub3(t.p, Q)) ? P : Q;
      const AB = sub3(Q, P);
      const k = dot3(sub3(t.p, P), AB) / dot3(AB, AB);
      if (k < 0 || k > 1) vspom.push([t.p, blizh]);
    }
    gotovo.add(i);
    liniyaGrani.set(granStorony[i]!, [P, Q]);
    // Сначала известный конец, потом новый: «через M … MN»
    const konci = a.nova && !b.nova ? b.t.imya + a.t.imya : a.t.imya + b.t.imya;
    shagi.push({ text: text(konci), tochki: [a.nova, b.nova].filter((x): x is TochkaShaga => !!x), storony: [[P, Q]], vspom });
  };

  for (let shag = 0; shag < 40 && gotovo.size < n; shag++) {
    // 1. Две известные точки в плоскости одной грани — сторона сечения
    let sdelano = false;
    for (let i = 0; i < n && !sdelano; i++) {
      if (gotovo.has(i)) continue;
      const f = granStorony[i]!;
      if (f < 0) continue;
      const v = izv.filter((t) => vPloskostiGrani(t.p, f));
      if (v.length < 2) continue;
      const [x, y] = v;
      const G = imyaGrani(poly, f);
      const [P, Q] = storony[i]!;
      const pryamo = [x!, y!].every((t) => ravny(t.p, P) || ravny(t.p, Q));
      provesti(i, [x!, y!], (k) =>
        pryamo ? `${x!.imya} и ${y!.imya} — в одной грани ${G}: соединяем, ${k} — сторона сечения` : `${x!.imya} и ${y!.imya} — в плоскости грани ${G}: прямая ${x!.imya}${y!.imya} пересекает грань по отрезку ${k} — сторона сечения`,
      );
      sdelano = true;
    }
    if (sdelano) continue;

    // 2. Параллельные грани: стороны сечения в них параллельны
    for (let i = 0; i < n && !sdelano; i++) {
      if (gotovo.has(i)) continue;
      const f = granStorony[i]!;
      if (f < 0) continue;
      const t = izv.find((q) => vPloskostiGrani(q.p, f));
      if (!t) continue;
      for (const [h, [A, B]] of liniyaGrani) {
        if (len3(cross3(grani[h]!.n, grani[f]!.n)) > 1e-9 * len3(grani[h]!.n) * len3(grani[f]!.n)) continue;
        const imA = uzhe(A)!.imya;
        const imB = uzhe(B)!.imya;
        provesti(i, [t], (k) => `Грани ${imyaGrani(poly, h)} и ${imyaGrani(poly, f)} параллельны — стороны сечения в них параллельны: через ${t.imya} проводим прямую ∥ ${imA}${imB}, ${k} — сторона сечения`);
        sdelano = true;
        break;
      }
    }
    if (sdelano) continue;

    // 3. След: продлеваем сторону сечения до пересечения с прямой ребра той же грани
    let luchshiy: { X: V3; u: number; v: number; h: number; A: V3; B: V3; d: number } | null = null;
    for (const [h, [A, B]] of liniyaGrani) {
      const idx = poly.faces[h]!;
      for (let j = 0; j < idx.length; j++) {
        const u = idx[j]!;
        const v = idx[(j + 1) % idx.length]!;
        const U = poly.vertices[u]!;
        const V = poly.vertices[v]!;
        const d1 = sub3(B, A);
        const d2 = sub3(V, U);
        const m = cross3(d1, d2);
        if (len3(m) < 1e-9 * len3(d1) * len3(d2)) continue;
        const X = add3(A, mul3(d1, dot3(cross3(sub3(U, A), d2), m) / dot3(m, m)));
        if (uzhe(X)) continue;
        // Соседняя грань по этому ребру: ещё не готова и в ней уже есть точка
        const sosed = poly.faces.findIndex((F, f) => f !== h && F.includes(u) && F.includes(v));
        if (sosed < 0) continue;
        const nuzhna = storony.some((_, i) => !gotovo.has(i) && granStorony[i] === sosed);
        if (!nuzhna || !izv.some((q) => vPloskostiGrani(q.p, sosed))) continue;
        const d = len3(sub3(X, centr));
        if (!luchshiy || d < luchshiy.d) luchshiy = { X, u, v, h, A, B, d };
      }
    }
    if (!luchshiy) {
      // 4. Ни одной стороны ещё нет: прямая через две точки и её проекция на
      // плоскость грани пересекаются в следе на этой плоскости
      let sled: { X: V3; x: Izvestnaya; y: Izvestnaya; f: number; d: number } | null = null;
      for (let f = 0; f < grani.length; f++) {
        const nuzhna = storony.some((_, i) => !gotovo.has(i) && granStorony[i] === f);
        if (!nuzhna || !izv.some((q) => vPloskostiGrani(q.p, f))) continue;
        const k = grani[f]!;
        for (const x of izv)
          for (const y of izv) {
            if (x === y || vPloskostiGrani(x.p, f) || vPloskostiGrani(y.p, f)) continue;
            const d = sub3(y.p, x.p);
            const dn = dot3(k.n, d);
            if (Math.abs(dn) < 1e-9 * len3(k.n) * len3(d)) continue;
            const X = add3(x.p, mul3(d, dot3(k.n, sub3(k.o, x.p)) / dn));
            if (uzhe(X)) continue;
            const dd = len3(sub3(X, centr));
            if (!sled || dd < sled.d) sled = { X, x, y, f, d: dd };
          }
      }
      if (sled) {
        const { X, x, y, f } = sled;
        const k = grani[f]!;
        const pr = (P: V3) => sub3(P, mul3(k.n, dot3(k.n, sub3(P, k.o)) / dot3(k.n, k.n)));
        const xp = pr(x.p);
        const yp = pr(y.p);
        const vx = poly.vertices.findIndex((q) => ravny(q, xp));
        const vy = poly.vertices.findIndex((q) => ravny(q, yp));
        const ix = vx >= 0 ? poly.labels[vx]! : `${x.imya}′`;
        const iy = vy >= 0 ? poly.labels[vy]! : `${y.imya}′`;
        const a = dobavit(X, true);
        const G = imyaGrani(poly, f);
        const blizh = (P: V3, Q: V3) => (len3(sub3(X, P)) < len3(sub3(X, Q)) ? P : Q);
        shagi.push({
          text: `Проецируем ${x.imya} и ${y.imya} на плоскость ${G}: ${ix} и ${iy}. Прямые ${x.imya}${y.imya} и ${ix}${iy} пересекаются в ${a.t.imya} — след плоскости ${p.imya} на плоскости ${G}`,
          tochki: [...(vx < 0 ? [{ imya: ix, p: xp, sled: true }] : []), ...(vy < 0 ? [{ imya: iy, p: yp, sled: true }] : []), ...(a.nova ? [a.nova] : [])],
          storony: [],
          vspom: [
            [x.p, xp],
            [y.p, yp],
            [blizh(x.p, y.p), X],
            [blizh(xp, yp), X],
            [x.p, y.p],
            [xp, yp],
          ],
        });
        continue;
      }
    }
    if (luchshiy) {
      const { X, u, v, A, B } = luchshiy;
      const a = dobavit(X, true);
      const ab = uzhe(A)!.imya + uzhe(B)!.imya;
      const rebro = poly.labels[Math.min(u, v)]! + poly.labels[Math.max(u, v)]!;
      const U = poly.vertices[u]!;
      const V = poly.vertices[v]!;
      const sosed = poly.faces.findIndex((F, f) => f !== luchshiy!.h && F.includes(u) && F.includes(v));
      shagi.push({
        text: `Продолжим ${ab} и ребро ${rebro} до пересечения: ${a.t.imya} = ${ab} ∩ ${rebro} — след, он лежит и в плоскости грани ${imyaGrani(poly, sosed)}`,
        tochki: a.nova ? [a.nova] : [],
        storony: [],
        vspom: [
          [len3(sub3(X, A)) < len3(sub3(X, B)) ? A : B, X],
          [len3(sub3(X, U)) < len3(sub3(X, V)) ? U : V, X],
        ],
      });
      continue;
    }
    break;
  }

  // Что не вышло методом следов — достраиваем разом
  const ostalis = storony.map((_, i) => i).filter((i) => !gotovo.has(i));
  if (ostalis.length) {
    const t: TochkaShaga[] = [];
    for (const i of ostalis)
      for (const X of storony[i]!) {
        const a = dobavit(X);
        if (a.nova) t.push(a.nova);
      }
    shagi.push({ text: 'Достраиваем остальные стороны сечения по граням', tochki: t, storony: ostalis.map((i) => storony[i]!), vspom: [] });
  }
  const imya = s.points.map((X) => uzhe(X)?.imya ?? '').join('');
  shagi.push({ text: `Сечение ${imya}: ${s.type}, S = ${fmt(s.area, 3)}`, tochki: [], storony: [], vspom: [], itog: s.points });
  return { shagi };
}
