import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cube } from './polyhedra.ts';
import { nachaloV, opisanie, polozhenie, type Tochka } from './tochki.ts';
import { geometriya, opisanieLinii, takayaZhe, type Liniya } from './pryamye.ts';
import { udalitVse, vPloskosti, type Mir3, type Ploskost } from './ploskosti.ts';
import { pochemuNetPeresech, tochkaPeresecheniya } from './peresecheniya.ts';
import { cross3, len3, sub3, type V3 } from './vec.ts';

const poly = nachaloV(cube(1));
const v = (imya: string) => poly.labels.indexOf(imya);
const P = (imya: string) => poly.vertices[v(imya)]!;
const r = (a: string, b: string) => ({ r: [v(a), v(b)] as [number, number] });
const tochki: Tochka[] = [
  { id: 'k', imya: 'K', gde: { t: 'rebro', a: v('A'), b: v('B'), k: 0.5 } },
  { id: 'l', imya: 'L', gde: { t: 'rebro', a: v('C'), b: v('C₁'), k: 0.5 } },
  { id: 'm', imya: 'M', gde: { t: 'rebro', a: v('A₁'), b: v('D₁'), k: 0.5 } },
];
const alfa: Ploskost = { id: 'al', vid: 'tri', a: { p: 'k' }, b: { p: 'l' }, c: { p: 'm' }, imya: 'α' };
const linii: Liniya[] = [{ id: 'ac1', vid: 'pryamaya', a: { v: v('A') }, b: { v: v('C₁') } }];
const mir = (t: Tochka[] = tochki, l: Liniya[] = linii, p: Ploskost[] = [alfa]): Mir3 => ({ poly, tochki: t, linii: l, ploskosti: p });
const osnovanie = poly.faces.findIndex((f) => f.every((i) => poly.vertices[i]![2] === 0));
const blizko = (a: V3 | null, b: V3) => !!a && len3(sub3(a, b)) < 1e-9;
const naPryamoy = (X: V3, A: V3, B: V3) => len3(cross3(sub3(B, A), sub3(X, A))) < 1e-9;

test('прямая и плоскость: диагональ AC₁ пересекает шестиугольное сечение в центре куба', () => {
  assert.ok(blizko(tochkaPeresecheniya({ l: 'ac1' }, { pl: 'al' }, mir()), [0.5, 0.5, 0.5]));
  // Ребро BB₁ берётся прямой, а не отрезком: α (x − y + z = 0,5) встречает её ниже куба
  assert.ok(blizko(tochkaPeresecheniya(r('B', 'B₁'), { pl: 'al' }, mir()), [1, 0, -0.5]), 'след на продолжении BB₁');
  // Ось z и грань основания — начало координат
  assert.ok(blizko(tochkaPeresecheniya({ os: 2 }, { gran: osnovanie }, mir()), [0, 0, 0]));
});

test('две прямые: пересекаются — точка, параллельны и скрещиваются — нет', () => {
  assert.ok(blizko(tochkaPeresecheniya(r('A', 'C'), r('B', 'D'), mir()), [0.5, 0.5, 0]), 'диагонали основания — в его центре');
  assert.equal(tochkaPeresecheniya(r('A', 'B'), r('C', 'C₁'), mir()), null);
  assert.match(pochemuNetPeresech(r('A', 'B'), r('C', 'C₁'), mir())!, /скрещиваются/);
  assert.match(pochemuNetPeresech(r('A', 'B'), r('D', 'C'), mir())!, /параллельны/);
  assert.match(pochemuNetPeresech(r('A₁', 'B₁'), { gran: osnovanie }, mir())!, /параллельна плоскости/);
  assert.match(pochemuNetPeresech(r('A', 'B'), { gran: osnovanie }, mir())!, /лежит в плоскости/);
  assert.equal(pochemuNetPeresech({ l: 'ac1' }, { pl: 'al' }, mir()), null);
});

