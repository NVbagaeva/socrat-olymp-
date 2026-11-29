import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cube, edges, makeSolid, surfaceArea, volume, type SolidKind } from './polyhedra.ts';
import { sectionByPlane, sectionThrough, planeThrough } from './section.ts';
import { coneNet, cylinderNet, flatNet, netFlatness, planNet } from './net.ts';
import { foldsIntoCube, type Cell } from './cubeNets.ts';
import { angleLinePlane, distLines, distPointPlane } from './dist3d.ts';
import { polygonArea } from './geometry2d.ts';

const near = (a: number, b: number, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);

test('тела Платона: число вершин, рёбер, граней (Эйлер)', () => {
  const expect: Record<string, [number, number, number]> = {
    tetrahedron: [4, 6, 4],
    cube: [8, 12, 6],
    octahedron: [6, 12, 8],
    dodecahedron: [20, 30, 12],
    icosahedron: [12, 30, 20],
  };
  for (const [k, [v, e, f]] of Object.entries(expect)) {
    const p = makeSolid({ kind: k as SolidKind, a: 1 });
    assert.equal(p.vertices.length, v, k);
    assert.equal(edges(p).length, e, k);
    assert.equal(p.faces.length, f, k);
    for (const [a, b] of edges(p)) {
      const d = Math.hypot(...p.vertices[a]!.map((x, i) => x - p.vertices[b]![i]!));
      near(d, 1, 1e-9);
    }
  }
});

test('объёмы и площади', () => {
  near(volume(cube(2)), 8);
  near(surfaceArea(cube(2)), 24);
  near(volume(makeSolid({ kind: 'tetrahedron', a: 1 })), 1 / (6 * Math.SQRT2));
  near(volume(makeSolid({ kind: 'pyramid', n: 4, a: 2, h: 3 })), 4);
  near(volume(makeSolid({ kind: 'prism', n: 3, a: 2, h: 5 })), Math.sqrt(3) * 5);
  near(volume(makeSolid({ kind: 'box', a: 2, b: 3, c: 4 })), 24);
  // V = h/3 (S1 + S2 + √(S1S2)) для усечённой
  near(volume(makeSolid({ kind: 'frustum', n: 4, a: 2, b: 1, h: 3 })), (3 / 3) * (4 + 1 + 2));
});

test('сечение куба: через середины трёх рёбер у вершины — равносторонний треугольник', () => {
  const c = cube(2);
  const s = sectionByPlane(c, planeThrough([0, -1, 0], [-1, 0, 0], [-1, -1, 1])!)!;
  assert.equal(s.sides, 3);
  assert.equal(s.type, 'равносторонний треугольник');
  // сторона √2
  near(s.area, (Math.sqrt(3) / 4) * 2);
});

test('сечение куба: правильный шестиугольник через середины рёбер', () => {
  const c = cube(2);
  // плоскость x + y + z = 1 через центр куба (центр в (0,0,1)) ⊥ главной диагонали
  const s = sectionByPlane(c, { n: [1 / Math.sqrt(3), 1 / Math.sqrt(3), 1 / Math.sqrt(3)], d: 1 / Math.sqrt(3) })!;
  assert.equal(s.sides, 6);
  assert.equal(s.type, 'правильный шестиугольник');
  near(s.area, ((3 * Math.sqrt(3)) / 2) * 2); // сторона √2
});

test('сечение куба: диагональное — прямоугольник, через грань — квадрат', () => {
  const c = cube(1);
  const diag = sectionByPlane(c, planeThrough([-0.5, -0.5, 0], [0.5, 0.5, 0], [0.5, 0.5, 1])!)!;
  assert.equal(diag.type, 'прямоугольник');
  near(diag.area, Math.SQRT2);
  const mid = sectionByPlane(c, { n: [0, 0, 1], d: 0.5 })!;
  assert.equal(mid.type, 'квадрат');
  near(mid.area, 1);
});

test('сечение через три точки на рёбрах; пятиугольник', () => {
  const c = cube(1);
  const E = edges(c);
  const idx = (a: string, b: string) => {
    const ia = c.labels.indexOf(a);
    const ib = c.labels.indexOf(b);
    return E.findIndex(([p, q]) => (p === ia && q === ib) || (p === ib && q === ia));
  };
  const at = (a: string, b: string, t: number) => {
    const e = idx(a, b);
    const [p] = E[e]!;
    return { edge: e, t: p === c.labels.indexOf(a) ? t : 1 - t };
  };
  // классика: через A₁, середину BC и середину CD — пятиугольник
  const s = sectionThrough(c, at('A', 'A₁', 1), at('B', 'C', 0.5), at('C', 'D', 0.5))!;
  assert.equal(s.sides, 5);
  assert.equal(s.type, 'пятиугольник');
  // через три вершины A, C, D₁ — равносторонний треугольник
  const t = sectionThrough(c, at('A', 'B', 0), at('C', 'D', 0), at('D', 'D₁', 1))!;
  assert.equal(t.type, 'равносторонний треугольник');
  near(t.area, (Math.sqrt(3) / 4) * 2);
});

test('сечение тетраэдра через середины четырёх рёбер — квадрат', () => {
  const t = makeSolid({ kind: 'tetrahedron', a: 2 });
  const m = (i: number, j: number) => t.vertices[i]!.map((x, k) => (x + t.vertices[j]![k]!) / 2) as [number, number, number];
  const s = sectionByPlane(t, planeThrough(m(0, 1), m(1, 2), m(2, 3))!)!;
  assert.equal(s.sides, 4);
  assert.equal(s.type, 'квадрат');
  near(s.area, 1);
});

