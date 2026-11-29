import { rotateAround, type V3 } from './vec.ts';

/**
 * Тела вращения: развёртка цилиндра и конуса с анимацией и «заметание»
 * поверхности вращением образующей фигуры. Ось тела — z, основание на z = 0.
 * Сетка: треугольники (по три вершины подряд) и линии-контуры.
 */
export interface RoundMesh {
  tris: V3[];
  lines: [V3, V3][];
  /** Образующая фигура (для «как получается»), выделяется цветом. */
  figTris: V3[];
  figLines: [V3, V3][];
}

export type RoundKind = 'cylinder' | 'cone' | 'sphere';

const SEG = 64;
const Y: V3 = [0, 1, 0];

function quad(out: V3[], a: V3, b: V3, c: V3, d: V3) {
  out.push(a, b, c, a, c, d);
}

/** Диск радиуса r в плоскости z = z0, затем поворот вокруг петли. */
function disc(r: number, z0: number, hinge: V3, angle: number): { tris: V3[]; rim: [V3, V3][] } {
  const tris: V3[] = [];
  const rim: [V3, V3][] = [];
  const f = (p: V3) => rotateAround(p, hinge, Y, angle);
  const c = f([0, 0, z0]);
  for (let i = 0; i < SEG; i++) {
    const a = (2 * Math.PI * i) / SEG;
    const b = (2 * Math.PI * (i + 1)) / SEG;
    const p = f([r * Math.cos(a), r * Math.sin(a), z0]);
    const q = f([r * Math.cos(b), r * Math.sin(b), z0]);
    tris.push(c, p, q);
    rim.push([p, q]);
  }
  return { tris, rim };
}

/**
 * Цилиндр, раскрытый на t: боковая поверхность — лист, изогнутый с
 * кривизной (1 − t)/r вдоль линии касания x = r (длины сохраняются),
 * основания поворачиваются на петлях у этой линии.
 */
export function cylinderUnfold(r: number, h: number, t: number): RoundMesh {
  const k = (1 - t) / r;
  const L = Math.PI * r;
  const at = (s: number, z: number): V3 => (k < 1e-9 ? [r, s, z] : [r - (1 - Math.cos(k * s)) / k, Math.sin(k * s) / k, z]);
  const tris: V3[] = [];
  const lines: [V3, V3][] = [];
  for (let i = 0; i < SEG; i++) {
    const s0 = -L + (2 * L * i) / SEG;
    const s1 = -L + (2 * L * (i + 1)) / SEG;
    quad(tris, at(s0, 0), at(s1, 0), at(s1, h), at(s0, h));
    lines.push([at(s0, 0), at(s1, 0)], [at(s0, h), at(s1, h)]);
  }
  lines.push([at(-L, 0), at(-L, h)], [at(L, 0), at(L, h)]);
  const ang = (t * Math.PI) / 2;
  const top = disc(r, h, [r, 0, h], ang);
  const bot = disc(r, 0, [r, 0, 0], -ang);
  return { tris: [...tris, ...top.tris, ...bot.tris], lines: [...lines, ...top.rim, ...bot.rim], figTris: [], figLines: [] };
}

/**
 * Конус, раскрытый на t: боковая поверхность — конус той же образующей l
 * с основанием ρ = r + t(l − r), развёрнутый на угол 2πr/ρ; при t = 1
 * это плоский сектор в касательной плоскости вдоль образующей x > 0.
 */
export function coneUnfold(r: number, h: number, t: number): RoundMesh {
  const l = Math.hypot(r, h);
  const rho = r + t * (l - r);
  const H = Math.sqrt(Math.max(0, l * l - rho * rho));
  const phi = (2 * Math.PI * r) / rho;
  // Поворот вокруг y, совмещающий образующую ψ = 0 с исходной (r, 0, −h)
  const beta = Math.atan2(-H, rho) - Math.atan2(-h, r);
  const apex: V3 = [0, 0, h];
  const P = (psi: number, s: number): V3 => {
    const d: V3 = [(rho * Math.cos(psi) * s) / l, (rho * Math.sin(psi) * s) / l, (-H * s) / l];
    const q = rotateAround(d, [0, 0, 0], Y, beta);
    return [q[0] + apex[0], q[1] + apex[1], q[2] + apex[2]];
  };
  const tris: V3[] = [];
  const lines: [V3, V3][] = [];
  for (let i = 0; i < SEG; i++) {
    const a = -phi / 2 + (phi * i) / SEG;
    const b = -phi / 2 + (phi * (i + 1)) / SEG;
    tris.push(apex, P(a, l), P(b, l));
    lines.push([P(a, l), P(b, l)]);
  }
  lines.push([apex, P(-phi / 2, l)], [apex, P(phi / 2, l)]);
  const ang = t * Math.atan2(-h, -r);
  const bot = disc(r, 0, [r, 0, 0], ang);
  return { tris: [...tris, ...bot.tris], lines: [...lines, ...bot.rim], figTris: [], figLines: [] };
}

/** Профиль (ρ, z) образующей фигуры: прямоугольник, треугольник, полукруг. */
export function profile(kind: RoundKind, r: number, h: number): [number, number][] {
  if (kind === 'cylinder') return [[0, 0], [r, 0], [r, h], [0, h]];
  if (kind === 'cone') return [[0, 0], [r, 0], [0, h]];
  return Array.from({ length: 33 }, (_, i) => {
    const a = -Math.PI / 2 + (Math.PI * i) / 32;
    return [r * Math.cos(a), r + r * Math.sin(a)] as [number, number];
  });
}

/** «Как получается тело»: фигура повернулась на угол 2π·t и заметает поверхность. */
export function revolve(kind: RoundKind, r: number, h: number, t: number): RoundMesh {
  const pr = profile(kind, r, h);
  const turn = 2 * Math.PI * t;
  const steps = Math.max(1, Math.ceil(SEG * t));
  const pt = ([rr, z]: [number, number], a: number): V3 => [rr * Math.cos(a), rr * Math.sin(a), z];
  const tris: V3[] = [];
  const lines: [V3, V3][] = [];
  for (let j = 0; j + 1 < pr.length; j++) {
    const p = pr[j]!;
    const q = pr[j + 1]!;
    if (p[0] === 0 && q[0] === 0) continue; // отрезок на оси поверхности не даёт
    for (let i = 0; i < steps; i++) {
      const a = (turn * i) / steps;
      const b = (turn * (i + 1)) / steps;
      quad(tris, pt(p, a), pt(p, b), pt(q, b), pt(q, a));
    }
  }
  // Следы вершин фигуры — окружности (дуги)
  for (const v of pr) {
    if (v[0] === 0 || kind === 'sphere') continue;
    for (let i = 0; i < steps; i++) lines.push([pt(v, (turn * i) / steps), pt(v, (turn * (i + 1)) / steps)]);
  }
  if (kind === 'sphere') for (let i = 0; i < steps; i++) lines.push([pt([r, r], (turn * i) / steps), pt([r, r], (turn * (i + 1)) / steps)]);
  // Фигура в текущем положении
  const fig = pr.map((v) => pt(v, turn));
  const figTris: V3[] = [];
  const c = pt([0, kind === 'sphere' ? r : h / 2], 0);
  for (let i = 0; i < fig.length; i++) figTris.push(c, fig[i]!, fig[(i + 1) % fig.length]!);
  const figLines = fig.map((v, i) => [v, fig[(i + 1) % fig.length]!] as [V3, V3]);
  return { tris, lines, figTris, figLines };
}
