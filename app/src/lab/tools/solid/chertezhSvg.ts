import { LC } from '../../core/colors.ts';
import { edges } from '../../math/polyhedra.ts';
import { edgePointPos, sectionThrough } from '../../math/section.ts';
import { add3, cross3, dot3, len3, mul3, norm3, sub3, type V3 } from '../../math/vec.ts';
import { obrezat } from '../../math/pryamye.ts';
import { vRamke } from '../../math/ploskosti.ts';
import { center, CVET_OSI, deleniya, kameraSceny, osiSceny, ramka } from './kadr.ts';
import type { SceneSpec } from './Solid3D';

/**
 * Чертёж 3D-фигуры в SVG — для печати и для вставки в конспект: та же
 * проекция, что на доске, но как в учебнике — видимые линии сплошные,
 * невидимые пунктиром, точки и подписи чёрным по белому. Многогранники и
 * пустое пространство; тела вращения — нет (null).
 */

type P = { x: number; y: number };
type Otrezok = [V3, V3];

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n1 = (x: number) => (Math.round(x * 10) / 10).toString();

export function chertezhSvg(spec: SceneSpec, w: number, h: number): string | null {
  if (spec.round || spec.unfold > 0) return null;
  const k = kameraSceny(spec, w, h);
  const os = norm3(cross3(k.up, k.dir));
  const oy = cross3(k.dir, os);
  const t = Math.tan((k.fov * Math.PI) / 360);
  const pr = (v: V3): P => {
    const d = sub3(v, k.glaz);
    const z = -dot3(d, k.dir);
    return { x: ((dot3(d, os) / z / (t * (w / h)) + 1) / 2) * w, y: ((1 - dot3(d, oy) / z / t) / 2) * h };
  };

  /* Невидимое — что закрыто телом: луч от точки к глазу проходит внутри
     (тела доски выпуклые — это пересечение полупространств граней). */
  const poly = spec.poly;
  const gr = poly
    ? poly.faces.map((f) => {
        const [a, b, c] = [poly.vertices[f[0]!]!, poly.vertices[f[1]!]!, poly.vertices[f[2]!]!];
        const n = norm3(cross3(sub3(b, a), sub3(c, a)));
        return { n, d: dot3(n, a), f };
      })
    : [];
  const skryta = (X: V3): boolean => {
    if (!gr.length || spec.mode === 'wire') return false;
    const v = sub3(k.glaz, X);
    let t0 = 1e-7;
    let t1 = 1;
    for (const g of gr) {
      const a = dot3(g.n, v);
      const b = g.d - 1e-9 - dot3(g.n, X);
      if (Math.abs(a) < 1e-12) {
        if (b < 0) return false;
        continue;
      }
      if (a > 0) t1 = Math.min(t1, b / a);
      else t0 = Math.max(t0, b / a);
      if (t1 - t0 < 1e-6) return false;
    }
    return t1 - t0 > 1e-6;
  };
  /** Отрезок кусками: видимые и невидимые подряд — одним куском. */
  const kuski = (a: V3, b: V3): { vid: boolean; a: V3; b: V3 }[] => {
    const N = gr.length ? 48 : 1;
    const out: { vid: boolean; a: V3; b: V3 }[] = [];
    const tochka = (s: number) => add3(a, mul3(sub3(b, a), s));
    for (let i = 0; i < N; i++) {
      const vid = !skryta(tochka((i + 0.5) / N));
      const last = out.at(-1);
      if (last && last.vid === vid) last.b = tochka((i + 1) / N);
      else out.push({ vid, a: tochka(i / N), b: tochka((i + 1) / N) });
    }
    return out;
  };

  /** Заливки — нижним слоем: рёбра и стороны сечений поверх них. */
  const zalivki: string[] = [];
  const sloi: string[] = [];
  const liniya = (a: V3, b: V3, cvet: string, sh: number, punktir = false) => {
    const A = pr(a);
    const B = pr(b);
    sloi.push(
      `<line x1="${n1(A.x)}" y1="${n1(A.y)}" x2="${n1(B.x)}" y2="${n1(B.y)}" stroke="${cvet}" stroke-width="${sh}"${punktir ? ` stroke-dasharray="${n1(sh * 3)} ${n1(sh * 2.5)}"` : ''}/>`,
    );
  };
  /** Как на доске: видимое сплошным, закрытое телом — пунктиром и тоньше. */
  const rebra = (pary: Otrezok[], cvet: string, sh: number) => {
    for (const [a, b] of pary) for (const q of kuski(a, b)) liniya(q.a, q.b, cvet, q.vid ? sh : sh * 0.75, !q.vid);
  };
  const mnogougolnik = (pts: V3[], cvet: string, prozr: number) => {
    zalivki.push(`<polygon points="${pts.map(pr).map((q) => `${n1(q.x)},${n1(q.y)}`).join(' ')}" fill="${cvet}" fill-opacity="${prozr}"/>`);
  };
  const podpisi: string[] = [];
  const podpis = (q: P, text: string, cvet: string = LC.ink, kursiv = true, razmer = 14) => {
    podpisi.push(
      `<text x="${n1(q.x)}" y="${n1(q.y)}" fill="${cvet}" font-size="${razmer}"${kursiv ? ' font-style="italic"' : ''} text-anchor="middle" dominant-baseline="central">${esc(text)}</text>`,
    );
  };
  const krug = (q: P, r: number, cvet: string) => sloi.push(`<circle cx="${n1(q.x)}" cy="${n1(q.y)}" r="${r}" fill="${cvet}"/>`);
  /** Подпись в стороне от центра чертежа — не на линии. */
  const cc = pr(center(spec).c);
  const vstoronu = (q: P, d = 13): P => {
    const dx = q.x - cc.x;
    const dy = q.y - cc.y;
    const l = Math.hypot(dx, dy) || 1;
    return { x: q.x + (dx / l) * d, y: q.y + (dy / l) * d };
  };

  /* Сетка и оси */
  if (spec.osi || spec.setka) {
    const o = osiSceny(spec);
    if (spec.setka) {
      const a0 = Math.ceil(o.minus / o.shag) * o.shag;
      const a1 = Math.floor(o.plus / o.shag) * o.shag;
      for (let v = a0; v <= a1 + 1e-9; v += o.shag) {
        liniya([v, a0, 0], [v, a1, 0], LC.silver, 0.7);
        liniya([a0, v, 0], [a1, v, 0], LC.silver, 0.7);
      }
    }
    if (spec.osi) {
      const r = center(spec).r;
      for (let a = 0; a < 3; a++) {
        const e = (v: number): V3 => [a === 0 ? v : 0, a === 1 ? v : 0, a === 2 ? v : 0];
        const cvet = CVET_OSI[a]!;
        rebra([[e(o.minus), e(o.plus)]], cvet, 1.3);
        const poperek: V3 = a === 2 ? [r * 0.025, 0, 0] : [0, 0, r * 0.025];
        for (const v of deleniya(o)) liniya(sub3(e(v), poperek), add3(e(v), poperek), cvet, 1.2);
        // Стрелка — в сторону оси на экране
        const K = pr(e(o.plus));
        const Z = pr(e(o.plus * 0.9));
        const dx = K.x - Z.x;
        const dy = K.y - Z.y;
        const l = Math.hypot(dx, dy) || 1;
        const ux = dx / l;
        const uy = dy / l;
        sloi.push(
          `<polygon points="${n1(K.x)},${n1(K.y)} ${n1(K.x - ux * 9 - uy * 3.5)},${n1(K.y - uy * 9 + ux * 3.5)} ${n1(K.x - ux * 9 + uy * 3.5)},${n1(K.y - uy * 9 - ux * 3.5)}"  fill="${cvet}"/>`,
        );
        podpis({ x: K.x + ux * 10, y: K.y + uy * 10 }, 'xyz'[a]!, cvet);
      }
    }
  }

  /* Тело: видимые грани чуть закрашены цветом тела */
  if (poly) {
    if (spec.mode !== 'wire')
      for (const g of gr)
        if (dot3(g.n, sub3(k.glaz, poly.vertices[g.f[0]!]!)) > 0)
          mnogougolnik(
            g.f.map((i) => poly.vertices[i]!),
            spec.color,
            spec.mode === 'solid' ? 0.35 : 0.1,
          );
    rebra(
      edges(poly).map(([a, b]) => [poly.vertices[a]!, poly.vertices[b]!]),
      LC.ink,
      1.8,
    );
    if (spec.diagonals) {
      const naGrani = (a: number, b: number) => poly.faces.some((f) => f.includes(a) && f.includes(b));
      const d: Otrezok[] = [];
      for (let a = 0; a < poly.vertices.length; a++)
        for (let b = a + 1; b < poly.vertices.length; b++) if (!naGrani(a, b)) d.push([poly.vertices[a]!, poly.vertices[b]!]);
      rebra(d, LC.violet, 1.3);
    }
    if (spec.height) {
      const top = poly.vertices.reduce((m, v) => (v[2] > m[2] ? v : m));
      if (top[2] > 1e-6) rebra([[top, [top[0], top[1], 0]]], LC.crimson, 1.4);
    }
    if (spec.section) {
      const s = sectionThrough(poly, spec.section[0]!, spec.section[1]!, spec.section[2]!);
      if (s) {
        mnogougolnik(s.points, LC.amber, 0.35);
        rebra(s.points.map((q, i) => [q, s.points[(i + 1) % s.points.length]!] as Otrezok), LC.amber, 2);
      }
      spec.section.forEach((ep, i) => {
        const q = pr(edgePointPos(poly, ep));
        krug(q, 3.2, LC.ink);
        podpis({ x: q.x + 9, y: q.y - 9 }, 'KLM'[i]!);
      });
    }
  }

  /* Плоскости: светлый кусок в рамке сцены и сечение тела */
  const { min, max } = ramka(spec);
  for (const pl of spec.ploskosti) {
    const pts = vRamke(pl.g, min, max);
    if (!pts) continue;
    mnogougolnik(pts, pl.cvet, 0.08);
    pts.forEach((q, i) => liniya(q, pts[(i + 1) % pts.length]!, pl.cvet, 0.8));
    if (pl.sech) {
      mnogougolnik(pl.sech, pl.cvet, 0.3);
      rebra(pl.sech.map((q, i) => [q, pl.sech![(i + 1) % pl.sech!.length]!] as Otrezok), pl.cvet, 2);
    }
    // Имя — у вершины куска, дальней от центра
    const ugol = pts.map(pr).reduce((m, q) => (Math.hypot(q.x - cc.x, q.y - cc.y) > Math.hypot(m.x - cc.x, m.y - cc.y) ? q : m));
    podpis({ x: ugol.x + (cc.x - ugol.x) * 0.08, y: ugol.y + (cc.y - ugol.y) * 0.08 }, pl.imya, pl.cvet);
  }

  /* Прямые построений — обрезаны рамкой, как на доске */
  const r = center(spec).r;
  for (const l of spec.linii) {
    const tt = obrezat(l.g, min, max);
    if (!tt) continue;
    const a = add3(l.g.o, mul3(l.g.d, tt[0]));
    const b = add3(l.g.o, mul3(l.g.d, tt[1]));
    rebra([[a, b]], LC.teal, 1.5);
    const o = l.g.osnovanie;
    if (o) {
      const s = r * 0.07;
      const u = norm3(o.k);
      const zn = dot3(sub3(mul3(add3(min, max), 0.5), o.h), u) < 0 ? -1 : 1;
      const v = norm3(sub3(l.g.o, o.h));
      if (len3(cross3(u, v)) > 1e-6) {
        const p1 = add3(o.h, mul3(u, s * zn));
        const p3 = add3(o.h, mul3(v, s));
        rebra([[p1, add3(p1, mul3(v, s))], [add3(p1, mul3(v, s)), p3]], LC.teal, 1);
      }
    }
    if (l.imya) {
      const B = pr(b);
      podpis({ x: B.x + 8, y: B.y - 8 }, l.imya, LC.teal);
    }
  }

  /* Сечение по шагам: стороны цветом плоскости, вспомогательное — пунктиром */
  if (spec.shagi) {
    for (const [a, b] of spec.shagi.vspom) liniya(a, b, LC.grey, 1, true);
    rebra(spec.shagi.storony, spec.shagi.cvet, 2);
  }

  /* Измерения — красным, с числом */
  for (const iz of spec.izmereniya) {
    rebra(iz.ch.linii, LC.red, 1.8);
    for (const [a, b] of iz.ch.punktir) liniya(a, b, LC.red, 1.2, true);
    rebra(iz.ch.znaki, LC.red, 1);
    podpis(pr(iz.ch.metka), iz.ch.znachenie, LC.red, false, 12);
  }

  /* Вершины и точки — поверх линий; подписи — снаружи от центра */
  if (poly && spec.labels) poly.vertices.forEach((v, i) => podpis(vstoronu(pr(v)), poly.labels[i] ?? ''));
  for (const q of spec.tochki) {
    const Q = pr(q.p);
    krug(Q, 3.2, LC.ink);
    podpis({ x: Q.x + 9, y: Q.y - 9 }, q.imya);
  }
  for (const q of spec.shagi?.tochki ?? []) {
    const Q = pr(q.p);
    krug(Q, q.sled ? 2.4 : 3.2, q.sled ? LC.grey : LC.ink);
    podpis({ x: Q.x + 9, y: Q.y - 9 }, q.imya, q.sled ? LC.grey : LC.ink);
  }

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="'Times New Roman', Times, serif" stroke-linecap="round">`,
    `<rect width="${w}" height="${h}" fill="${LC.white}"/>`,
    ...zalivki,
    ...sloi,
    ...podpisi,
    '</svg>',
  ].join('\n');
}