test('развёртки многогранников плоские и сохраняют площадь', () => {
  const kinds: SolidKind[] = ['tetrahedron', 'cube', 'octahedron', 'dodecahedron', 'icosahedron', 'prism', 'pyramid', 'box', 'frustum'];
  for (const kind of kinds) {
    const p = makeSolid({ kind, n: 5 });
    const plan = planNet(p);
    assert.equal(plan.order.length, p.faces.length, kind);
    assert.ok(netFlatness(p, plan) < 1e-9, kind);
    const flat = flatNet(p, plan);
    const s = flat.reduce((acc, f) => acc + polygonArea(f), 0);
    near(s, surfaceArea(p), 1e-9);
  }
});

test('развёртки куба: 11 складываются, «крест» да, полоска нет', () => {
  const cross: Cell[] = [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]];
  assert.ok(foldsIntoCube(cross));
  const strip: Cell[] = [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0]];
  assert.ok(!foldsIntoCube(strip));
  const bad: Cell[] = [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1], [3, 1]]; // квадрат 2×2 внутри
  assert.ok(!foldsIntoCube(bad));
  // перебор всех гексамино: ровно 11 разных развёрток (с точностью до поворотов/отражений)
  const all = enumerateHexominoes();
  assert.equal(all.length, 35);
  assert.equal(all.filter(foldsIntoCube).length, 11);
});

function enumerateHexominoes(): Cell[][] {
  const canon = (cells: Cell[]) => {
    const forms: string[] = [];
    let cur = cells;
    for (let r = 0; r < 8; r++) {
      cur = cur.map(([x, y]) => [y, -x] as Cell);
      if (r === 4) cur = cur.map(([x, y]) => [-x, y] as Cell);
      const mx = Math.min(...cur.map((c) => c[0]));
      const my = Math.min(...cur.map((c) => c[1]));
      forms.push(cur.map(([x, y]) => `${x - mx},${y - my}`).sort().join(' '));
    }
    return forms.sort()[0]!;
  };
  let level = new Map<string, Cell[]>([['0,0', [[0, 0]]]]);
  for (let n = 1; n < 6; n++) {
    const next = new Map<string, Cell[]>();
    for (const cells of level.values()) {
      for (const [x, y] of cells)
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const c: Cell = [x + dx!, y + dy!];
          if (cells.some((q) => q[0] === c[0] && q[1] === c[1])) continue;
          const nc = [...cells, c];
          next.set(canon(nc), nc);
        }
    }
    level = next;
  }
  return [...level.values()];
}

test('развёртки цилиндра и конуса', () => {
  const k = coneNet(3, 4);
  near(k.l, 5);
  near(k.angleDeg, 216);
  near(k.lateral, 15 * Math.PI);
  const c = cylinderNet(1, 2);
  near(c.width, 2 * Math.PI);
  near(c.total, 6 * Math.PI);
});

test('расстояния и углы в пространстве', () => {
  // куб 1: от A(0,0,0) до плоскости A₁BD — √3/3
  near(distPointPlane([0, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]), Math.sqrt(3) / 3);
  // между скрещивающимися AB и CC₁ — 1
  near(distLines([0, 0, 0], [1, 0, 0], [1, 1, 0], [1, 1, 1]), 1);
  // угол между диагональю AC₁ и основанием — arctg(1/√2)
  near(angleLinePlane([0, 0, 0], [1, 1, 1], [0, 0, 0], [1, 0, 0], [0, 1, 0]), (Math.atan(1 / Math.SQRT2) * 180) / Math.PI);
});

import { measure, splitLabels } from './measure.ts';
test('мини-язык измерений', () => {
  assert.deepEqual(splitLabels('AC1'), ['A', 'C₁']);
  const c = cube(1);
  const r = measure('AC1', c.labels, c.vertices);
  assert.ok('text' in r && r.text.includes('1,732'));
  const pl = measure('A, A1BD', c.labels, c.vertices);
  assert.ok('text' in pl && pl.text.includes('0,577'));
  const bad = measure('AX', c.labels, c.vertices);
  assert.ok('error' in bad);
});

test('заготовки: куб через середины AB, CC₁, A₁D₁ — правильный шестиугольник; призма ABC₁ — треугольник', () => {
  const at = (p: ReturnType<typeof cube>, a: string, b: string, t: number) => {
    const E = edges(p);
    const ia = p.labels.indexOf(a);
    const ib = p.labels.indexOf(b);
    const e = E.findIndex(([x, y]) => (x === ia && y === ib) || (x === ib && y === ia));
    return { edge: e, t: E[e]![0] === ia ? t : 1 - t };
  };
  const c = cube(1);
  const hex = sectionThrough(c, at(c, 'A', 'B', 0.5), at(c, 'C', 'C₁', 0.5), at(c, 'A₁', 'D₁', 0.5))!;
  assert.equal(hex.type, 'правильный шестиугольник');
  const pr = makeSolid({ kind: 'prism', n: 3, h: 1.4 });
  const tri = sectionThrough(pr, at(pr, 'A', 'A₁', 0), at(pr, 'B', 'B₁', 0), at(pr, 'C', 'C₁', 1))!;
  assert.equal(tri.sides, 3);
  const t = makeSolid({ kind: 'tetrahedron', a: 1 });
  assert.equal(sectionThrough(t, at(t, 'A', 'B', 0.5), at(t, 'B', 'C', 0.5), at(t, 'C', 'D', 0.5))!.type, 'квадрат');
});
