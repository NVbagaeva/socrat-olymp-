import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cube } from './polyhedra.ts';
import { nachaloV, type Tochka } from './tochki.ts';
import type { Liniya } from './pryamye.ts';
import { geometriyaPl, novoeImyaPl, opisaniePl, sechenie, takayaZhePl, udalitVse, vPloskosti, vRamke, type Mir3, type Ploskost } from './ploskosti.ts';
import type { V3 } from './vec.ts';

const poly = nachaloV(cube(1));
const V = (imya: string) => ({ v: poly.labels.indexOf(imya) });
const P = (imya: string) => poly.vertices[poly.labels.indexOf(imya)]!;
const tochki: Tochka[] = [
  { id: 'k', imya: 'K', gde: { t: 'rebro', a: V('A').v, b: V('B').v, k: 0.5 } },
  { id: 'l', imya: 'L', gde: { t: 'rebro', a: V('C').v, b: V('C₁').v, k: 0.5 } },
  { id: 'm', imya: 'M', gde: { t: 'rebro', a: V('A₁').v, b: V('D₁').v, k: 0.5 } },
];
const mir = (linii: Liniya[] = [], ploskosti: Ploskost[] = []): Mir3 => ({ poly, tochki, linii, ploskosti });
type Bez<T> = T extends unknown ? Omit<T, 'id' | 'imya'> : never;
const pl = (p: Bez<Ploskost>, id = 'x', imya = 'α') => ({ ...p, id, imya }) as Ploskost;

test('через три точки: сечение куба через середины AB, CC₁, A₁D₁ — правильный шестиугольник', () => {
  const g = geometriyaPl(pl({ vid: 'tri', a: { p: 'k' }, b: { p: 'l' }, c: { p: 'm' } }), mir())!;
  const s = sechenie(poly, g)!;
  assert.equal(s.sides, 6);
  assert.match(s.type, /шестиугольник/);
  assert.ok(Math.abs(s.area - (3 * Math.sqrt(3)) / 4) < 1e-9);
});

test('три точки на одной прямой — плоскости нет', () => {
  assert.equal(geometriyaPl(pl({ vid: 'tri', a: V('A'), b: { p: 'k' }, c: V('B') }), mir()), null);
});

test('через прямую и точку: ребро AB и C₁ — диагональное сечение ABC₁D₁', () => {
  const g = geometriyaPl(pl({ vid: 'pryamaya', k: { r: [V('A').v, V('B').v] }, a: V('C₁') }), mir())!;
  assert.ok(['A', 'B', 'C₁', 'D₁'].every((x) => vPloskosti(g, P(x))));
  assert.equal(sechenie(poly, g)!.sides, 4);
  // Точка на самой прямой
  assert.equal(geometriyaPl(pl({ vid: 'pryamaya', k: { r: [V('A').v, V('B').v] }, a: { p: 'k' } }), mir()), null);
});

test('через две прямые: пересекающиеся и параллельные — да, скрещивающиеся — нет', () => {
  const linii: Liniya[] = [
    { id: 'ac', vid: 'pryamaya', a: V('A'), b: V('C') },
    { id: 'bd', vid: 'pryamaya', a: V('B'), b: V('D') },
    { id: 'a1c1', vid: 'pryamaya', a: V('A₁'), b: V('C₁') },
    { id: 'b1d1', vid: 'pryamaya', a: V('B₁'), b: V('D₁') },
  ];
  const g1 = geometriyaPl(pl({ vid: 'dve', k1: { l: 'ac' }, k2: { l: 'bd' } }), mir(linii))!;
  assert.ok(vPloskosti(g1, P('D')) && Math.abs(Math.abs(g1.n[2]) - 1) < 1e-9, 'AC и BD — плоскость основания');
  const g2 = geometriyaPl(pl({ vid: 'dve', k1: { l: 'ac' }, k2: { l: 'a1c1' } }), mir(linii))!;
  assert.ok(vPloskosti(g2, P('C₁')), 'AC ∥ A₁C₁ — диагональное сечение');
  assert.equal(geometriyaPl(pl({ vid: 'dve', k1: { l: 'ac' }, k2: { l: 'b1d1' } }), mir(linii)), null, 'AC и B₁D₁ скрещиваются');
  assert.equal(geometriyaPl(pl({ vid: 'dve', k1: { l: 'ac' }, k2: { l: 'ac' } }), mir(linii)), null, 'одна и та же прямая');
});

