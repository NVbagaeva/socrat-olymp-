import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contains, formatIntervals, intervalSigns, parseIntervals, sameSet, solveBySigns } from './intervals.ts';

test('знаки: чётная кратность не меняет знак', () => {
  assert.deepEqual(
    intervalSigns([
      { x: -2, mult: 1, kind: 'zero' },
      { x: 1, mult: 2, kind: 'zero' },
      { x: 3, mult: 1, kind: 'pole' },
    ]),
    ['+', '-', '-', '+'],
  );
});

test('(x+2)(x-1)/(x-3) ≤ 0 → (−∞; −2] ∪ [1; 3)', () => {
  const r = solveBySigns(
    [
      { x: -2, mult: 1, kind: 'zero' },
      { x: 1, mult: 1, kind: 'zero' },
      { x: 3, mult: 1, kind: 'pole' },
    ],
    '+',
    '<=',
  );
  assert.ok(sameSet(r, parseIntervals('(-∞;-2]∪[1;3)')));
  assert.equal(formatIntervals(r), '(−∞; −2] ∪ [1; 3)');
});

test('нестрогое неравенство с чётным корнем добавляет точку', () => {
  // (x−1)²(x+2) ≤ 0 → (−∞; −2] ∪ {1}
  const r = solveBySigns(
    [
      { x: -2, mult: 1, kind: 'zero' },
      { x: 1, mult: 2, kind: 'zero' },
    ],
    '+',
    '<=',
  );
  assert.ok(sameSet(r, parseIntervals('(-∞;-2]∪{1}')));
});

test('разбор и склейка промежутков', () => {
  assert.ok(sameSet(parseIntervals('(1;2]∪[2;3)'), parseIntervals('(1;3)')));
  assert.ok(!sameSet(parseIntervals('(1;3)'), parseIntervals('[1;3)')));
  assert.ok(contains(parseIntervals('(-∞;-2]∪(1;3)'), -2));
  assert.ok(!contains(parseIntervals('(-∞;-2]∪(1;3)'), 1));
  assert.deepEqual(parseIntervals('∅'), []);
  assert.throws(() => parseIntervals('(1;'));
});

import { answerFromMarks } from './intervals.ts';
test('ответ по разметке прямой', () => {
  const pts = [
    { x: -2, open: false },
    { x: 1, open: true },
    { x: 3, open: true },
  ];
  assert.equal(formatIntervals(answerFromMarks(pts, [true, false, true, false])), '(−∞; −2] ∪ (1; 3)');
  // отдельная закрашенная точка
  assert.equal(formatIntervals(answerFromMarks([{ x: 1, open: false }], [false, false])), '{1}');
});
