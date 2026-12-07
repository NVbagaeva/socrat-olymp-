import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cube } from './polyhedra.ts';
import { nachaloV, type Tochka } from './tochki.ts';
import type { Liniya } from './pryamye.ts';
import type { Mir3, Ploskost } from './ploskosti.ts';
import { noviyPoryadok, protokol } from './protokol.ts';

const poly = nachaloV(cube(1));
const v = (imya: string) => poly.labels.indexOf(imya);
const tochki: Tochka[] = [
  { id: 'k', imya: 'K', gde: { t: 'seredina', a: { v: v('A') }, b: { v: v('B') } } },
  { id: 'l', imya: 'L', gde: { t: 'rebro', a: v('B'), b: v('B₁'), k: 1 / 3 } },
  { id: 'm', imya: 'M', gde: { t: 'rebro', a: v('D'), b: v('D₁'), k: 0.5 } },
  { id: 'x', imya: 'X', gde: { t: 'peresech', a: { l: 'ac1' }, b: { pl: 'al' } } },
];
const linii: Liniya[] = [{ id: 'ac1', vid: 'pryamaya', a: { v: v('A') }, b: { v: v('C₁') } }];
const ploskosti: Ploskost[] = [{ id: 'al', vid: 'tri', a: { p: 'k' }, b: { p: 'l' }, c: { p: 'm' }, imya: 'α' }];
const mir: Mir3 = { poly, tochki, linii, ploskosti };

test('протокол словами, по порядку построения', () => {
  const z = protokol(mir, [{ id: 'iz', a: { v: v('A') }, b: { v: v('C₁') } }], ['k', 'l', 'm', 'al', 'ac1', 'x', 'iz']);
  assert.deepEqual(
    z.map((x) => x.text),
    ['K — середина AB', 'L — на ребре BB₁, BL : LB₁ = 1 : 2', 'M — середина ребра DD₁', 'α = (KLM)', 'Прямая AC₁', 'X — пересечение AC₁ и α', 'AC₁ = 1,73'],
  );
  assert.deepEqual(z.map((x) => x.vid), ['tochka', 'tochka', 'tochka', 'ploskost', 'liniya', 'tochka', 'izmerenie']);
});

test('опоры — всегда раньше; без порядка (старая доска) — по видам', () => {
  // X записана раньше своих опор — встаёт после них
  const z = protokol(mir, [], ['x', 'k', 'l', 'm', 'al', 'ac1']);
  assert.deepEqual(z.map((x) => x.id), ['k', 'l', 'm', 'al', 'ac1', 'x']);
  assert.deepEqual(protokol(mir).map((x) => x.id), ['k', 'l', 'm', 'ac1', 'al', 'x']);
});

test('порядок на доске: новое — в конец, удалённое — прочь, без изменений — тот же массив', () => {
  const bylo = ['k', 'l'];
  assert.equal(noviyPoryadok(bylo, ['k', 'l']), bylo);
  assert.deepEqual(noviyPoryadok(bylo, ['k', 'l', 'm', 'al']), ['k', 'l', 'm', 'al']);
  assert.deepEqual(noviyPoryadok(['k', 'l', 'm'], ['m', 'k']), ['k', 'm']);
});