test('две плоскости: прямая пересечения α с основанием — след сечения', () => {
  const a: Liniya = { id: 'tr', vid: 'peresech', p1: { pl: 'al' }, p2: { gran: osnovanie }, imya: 'a' };
  const g = geometriya(a, mir())!;
  assert.ok(g && g.t0 === -Infinity && g.t1 === Infinity);
  // K (середина AB) лежит и в α, и в основании — значит на следе
  assert.ok(naPryamoy([0.5, 0, 0], g.o, [g.o[0] + g.d[0], g.o[1] + g.d[1], g.o[2] + g.d[2]]), 'след проходит через K');
  assert.equal(Math.abs(g.d[2]) < 1e-12, true, 'след лежит в основании');
  assert.match(opisanieLinii(a, mir()), /^a — пересечение α и \(\w+\)$/);
  assert.equal(takayaZhe([a], { ...a, id: 'b', p1: a.p2, p2: a.p1 })?.id, 'tr', 'α ∩ основание = основание ∩ α');
  // Параллельные плоскости — прямой нет
  const verh = poly.faces.findIndex((f) => f.every((i) => poly.vertices[i]![2] === 1));
  assert.equal(geometriya({ ...a, p1: { gran: verh } }, mir()), null);
  assert.match(pochemuNetPeresech({ gran: verh }, { gran: osnovanie }, mir())!, /параллельны/);
});

test('точка пересечения следует за опорами и описана словами', () => {
  const X: Tochka = { id: 'x', imya: 'X', gde: { t: 'peresech', a: { l: 'ac1' }, b: { pl: 'al' } } };
  const vse = [...tochki, X];
  const ext = { linii, ploskosti: [alfa] };
  assert.ok(blizko(polozhenie(X, poly, vse, undefined, ext), [0.5, 0.5, 0.5]));
  assert.equal(polozhenie(X, poly, vse), null, 'без прямых и плоскостей — места нет');
  assert.equal(opisanie(X, poly, vse, ext), 'X — пересечение AC₁ и α');
  // Сдвинули K к вершине B — точка X переехала, но осталась на AC₁ и в α
  const vse2 = vse.map((t) => (t.id === 'k' ? { ...t, gde: { t: 'rebro' as const, a: v('A'), b: v('B'), k: 1 } } : t));
  const Y = polozhenie(X, poly, vse2, undefined, ext)!;
  assert.ok(!blizko(Y, [0.5, 0.5, 0.5]) && naPryamoy(Y, P('A'), P('C₁')));
});

test('удаление: плоскость уносит точку и прямую пересечения, а та — точку на ней', () => {
  const t: Tochka[] = [
    ...tochki,
    { id: 'x', imya: 'X', gde: { t: 'peresech', a: { l: 'ac1' }, b: { pl: 'al' } } },
    { id: 'y', imya: 'Y', gde: { t: 'peresech', a: { l: 'tr' }, b: r('A', 'D') } },
    { id: 'z', imya: 'Z', gde: { t: 'seredina', a: { p: 'y' }, b: { v: v('B') } } },
  ];
  const l: Liniya[] = [...linii, { id: 'tr', vid: 'peresech', p1: { pl: 'al' }, p2: { gran: osnovanie }, imya: 'a' }];
  const r1 = udalitVse({ tochki: t, linii: l, ploskosti: [alfa] }, { ploskost: 'al' });
  assert.deepEqual(r1.tochki.map((q) => q.imya), ['K', 'L', 'M']);
  assert.deepEqual(r1.linii.map((q) => q.id), ['ac1']);
  // Точка K уносит α, а за ней — всё пересечение
  const r2 = udalitVse({ tochki: t, linii: l, ploskosti: [alfa] }, { tochka: 'k' });
  assert.deepEqual(r2.tochki.map((q) => q.imya), ['L', 'M']);
  assert.equal(r2.ploskosti.length, 0);
  // Прямая AC₁ уносит только X
  const r3 = udalitVse({ tochki: t, linii: l, ploskosti: [alfa] }, { liniya: 'ac1' });
  assert.deepEqual(r3.tochki.map((q) => q.imya), ['K', 'L', 'M', 'Y', 'Z']);
  assert.ok(vPloskosti({ o: [0, 0, 0], n: [0, 0, 1] }, polozhenie(t[4]!, poly, t, undefined, { linii: l, ploskosti: [alfa] })!), 'Y — в основании');
});
