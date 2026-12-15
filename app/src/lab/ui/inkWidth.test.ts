import { test } from 'node:test';
import assert from 'node:assert/strict';
import { straightWidth, widthAt } from './inkWidth.ts';
import type { SP } from './strokes';

const pts: SP[] = [[0, 0, 0.1], [6, 0, 0.3], [12, 0, 0.2]];

test('выпрямление сохраняет среднюю толщину пера при слабом нажиме и зуме', () => {
  for (const brush of ['gel', 'ballpoint', 'fountain', 'pencil', 'pastel'] as const) {
    const live = pts.map((p) => widthAt({ brush, width: 4, zoom: 2 }, p[2], 1, 0));
    const saved = straightWidth(pts, brush, 4);
    assert.ok(Math.abs(saved * 2 - live.reduce((a, b) => a + b) / live.length) < 1e-8);
  }
  assert.ok(straightWidth(pts, 'gel', 4) < 3);
});

test('пунктир не зависит от нажима, маркер расширяется только при отрисовке', () => {
  assert.equal(straightWidth(pts, 'gel', 4, 'dashed'), 4);
  assert.equal(straightWidth(pts, 'highlighter', 4), 4);
});
