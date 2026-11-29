import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recognize } from './recognize.ts';

const jitter = (k: number) => Math.sin(k * 12.9898) * 1.5;

test('дрожащая прямая → отрезок', () => {
  const pts = Array.from({ length: 50 }, (_, i) => ({ x: i * 4, y: i * 2 + jitter(i) }));
  assert.equal(recognize(pts)?.kind, 'line');
});

test('замкнутый круг → окружность', () => {
  const pts = Array.from({ length: 80 }, (_, i) => {
    const a = (i / 79) * 2 * Math.PI;
    return { x: 100 + 60 * Math.cos(a) + jitter(i), y: 100 + 60 * Math.sin(a) + jitter(i + 7) };
  });
  const s = recognize(pts);
  assert.equal(s?.kind, 'circle');
  if (s?.kind === 'circle') assert.ok(Math.abs(s.r - 60) < 4);
});

test('треугольник и прямоугольник → многоугольник с 3 и 4 вершинами', () => {
  const path = (v: [number, number][]) => {
    const out: { x: number; y: number }[] = [];
    for (let k = 0; k < v.length; k++) {
      const [x1, y1] = v[k]!;
      const [x2, y2] = v[(k + 1) % v.length]!;
      for (let t = 0; t < 20; t++) out.push({ x: x1 + ((x2 - x1) * t) / 20 + jitter(out.length), y: y1 + ((y2 - y1) * t) / 20 + jitter(out.length + 3) });
    }
    out.push({ x: v[0]![0], y: v[0]![1] });
    return out;
  };
  const t = recognize(path([[0, 0], [200, 0], [80, 150]]));
  assert.ok(t?.kind === 'polygon' && t.pts.length === 3, JSON.stringify(t));
  const r = recognize(path([[0, 0], [200, 0], [200, 120], [0, 120]]));
  assert.ok(r?.kind === 'polygon' && r.pts.length === 4, JSON.stringify(r));
});

test('каракуля не распознаётся', () => {
  const pts = Array.from({ length: 60 }, (_, i) => ({ x: i * 3, y: (i % 7) * 15 }));
  assert.equal(recognize(pts), null);
});
