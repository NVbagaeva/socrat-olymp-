import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cube } from './polyhedra.ts';
import {
  blizhayshayaDolya,
  kSetke,
  luchGran,
  nachaloV,
  normImya,
  novoeImya,
  opisanie,
  otnoshenie,
  polozhenie,
  prityanutDolyu,
  udalit,
  uvGrani,
  vGrani,
  type Tochka,
} from './tochki.ts';
import type { V3 } from './vec.ts';

const blizko = (a: readonly number[] | null, b: readonly number[]) => !!a && a.every((x, i) => Math.abs(x - b[i]!) < 1e-9);
const K = (imya: string, gde: Tochka['gde'], id = imya): Tochka => ({ id, imya, gde });

test('куб с началом в A: A(0;0;0), C₁(1;1;1)', () => {
  const p = nachaloV(cube(1));
  assert.ok(blizko(p.vertices[0]!, [0, 0, 0]));
  assert.ok(blizko(p.vertices[p.labels.indexOf('C₁')]!, [1, 1, 1]));
});

test('точка на ребре, на оси, в сетке и середина', () => {
  const p = nachaloV(cube(2));
  const A = p.labels.indexOf('A');
  const B = p.labels.indexOf('B');
  const vse = [
    K('K', { t: 'rebro', a: A, b: B, k: 1 / 3 }),
    K('L', { t: 'os', a: 2, k: 1.5 }),
    K('M', { t: 'svob', x: 1, y: -1 }),
    K('N', { t: 'seredina', a: { p: 'K' }, b: { v: p.labels.indexOf('C₁') } }),
  ];
  assert.ok(blizko(polozhenie(vse[0]!, p, vse), [2 / 3, 0, 0]));
  assert.ok(blizko(polozhenie(vse[1]!, p, vse), [0, 0, 1.5]));
  assert.ok(blizko(polozhenie(vse[2]!, p, vse), [1, -1, 0]));
  assert.ok(blizko(polozhenie(vse[3]!, p, vse), [(2 / 3 + 2) / 2, 1, 1]));
});

test('точка на ребре остаётся на месте при смене размера тела', () => {
  const t = K('K', { t: 'rebro', a: 0, b: 1, k: 0.5 });
  const a = polozhenie(t, nachaloV(cube(1)), [t])!;
  const b = polozhenie(t, nachaloV(cube(3)), [t])!;
  assert.ok(blizko(a, [0.5, 0, 0]));
  assert.ok(blizko(b, [1.5, 0, 0]));
});

test('места больше нет или середины ссылаются друг на друга — null, без зацикливания', () => {
  const p = cube(1);
  assert.equal(polozhenie(K('K', { t: 'rebro', a: 0, b: 40, k: 0.5 }), p, []), null);
  const vse = [K('K', { t: 'seredina', a: { p: 'L' }, b: { v: 0 } }), K('L', { t: 'seredina', a: { p: 'K' }, b: { v: 1 } })];
  assert.equal(polozhenie(vse[0]!, p, vse), null);
});

test('буквы: K, L, M… без занятых; потом с индексом', () => {
  assert.equal(novoeImya(['A', 'B']), 'K');
  assert.equal(novoeImya(['K', 'L']), 'M');
  const vse = ['K', 'L', 'M', 'N', 'P', 'Q', 'R', 'T', 'E', 'F', 'G', 'H', 'U', 'V', 'W', 'X', 'Y', 'Z'];
  assert.equal(novoeImya(vse), 'K₁');
});

test('имя из поля: латиница с индексом, русские К и М — латинские', () => {
  assert.equal(normImya('k1'), 'K₁');
  assert.equal(normImya(' P '), 'P');
  assert.equal(normImya('К'), 'K');
  assert.equal(normImya('м2'), 'M₂');
  assert.equal(normImya('Ж'), null);
  assert.equal(normImya('KL'), null);
  assert.equal(normImya(''), null);
});

test('доля на ребре притягивается к ровным', () => {
  assert.equal(prityanutDolyu(0.49), 0.5);
  assert.equal(prityanutDolyu(0.34), 1 / 3);
  assert.equal(prityanutDolyu(-0.2), 0);
  assert.equal(prityanutDolyu(0.43), 0.43);
});

test('на оси и сетке — к половине шага', () => {
  assert.equal(kSetke(0.97, 1), 1);
  assert.equal(kSetke(0.52, 1), 0.5);
  assert.equal(kSetke(0.3, 1), 0.3);
});

test('луч и ребро: доля ближайшей точки', () => {
  // Луч вдоль −z через x = 0,25 над ребром (0,0,0)—(1,0,0)
  const s = blizhayshayaDolya({ o: [0.25, 0, 5], d: [0, 0, -1] }, [0, 0, 0], [1, 0, 0]);
  assert.ok(s !== null && Math.abs(s - 0.25) < 1e-9);
  assert.equal(blizhayshayaDolya({ o: [0, 1, 0], d: [1, 0, 0] }, [0, 0, 0], [1, 0, 0]), null);
});

test('луч попадает в ближнюю грань куба', () => {
  const p = nachaloV(cube(1));
  const g = luchGran({ o: [0.3, 0.6, 5], d: [0, 0, -1] }, p)!;
  const P = p.faces[g.f]!.map((i) => p.vertices[i]![2]);
  assert.ok(P.every((z) => Math.abs(z - 1) < 1e-9), 'верхняя грань');
  const T = (q: Tochka) => polozhenie(q, p, [q]);
  assert.ok(blizko(T(K('K', { t: 'gran', f: g.f, u: g.u, v: g.v })), [0.3, 0.6, 1]));
  assert.equal(luchGran({ o: [3, 3, 5], d: [0, 0, -1] }, p), null);
});

test('внутри грани и её координаты', () => {
  const p = nachaloV(cube(1));
  const f = p.faces.findIndex((idx) => idx.every((i) => p.vertices[i]![2] === 0));
  assert.ok(vGrani(p, f, [0.5, 0.5, 0]));
  assert.ok(!vGrani(p, f, [1.5, 0.5, 0]));
  const uv = uvGrani(p, f, [0.2, 0.7, 0] as V3)!;
  const q = K('K', { t: 'gran', f, ...uv });
  assert.ok(blizko(polozhenie(q, p, [q]), [0.2, 0.7, 0]));
});

test('удаление точки убирает и зависящие середины', () => {
  const vse = [
    K('K', { t: 'os', a: 0, k: 1 }),
    K('L', { t: 'seredina', a: { p: 'K' }, b: { v: 0 } }),
    K('M', { t: 'seredina', a: { p: 'L' }, b: { v: 1 } }),
    K('N', { t: 'os', a: 1, k: 1 }),
  ];
  assert.deepEqual(udalit(vse, 'K').map((t) => t.imya), ['N']);
});

test('описание словами', () => {
  const p = cube(1);
  const A = p.labels.indexOf('A');
  const B = p.labels.indexOf('B');
  assert.equal(opisanie(K('K', { t: 'rebro', a: A, b: B, k: 1 / 3 }), p, []), 'K — на ребре AB, AK : KB = 1 : 2');
  assert.equal(opisanie(K('K', { t: 'rebro', a: A, b: B, k: 0.5 }), p, []), 'K — середина ребра AB');
  assert.equal(opisanie(K('M', { t: 'seredina', a: { v: A }, b: { p: 'K' } }), p, [K('K', { t: 'os', a: 0, k: 1 })]), 'M — середина AK');
  assert.equal(otnoshenie(0.75), '3 : 1');
  assert.equal(otnoshenie(0.43), '0,43 : 0,57');
});
