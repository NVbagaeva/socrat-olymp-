import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cube, makeSolid } from './polyhedra.ts';
import type { Tochka } from './tochki.ts';
import type { Liniya } from './pryamye.ts';
import type { Ploskost } from './ploskosti.ts';
import type { Izmerenie } from './izmereniya.ts';
import { postroenieDlyaTela, type Postroenie } from './smenaTela.ts';

const kub = cube(1);
const v = (imya: string) => ({ v: kub.labels.indexOf(imya) });

/* Пространство: точки на осях и в сетке, отрезок и плоскость через них. */
const vPustom: Postroenie = {
  tochki: [
    { id: 'k', imya: 'K', gde: { t: 'os', a: 0, k: 1 } },
    { id: 'l', imya: 'L', gde: { t: 'os', a: 1, k: 1 } },
    { id: 'm', imya: 'M', gde: { t: 'svob', x: 0.5, y: -0.5 } },
  ] satisfies Tochka[],
  linii: [{ id: 'kl', vid: 'otrezok', a: { p: 'k' }, b: { p: 'l' } }] satisfies Liniya[],
  ploskosti: [{ id: 'a', vid: 'tri', a: { p: 'k' }, b: { p: 'l' }, c: { p: 'm' }, imya: 'α' }] satisfies Ploskost[],
  izmereniya: [],
  poryadok: ['k', 'l', 'm', 'kl', 'a'],
  skryto: ['m'],
  poShagam: null,
};

test('куб в пространство: построения на осях и сетке остаются', () => {
  const b = postroenieDlyaTela(vPustom, null, kub);
  assert.deepEqual(b.tochki.map((t) => t.id), ['k', 'l', 'm']);
  assert.equal(b.linii.length, 1);
  assert.equal(b.ploskosti.length, 1);
  assert.deepEqual(b.poryadok, vPustom.poryadok);
  assert.deepEqual(b.skryto, ['m']);
});

/* Куб: точка на ребре, отрезок от вершины к ней, плоскость через вершины,
   измерение — и точка на оси с отрезком, не зависящим от куба. */
const naKube: Postroenie = {
  tochki: [
    { id: 'p', imya: 'P', gde: { t: 'rebro', a: v('A').v, b: v('B').v, k: 0.5 } },
    { id: 'k', imya: 'K', gde: { t: 'os', a: 2, k: 2 } },
    { id: 's', imya: 'S', gde: { t: 'seredina', a: { p: 'p' }, b: { p: 'k' } } },
  ] satisfies Tochka[],
  linii: [
    { id: 'cp', vid: 'otrezok', a: v('C'), b: { p: 'p' } },
    { id: 'ko', vid: 'pryamaya', a: { p: 'k' }, b: { p: 'k' } },
  ] satisfies Liniya[],
  ploskosti: [{ id: 'b', vid: 'tri', a: v('A'), b: v('B'), c: v('C₁'), imya: 'β' }] satisfies Ploskost[],
  izmereniya: [{ id: 'i', a: { p: 'k' }, b: { pl: 'b' } }] as unknown as Izmerenie[],
  poryadok: ['p', 'k', 's', 'cp', 'b', 'i'],
  skryto: ['cp'],
  poShagam: { pl: 'b', i: 1 },
};

test('убрали куб: что на его вершинах и рёбрах — уходит вместе с зависимыми, точка на оси остаётся', () => {
  const b = postroenieDlyaTela(naKube, kub, null);
  assert.deepEqual(b.tochki.map((t) => t.id), ['k']);
  assert.deepEqual(b.linii.map((l) => l.id), ['ko']);
  assert.equal(b.ploskosti.length, 0);
  assert.equal(b.izmereniya.length, 0);
  assert.deepEqual(b.poryadok, ['k']);
  assert.deepEqual(b.skryto, []);
  assert.equal(b.poShagam, null);
});

test('куб → треугольная призма: точка на ребре AB остаётся, вершины C₁ у призмы тоже есть', () => {
  const prizma = makeSolid({ kind: 'prism', n: 3, a: 1, b: 1, c: 1, h: 1 });
  const b = postroenieDlyaTela(naKube, kub, prizma);
  assert.ok(b.tochki.some((t) => t.id === 'p'));
  assert.ok(b.tochki.some((t) => t.id === 's'));
});

test('ничего не меняется — то же построение', () => {
  const b = postroenieDlyaTela(naKube, kub, kub);
  assert.deepEqual(b.tochki, naKube.tochki);
  assert.deepEqual(b.poryadok, naKube.poryadok);
  assert.deepEqual(b.poShagam, naKube.poShagam);
});
