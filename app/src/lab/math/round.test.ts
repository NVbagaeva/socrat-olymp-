import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coneUnfold, cylinderUnfold, revolve } from './round.ts';
import { cross3, len3, sub3, type V3 } from './vec.ts';

const area = (tris: V3[]) => {
  let s = 0;
  for (let i = 0; i < tris.length; i += 3) s += len3(cross3(sub3(tris[i + 1]!, tris[i]!), sub3(tris[i + 2]!, tris[i]!))) / 2;
  return s;
};
const near = (a: number, b: number, e: number) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);

test('цилиндр: при t = 0 — тело, при t = 1 — плоская развёртка той же площади', () => {
  const r = 1;
  const h = 2;
  const full = 2 * Math.PI * r * h + 2 * Math.PI * r * r;
  for (const t of [0, 0.4, 1]) near(area(cylinderUnfold(r, h, t).tris), full, 0.02 * full);
  const flat = cylinderUnfold(r, h, 1);
  for (const p of flat.tris) near(p[0], r, 1e-9); // всё в плоскости x = r
  const body = cylinderUnfold(r, h, 0);
  for (const p of body.tris.slice(0, 6 * 64)) near(Math.hypot(p[0], p[1]), r, 1e-9);
});

test('конус: образующая сохраняется, при t = 1 сектор плоский и угол 360·r/l', () => {
  const r = 3;
  const h = 4;
  const l = 5;
  const full = Math.PI * r * l + Math.PI * r * r;
  for (const t of [0, 0.5, 1]) {
    const m = coneUnfold(r, h, t);
    near(area(m.tris), full, 0.01 * full);
    // вершины дуги — на расстоянии l от вершины конуса
    for (let i = 0; i < 64 * 3; i += 3) near(len3(sub3(m.tris[i + 1]!, [0, 0, h])), l, 1e-9);
  }
  const m = coneUnfold(r, h, 1);
  // плоскость: все точки сектора и основания компланарны
  const [a, b, c] = [m.tris[0]!, m.tris[1]!, m.tris[100]!];
  const n = cross3(sub3(b, a), sub3(c, a));
  for (const p of m.tris) near(len3(n) ? (n[0] * (p[0] - a[0]) + n[1] * (p[1] - a[1]) + n[2] * (p[2] - a[2])) / len3(n) : 0, 0, 1e-9);
});

test('вращение фигуры: полный оборот даёт боковую поверхность тела', () => {
  near(area(revolve('cylinder', 1, 2, 1).tris), 2 * Math.PI * 2 + 2 * Math.PI, 0.03 * 6 * Math.PI);
  near(area(revolve('cone', 3, 4, 1).tris), Math.PI * 15 + Math.PI * 9, 0.01 * 24 * Math.PI);
  near(area(revolve('sphere', 1, 2, 1).tris), 4 * Math.PI, 0.02 * 4 * Math.PI);
  near(area(revolve('cylinder', 1, 2, 0.5).tris), (2 * Math.PI * 2 + 2 * Math.PI) / 2, 0.03 * 3 * Math.PI);
});
