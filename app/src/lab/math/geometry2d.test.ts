import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  angleDeg,
  boundaryLatticePoints,
  circlesIntersection,
  circumcircle,
  incircle,
  interiorLatticePoints,
  lineIntersection,
  pickArea,
  pointInPolygon,
  polygonArea,
  regularPolygon,
  bisectorFoot,
} from './geometry2d.ts';

const near = (a: number, b: number, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);

test('площадь по координатам', () => {
  near(polygonArea([{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }]), 6);
  near(polygonArea([{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }]), 4);
});

test('формула Пика совпадает с площадью по координатам', () => {
  const shapes = [
    [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }],
    [{ x: 1, y: 1 }, { x: 6, y: 2 }, { x: 5, y: 6 }, { x: 2, y: 5 }],
    [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 3 }, { x: 0, y: 3 }],
  ];
  for (const s of shapes) {
    const p = pickArea(s);
    near(p.area, polygonArea(s));
    assert.equal(p.border, boundaryLatticePoints(s));
    assert.equal(p.inner, interiorLatticePoints(s));
  }
});

test('ЕГЭ: трапеция на клетках', () => {
  // основания 6 и 2, высота 3 → 12
  const t = [{ x: 0, y: 0 }, { x: 6, y: 0 }, { x: 4, y: 3 }, { x: 2, y: 3 }];
  near(pickArea(t).area, 12);
});

test('точка в многоугольнике', () => {
  const sq = [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }];
  assert.equal(pointInPolygon({ x: 1, y: 1 }, sq), 'inside');
  assert.equal(pointInPolygon({ x: 2, y: 1 }, sq), 'border');
  assert.equal(pointInPolygon({ x: 3, y: 1 }, sq), 'outside');
});

test('углы, пересечения, окружности', () => {
  near(angleDeg({ x: 1, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 1 }), 90);
  const p = lineIntersection({ x: 0, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }, { x: 2, y: 0 });
  assert.deepEqual(p, { x: 1, y: 1 });
  assert.equal(lineIntersection({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }), null);
  const cc = circumcircle({ x: 0, y: 0 }, { x: 6, y: 0 }, { x: 0, y: 8 })!;
  near(cc.r, 5);
  near(cc.c.x, 3);
  near(cc.c.y, 4);
  const ic = incircle({ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 0, y: 4 })!;
  near(ic.r, 1);
  near(ic.c.x, 1);
  near(ic.c.y, 1);
  const b = bisectorFoot({ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 0, y: 4 });
  // BD:DC = AB:AC = 3:4
  near(Math.hypot(b.x - 3, b.y) / Math.hypot(b.x, b.y - 4), 3 / 4);
  const pts = circlesIntersection({ c: { x: 0, y: 0 }, r: 5 }, { c: { x: 8, y: 0 }, r: 5 });
  assert.equal(pts.length, 2);
  near(pts[0]!.x, 4);
  near(Math.abs(pts[0]!.y), 3);
});

test('правильный многоугольник', () => {
  const h = regularPolygon(6, 1);
  near(polygonArea(h), (3 * Math.sqrt(3)) / 2);
});
