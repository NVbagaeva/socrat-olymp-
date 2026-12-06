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

/* ── Выпрямление линии: критерии приёмки ───────────────────────────
   Штрих строится в пикселях экрана (шаг, дрожание, изгиб), затем
   переводится в мировые единицы масштабом доски — как toWorld. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32 - 0.5;
  };
}
/** Штрих длиной lenPx пикселей экрана при зуме zoom: шаг точек stepPx,
 *  дрожание ±jitPx, изгиб дугой — bow от длины, под углом angle. */
function shtrih(lenPx: number, zoom: number, stepPx: number, jitPx: number, bow: number, angle = 0.3, seed = 1) {
  const r = rng(seed);
  const n = Math.max(2, Math.round(lenPx / stepPx));
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = t * lenPx + r() * 2 * jitPx;
    const v = 4 * bow * lenPx * t * (1 - t) + r() * 2 * jitPx;
    return { x: (100 + u * c - v * s) / zoom, y: (100 + u * s + v * c) / zoom };
  });
}
const VVOD = { mouse: 1, pen: 1, touch: 2 } as const;

test('ровная линия от руки → отрезок: при любом зуме, длине, плотности точек и вводе', () => {
  for (const zoom of [0.25, 0.5, 1, 2, 4])
    for (const lenPx of [40, 150, 600])
      for (const stepPx of [0.5, 1, 3, 8])
        for (const [pointerType, jit] of Object.entries(VVOD))
          for (const bow of [0, 0.01, 0.02]) {
            const sh = recognize(shtrih(lenPx, zoom, stepPx, jit, bow), { px: 1 / zoom, pointerType });
            assert.equal(sh?.kind, 'line', JSON.stringify({ zoom, lenPx, stepPx, pointerType, bow }));
          }
});

test('изгиб больше ~3 % длины → остаётся кривой', () => {
  for (const zoom of [0.25, 1, 4])
    for (const lenPx of [150, 600])
      for (const stepPx of [1, 3])
        for (const [pointerType, jit] of Object.entries(VVOD))
          for (const bow of [0.05, 0.1, 0.2]) {
            const sh = recognize(shtrih(lenPx, zoom, stepPx, jit, bow), { px: 1 / zoom, pointerType });
            assert.equal(sh, null, JSON.stringify({ zoom, lenPx, stepPx, pointerType, bow }));
          }
});

test('зум не меняет решение: тот же штрих на экране — тот же результат', () => {
  for (const bow of [0, 0.02, 0.04, 0.06, 0.1]) {
    const res = [0.5, 1, 3].map((zoom) => recognize(shtrih(200, zoom, 2, 1, bow), { px: 1 / zoom })?.kind ?? null);
    assert.ok(res.every((k) => k === res[0]), `изгиб ${bow}: ${res.join(', ')}`);
  }
});

test('детерминированно: один и тот же штрих — один и тот же результат', () => {
  const pts = shtrih(300, 1, 1, 1.5, 0.028, 1.1, 42);
  const first = JSON.stringify(recognize(pts, { pointerType: 'touch' }));
  for (let i = 0; i < 20; i++) assert.equal(JSON.stringify(recognize(pts, { pointerType: 'touch' })), first);
});

test('штрих туда-обратно по одной линии — не отрезок', () => {
  const tuda = Array.from({ length: 100 }, (_, i) => ({ x: i * 3, y: 0 }));
  const obratno = Array.from({ length: 60 }, (_, i) => ({ x: 297 - i * 3, y: 1 }));
  const tudaSnova = Array.from({ length: 30 }, (_, i) => ({ x: 120 + i * 3, y: 0 }));
  assert.equal(recognize([...tuda, ...obratno, ...tudaSnova]), null);
});
