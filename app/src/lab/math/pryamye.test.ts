import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cube } from './polyhedra.ts';
import { nachaloV, type Tochka } from './tochki.ts';
import {
  geometriya,
  imyaLinii,
  novoeImyaLinii,
  obrezat,
  opisanieLinii,
  takayaZhe,
  udalitPostroenie,
  type Liniya,
} from './pryamye.ts';

const blizko = (a: readonly number[] | null | undefined, b: readonly number[]) => !!a && a.every((x, i) => Math.abs(x - b[i]!) < 1e-9);

const poly = nachaloV(cube(1));
const V = (imya: string) => ({ v: poly.labels.indexOf(imya) });
const tochki: Tochka[] = [{ id: 'k', imya: 'K', gde: { t: 'rebro', a: V('A').v, b: V('B').v, k: 0.5 } }];

test('отрезок, луч и прямая через две точки', () => {
  const mir = { poly, tochki, linii: [] };
  const o = geometriya({ id: '1', vid: 'otrezok', a: V('A'), b: V('C₁') }, mir)!;
  assert.ok(blizko(o.o, [0, 0, 0]) && blizko(o.d, [1, 1, 1]) && o.t0 === 0 && o.t1 === 1);
  const l = geometriya({ id: '2', vid: 'luch', a: { p: 'k' }, b: V('C') }, mir)!;
  assert.ok(blizko(l.o, [0.5, 0, 0]) && l.t0 === 0 && l.t1 === Infinity);
  const p = geometriya({ id: '3', vid: 'pryamaya', a: V('A'), b: V('B') }, mir)!;
  assert.equal(p.t0, -Infinity);
  assert.equal(geometriya({ id: '4', vid: 'otrezok', a: V('A'), b: V('A') }, mir), null, 'точки слились — линии нет');
});

test('параллельная через точку — ребру, оси, другой прямой', () => {
  const linii: Liniya[] = [{ id: 'ac', vid: 'pryamaya', a: V('A'), b: V('C') }];
  const mir = { poly, tochki, linii };
  const r = geometriya({ id: 'a', vid: 'parallel', a: V('C₁'), k: { r: [V('A').v, V('B').v] }, imya: 'a' }, mir)!;
  assert.ok(blizko(r.o, [1, 1, 1]) && blizko(r.d, [1, 0, 0]));
  const o = geometriya({ id: 'b', vid: 'parallel', a: { p: 'k' }, k: { os: 2 }, imya: 'b' }, mir)!;
  assert.ok(blizko(o.d, [0, 0, 1]));
  const l = geometriya({ id: 'c', vid: 'parallel', a: V('B'), k: { l: 'ac' }, imya: 'c' }, mir)!;
  assert.ok(blizko(l.d, [1, 1, 0]));
});

test('перпендикуляр из точки: основание и расстояние', () => {
  const mir = { poly, tochki, linii: [] };
  // Из C₁ к ребру AB: основание — B, расстояние √2
  const g = geometriya({ id: 'a', vid: 'perp', a: V('C₁'), k: { r: [V('A').v, V('B').v] }, imya: 'a' }, mir)!;
  assert.ok(blizko(g.osnovanie?.h, [1, 0, 0]));
  const l: Liniya = { id: 'a', vid: 'perp', a: V('C₁'), k: { r: [V('A').v, V('B').v] }, imya: 'a' };
  assert.equal(opisanieLinii(l, mir), 'a — перпендикуляр из C₁ к AB, расстояние 1,41');
  // Точка на самой прямой — перпендикуляр через неё не один: нет линии
  assert.equal(geometriya({ id: 'b', vid: 'perp', a: { p: 'k' }, k: { r: [V('A').v, V('B').v] }, imya: 'b' }, mir), null);
});

test('ссылки по кругу — null, без зацикливания', () => {
  const linii: Liniya[] = [
    { id: 'x', vid: 'parallel', a: V('A'), k: { l: 'y' }, imya: 'a' },
    { id: 'y', vid: 'parallel', a: V('B'), k: { l: 'x' }, imya: 'b' },
  ];
  assert.equal(geometriya(linii[0]!, { poly, tochki, linii }), null);
});

test('обрезка рамкой: прямая — с двух сторон, луч — с одной, мимо — null', () => {
  const min: [number, number, number] = [-1, -1, -1];
  const max: [number, number, number] = [2, 2, 2];
  assert.deepEqual(obrezat({ o: [0, 0, 0], d: [1, 0, 0], t0: -Infinity, t1: Infinity }, min, max), [-1, 2]);
  assert.deepEqual(obrezat({ o: [0, 0, 0], d: [1, 0, 0], t0: 0, t1: Infinity }, min, max), [0, 2]);
  assert.deepEqual(obrezat({ o: [0, 0, 0], d: [1, 1, 1], t0: 0, t1: 1 }, min, max), [0, 1]);
  assert.equal(obrezat({ o: [0, 5, 0], d: [1, 0, 0], t0: -Infinity, t1: Infinity }, min, max), null);
});

test('имена и описания', () => {
  const linii: Liniya[] = [
    { id: '1', vid: 'otrezok', a: V('A'), b: V('C₁') },
    { id: '2', vid: 'parallel', a: { p: 'k' }, k: { l: '1' }, imya: 'a' },
  ];
  const mir = { poly, tochki, linii };
  assert.equal(imyaLinii(linii[0]!, mir), 'AC₁');
  assert.equal(opisanieLinii(linii[0]!, mir), 'Отрезок AC₁, AC₁ = 1,73');
  assert.equal(opisanieLinii(linii[1]!, mir), 'a — через K параллельно AC₁');
  assert.equal(opisanieLinii({ id: '3', vid: 'luch', a: { p: 'k' }, b: V('C') }, mir), 'Луч KC');
  assert.equal(novoeImyaLinii(linii), 'b');
});

test('удаление: точка уносит линии через неё и параллели к ним', () => {
  const linii: Liniya[] = [
    { id: '1', vid: 'pryamaya', a: { p: 'k' }, b: V('C') },
    { id: '2', vid: 'perp', a: V('A'), k: { l: '1' }, imya: 'a' },
    { id: '3', vid: 'otrezok', a: V('A'), b: V('B') },
  ];
  const r = udalitPostroenie(tochki, linii, { tochka: 'k' });
  assert.deepEqual(r.tochki, []);
  assert.deepEqual(r.linii.map((l) => l.id), ['3']);
  const r2 = udalitPostroenie(tochki, linii, { liniya: '1' });
  assert.equal(r2.tochki.length, 1);
  assert.deepEqual(r2.linii.map((l) => l.id), ['3']);
});

test('такая же линия: прямая AB = прямая BA, луч AB ≠ луч BA', () => {
  const linii: Liniya[] = [
    { id: '1', vid: 'pryamaya', a: V('A'), b: V('B') },
    { id: '2', vid: 'luch', a: V('A'), b: V('B') },
  ];
  assert.equal(takayaZhe(linii, { id: '', vid: 'pryamaya', a: V('B'), b: V('A') })?.id, '1');
  assert.equal(takayaZhe(linii, { id: '', vid: 'luch', a: V('B'), b: V('A') }), null);
});
