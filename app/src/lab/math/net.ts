import { EPS, cross3, dot3, len3, mul3, norm3, rotateAround, sub3, type P2, type V3 } from './vec.ts';
import { centroid, faceNormal, polygonArea3, type Polyhedron } from './polyhedra.ts';

interface Hinge {
  face: number;
  parent: number;
  a: V3; // точка оси
  u: V3; // направление оси
  angle: number; // угол раскрытия при t = 1
}

export interface NetPlan {
  root: number;
  order: number[]; // грани в порядке обхода (родитель раньше ребёнка)
  hinges: Map<number, Hinge>;
}

/**
 * Дерево развёртки: обход граней в ширину от корня (основания), у каждой
 * грани — шарнир по общему ребру с родителем и угол, на который её надо
 * повернуть, чтобы она легла в плоскость родителя.
 */
export function planNet(p: Polyhedron, root = defaultRoot(p)): NetPlan {
  const edgeFaces = new Map<string, number[]>();
  p.faces.forEach((f, fi) => {
    for (let i = 0; i < f.length; i++) {
      const a = f[i]!;
      const b = f[(i + 1) % f.length]!;
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      edgeFaces.set(key, [...(edgeFaces.get(key) ?? []), fi]);
    }
  });
  const hinges = new Map<number, Hinge>();
  const order = [root];
  const seen = new Set([root]);
  for (let qi = 0; qi < order.length; qi++) {
    const fi = order[qi]!;
    const f = p.faces[fi]!;
    for (let i = 0; i < f.length; i++) {
      const a = f[i]!;
      const b = f[(i + 1) % f.length]!;
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      for (const g of edgeFaces.get(key) ?? []) {
        if (seen.has(g)) continue;
        seen.add(g);
        order.push(g);
        const A = p.vertices[a]!;
        const u = norm3(sub3(p.vertices[b]!, A));
        const nf = faceNormal(p, f);
        const ng = faceNormal(p, p.faces[g]!);
        const phi = Math.acos(Math.max(-1, Math.min(1, dot3(nf, ng))));
        // Знак: поворот нормали ребёнка на угол должен дать нормаль родителя.
        const test = rotateAround(ng, [0, 0, 0], u, phi);
        const angle = len3(sub3(test, nf)) < 1e-6 ? phi : -phi;
        hinges.set(g, { face: g, parent: fi, a: A, u, angle });
      }
    }
  }
  return { root, order, hinges };
}

/** Корень — самая большая грань, среди равных — самая низкая (основание). */
export function defaultRoot(p: Polyhedron): number {
  let best = 0;
  let bestA = -Infinity;
  let bestZ = Infinity;
  p.faces.forEach((f, i) => {
    const pts = f.map((k) => p.vertices[k]!);
    const a = polygonArea3(pts);
    const z = centroid(pts)[2];
    if (a > bestA + 1e-9 || (Math.abs(a - bestA) <= 1e-9 && z < bestZ)) {
      best = i;
      bestA = a;
      bestZ = z;
    }
  });
  return best;
}

/** Вершины каждой грани при раскрытии t ∈ [0, 1]. */
export function unfold(p: Polyhedron, t: number, plan = planNet(p)): V3[][] {
  return p.faces.map((f, fi) => {
    const chain: Hinge[] = [];
    let cur = fi;
    while (cur !== plan.root) {
      const h = plan.hinges.get(cur);
      if (!h) break;
      chain.push(h);
      cur = h.parent;
    }
    return f.map((vi) => {
      let v = p.vertices[vi]!;
      for (const h of chain) v = rotateAround(v, h.a, h.u, h.angle * t);
      return v;
    });
  });
}

/** Плоская развёртка в координатах плоскости корневой грани. */
export function flatNet(p: Polyhedron, plan = planNet(p)): P2[][] {
  const faces3 = unfold(p, 1, plan);
  const root = faces3[plan.root]!;
  const o = root[0]!;
  const n = faceNormal(p, p.faces[plan.root]!);
  const ex = norm3(sub3(root[1]!, o));
  // Смотрим на корень снаружи тела «снизу»: ey = n × ex сохраняет обход.
  const ey = cross3(n, ex);
  return faces3.map((f) => f.map((v) => ({ x: dot3(sub3(v, o), ex), y: dot3(sub3(v, o), ey) })));
}

/** Отклонение граней от плоскости корня при t = 1 (для проверки). */
export function netFlatness(p: Polyhedron, plan = planNet(p)): number {
  const faces3 = unfold(p, 1, plan);
  const root = faces3[plan.root]!;
  const n = faceNormal(p, p.faces[plan.root]!);
  const d = dot3(n, root[0]!);
  let worst = 0;
  for (const f of faces3) for (const v of f) worst = Math.max(worst, Math.abs(dot3(n, v) - d));
  return worst;
}

/** Развёртка конуса: угол сектора (в градусах) = 360 · r / l. */
export function coneNet(r: number, h: number): { l: number; angleDeg: number; lateral: number } {
  const l = Math.hypot(r, h);
  return { l, angleDeg: (360 * r) / l, lateral: Math.PI * r * l };
}

/** Развёртка цилиндра: прямоугольник 2πr × h и два круга. */
export function cylinderNet(r: number, h: number): { width: number; height: number; total: number } {
  return { width: 2 * Math.PI * r, height: h, total: 2 * Math.PI * r * h + 2 * Math.PI * r * r };
}

export { EPS, mul3 };