test('параллельная плоскости и грани, перпендикулярная прямой', () => {
  const f = poly.faces.findIndex((idx) => idx.every((i) => poly.vertices[i]![2] === 0));
  const g = geometriyaPl(pl({ vid: 'parallel', a: { p: 'l' }, k: { gran: f } }), mir())!;
  assert.ok(Math.abs(Math.abs(g.n[2]) - 1) < 1e-9 && vPloskosti(g, [0.3, 0.7, 0.5]), 'через L параллельно основанию — z = 0,5');
  const alfa = pl({ vid: 'tri', a: { p: 'k' }, b: { p: 'l' }, c: { p: 'm' } }, 'al', 'α');
  const beta = geometriyaPl(pl({ vid: 'parallel', a: V('A'), k: { pl: 'al' } }, 'be', 'β'), mir([], [alfa]))!;
  assert.ok(vPloskosti(beta, P('A')));
  const d = geometriyaPl(pl({ vid: 'perp', a: { p: 'k' }, k: { r: [V('A').v, V('C₁').v] } }), mir())!;
  const AC1 = [1, 1, 1].map((x) => x / Math.sqrt(3));
  assert.ok(Math.abs(Math.abs(d.n[0] * AC1[0]! + d.n[1] * AC1[1]! + d.n[2] * AC1[2]!) - 1) < 1e-9, 'нормаль — вдоль AC₁');
});

test('кусок плоскости в рамке', () => {
  const min: V3 = [-1, -1, -1];
  const max: V3 = [2, 2, 2];
  const r = vRamke({ o: [0, 0, 0.5], n: [0, 0, 1] }, min, max)!;
  assert.equal(r.length, 4);
  assert.ok(r.every((q) => Math.abs(q[2] - 0.5) < 1e-9));
  assert.equal(vRamke({ o: [0, 0, 5], n: [0, 0, 1] }, min, max), null);
});

test('имена, описания, дубли', () => {
  const a = pl({ vid: 'tri', a: { p: 'k' }, b: { p: 'l' }, c: { p: 'm' } }, '1', 'α');
  assert.equal(novoeImyaPl([a]), 'β');
  assert.equal(opisaniePl(a, mir()), 'α = (KLM)');
  assert.equal(opisaniePl(pl({ vid: 'pryamaya', k: { r: [V('A').v, V('B').v] }, a: V('C₁') }), mir()), 'α — через AB и C₁');
  assert.equal(takayaZhePl([a], pl({ vid: 'tri', a: { p: 'm' }, b: { p: 'k' }, c: { p: 'l' } }))?.id, '1');
});

test('удаление: точка уносит плоскость через неё и параллельную ей', () => {
  const linii: Liniya[] = [{ id: 'kc', vid: 'pryamaya', a: { p: 'k' }, b: V('C') }];
  const ploskosti = [
    pl({ vid: 'tri', a: { p: 'k' }, b: { p: 'l' }, c: { p: 'm' } }, '1', 'α'),
    pl({ vid: 'parallel', a: V('A'), k: { pl: '1' } }, '2', 'β'),
    pl({ vid: 'dve', k1: { l: 'kc' }, k2: { r: [V('A').v, V('B').v] } }, '3', 'γ'),
    pl({ vid: 'perp', a: V('A'), k: { os: 2 } }, '4', 'δ'),
  ];
  const r = udalitVse({ tochki, linii, ploskosti }, { tochka: 'k' });
  assert.deepEqual(r.ploskosti.map((p) => p.imya), ['δ']);
  assert.equal(r.linii.length, 0);
  const r2 = udalitVse({ tochki, linii, ploskosti }, { ploskost: '1' });
  assert.deepEqual(r2.ploskosti.map((p) => p.imya), ['γ', 'δ']);
  assert.equal(r2.tochki.length, 3);
});
