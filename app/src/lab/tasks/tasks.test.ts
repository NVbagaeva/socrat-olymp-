import { test } from 'node:test';
import assert from 'node:assert/strict';
import { foldsIntoCube, type Cell } from '../math/cubeNets.ts';
import { pickArea, polygonArea } from '../math/geometry2d.ts';
import { diceSumDistribution } from '../math/probability.ts';
import { solveBySigns, parseIntervals, sameSet } from '../math/intervals.ts';

/* Ответы стартовых заданий (tasks/list.ts) — проверяем математикой, а не на глаз. */

test('задание «площадь на клетках»: 20', () => {
  const q = [{ x: 1, y: 1 }, { x: 7, y: 2 }, { x: 6, y: 6 }, { x: 2, y: 5 }];
  assert.equal(polygonArea(q), 20);
  assert.equal(pickArea(q).area, 20);
});

test('задание «развёртка куба»: складывается только третья', () => {
  const shapes: Cell[][] = [
    [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0]],
    [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]],
    [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1], [3, 1]],
  ];
  assert.deepEqual(shapes.map(foldsIntoCube), [false, false, true, false]);
});

test('задание «метод интервалов»', () => {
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
});

test('задание «сумма 7»: 1/6 ≈ 0,17', () => {
  assert.equal(Math.round(diceSumDistribution(2, 6).get(7)! * 100) / 100, 0.17);
});

test('задание «параметр»: ровно два корня при a = 0 и a > 4', () => {
  const roots = (a: number) => {
    const set = new Set<number>();
    for (const v of [4 + a, 4 - a]) if (v >= 0) for (const s of [-1, 1]) set.add(s * Math.sqrt(v) + 0);
    return a < 0 ? 0 : set.size;
  };
  const two = [-1, 0, 1, 2, 3.9, 4, 4.1, 7].filter((a) => roots(a) === 2);
  assert.deepEqual(two, [0, 4.1, 7]);
  assert.equal(roots(4), 3);
  assert.equal(roots(2), 4);
});
