import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  diceSumDistribution,
  leafProbabilities,
  pickWeighted,
  primeFactors,
  randInt,
  reduceFraction,
  rng,
  simulate,
  treeIsValid,
} from './probability.ts';

test('сумма двух кубиков: P(7) = 1/6', () => {
  const d = diceSumDistribution(2, 6);
  assert.ok(Math.abs(d.get(7)! - 1 / 6) < 1e-12);
  assert.ok(Math.abs([...d.values()].reduce((a, b) => a + b) - 1) < 1e-12);
  assert.equal(d.size, 11);
});

test('закон больших чисел: частота близка к вероятности', () => {
  const r = rng(42);
  const f = simulate(100000, () => randInt(r, 6) + randInt(r, 6));
  assert.ok(Math.abs(f.get(7)! / 100000 - 1 / 6) < 0.01);
});

test('взвешенный выбор', () => {
  const r = rng(1);
  const f = simulate(50000, () => pickWeighted(r, [1, 3]));
  assert.ok(Math.abs(f.get(1)! / 50000 - 0.75) < 0.01);
});

test('дерево вероятностей', () => {
  const tree = {
    id: 'r', label: '', p: 1,
    children: [
      { id: 'a', label: 'А', p: 0.3, children: [
        { id: 'a1', label: 'да', p: 0.5, children: [] },
        { id: 'a2', label: 'нет', p: 0.5, children: [] },
      ] },
      { id: 'b', label: 'Б', p: 0.7, children: [] },
    ],
  };
  assert.ok(treeIsValid(tree));
  const leaves = leafProbabilities(tree);
  assert.ok(Math.abs(leaves[0]!.p - 0.15) < 1e-12);
  assert.deepEqual(leaves[0]!.path, ['А', 'да']);
});

test('простые множители и дроби', () => {
  assert.deepEqual(primeFactors(60), [2, 2, 3, 5]);
  assert.deepEqual(primeFactors(97), [97]);
  assert.deepEqual(reduceFraction(6, -8), [-3, 4]);
});
