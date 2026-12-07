import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cube } from './polyhedra.ts';
import { nachaloV, type Tochka } from './tochki.ts';
import type { Liniya } from './pryamye.ts';
import type { Mir3, Ploskost } from './ploskosti.ts';
import { izmerit, takoeZhe, zhivye, type Chertezh, type Masshtab } from './izmereniya.ts';
import { len3, sub3, type V3 } from './vec.ts';

const poly = nachaloV(cube(1));
const v = (imya: string) => ({ v: poly.labels.indexOf(imya) });
const P = (imya: string) => poly.vertices[poly.labels.indexOf(imya)]!;
const r = (a: string, b: string) => ({ r: [v(a).v, v(b).v] as [number, number] });
const grani = (z: number) => poly.faces.findIndex((f) => f.every((i) => poly.vertices[i]![2] === z));
const tochki: Tochka[] = [
  { id: 'k', imya: 'K', gde: { t: 'rebro', a: v('A').v, b: v('B').v, k: 0.5 } },
  { id: 'l', imya: 'L', gde: { t: 'rebro', a: v('C').v, b: v('C₁').v, k: 0.5 } },
  { id: 'm', imya: 'M', gde: { t: 'rebro', a: v('A₁').v, b: v('D₁').v, k: 0.5 } },
];
const linii: Liniya[] = [{ id: 'ac1', vid: 'pryamaya', a: v('A'), b: v('C₁') }];
const ploskosti: Ploskost[] = [
  { id: 'al', vid: 'tri', a: { p: 'k' }, b: { p: 'l' }, c: { p: 'm' }, imya: 'α' },
  { id: 'be', vid: 'tri', a: v('B'), b: v('D'), c: v('A₁'), imya: 'β' },
  { id: 'ga', vid: 'tri', a: v('A'), b: v('C'), c: v('C₁'), imya: 'γ' },
];
const mir: Mir3 = { poly, tochki, linii, ploskosti };
const m: Masshtab = { c: [0.5, 0.5, 0.5], s: 1 };
const izm = (a: Parameters<typeof izmerit>[0]['a'], b: Parameters<typeof izmerit>[0]['b']) => izmerit({ a, b }, mir, m) as Chertezh;
const blizko = (a: V3, b: V3) => len3(sub3(a, b)) < 1e-9;

test('длина и расстояние от точки до прямой и плоскости — с перпендикуляром', () => {
  assert.equal(izm(v('A'), v('C₁')).text, 'AC₁ = 1,73');
  const d = izm(v('B'), { l: 'ac1' });
  assert.equal(d.text, 'ρ(B, AC₁) = 0,82');
  assert.equal(d.znachenie, '0,82');
  assert.ok(blizko(d.linii[0]![1], [1 / 3, 1 / 3, 1 / 3]), 'основание перпендикуляра на AC₁');
  assert.equal(d.znaki.length, 2, 'значок прямого угла у основания');
  // Порядок неважен
  assert.equal(izm({ l: 'ac1' }, v('B')).text, 'ρ(B, AC₁) = 0,82');
  const h = izm(v('A'), { pl: 'be' });
  assert.equal(h.text, 'ρ(A, β) = 0,58');
  assert.ok(blizko(h.linii[0]![1], [1 / 3, 1 / 3, 1 / 3]), 'основание — центр треугольника BDA₁');
});

test('угол прямой с плоскостью — дуга между прямой и её проекцией', () => {
  const u = izm({ l: 'ac1' }, { gran: grani(0) });
  assert.match(u.text, /^∠\(AC₁, \(\S+\)\) = 35,26°$/);
  assert.ok(u.znaki.length > 10, 'дуга');
  assert.equal(u.punktir.length, 2, 'перпендикуляр к плоскости и проекция');
  // Ребро AA₁ перпендикулярно основанию: 90° и значок прямого угла
  assert.match(izm(r('A', 'A₁'), { gran: grani(0) }).text, /= 90°$/);
  // Ребро A₁B₁ параллельно основанию — расстояние
  assert.match(izm(r('A₁', 'B₁'), { gran: grani(0) }).text, /^ρ\(A₁B₁, \(\S+\)\) = 1$/);
});

test('две прямые: угол в общей точке, у скрещивающихся — общий перпендикуляр', () => {
  assert.equal(izm(r('A', 'B'), r('A', 'C')).text, '∠(AB, AC) = 45°');
  assert.equal(izm(r('A', 'C'), r('B', 'D')).znaki.length, 2, 'диагонали квадрата — прямой угол значком');
  const s = izm(r('A', 'B'), r('C', 'C₁'));
  assert.equal(s.text, '∠(AB, CC₁) = 90°, ρ = 1');
  assert.ok(blizko(s.punktir[0]![0], P('B')) && blizko(s.punktir[0]![1], P('C')), 'общий перпендикуляр — BC');
  assert.equal(izm(r('A', 'B'), r('D', 'C')).text, 'ρ(AB, DC) = 1');
  assert.ok('net' in izmerit({ a: { os: 2 }, b: r('A', 'A₁') }, mir, m), 'ось z проходит по AA₁ — одна прямая');
});

test('две плоскости: линейный угол, параллельные — расстояние', () => {
  assert.match(izm({ gran: grani(0) }, { pl: 'ga' }).text, /= 90°$/);
  assert.match(izm({ gran: grani(0) }, { pl: 'al' }).text, /^∠\(\(\S+\), α\) = 54,74°$/);
  assert.match(izm({ gran: grani(0) }, { gran: grani(1) }).text, /= 1$/);
});

test('нечего мерить — сказано почему; дубли и удаление', () => {
  assert.ok('net' in izmerit({ a: v('A'), b: r('A', 'B') }, mir, m));
  assert.ok('net' in izmerit({ a: r('A', 'B'), b: { gran: grani(0) } }, mir, m));
  assert.ok('net' in izmerit({ a: { p: 'x' }, b: v('A') }, mir, m));
  const vse = [
    { id: '1', a: r('A', 'B'), b: r('C₁', 'C') },
    { id: '2', a: { p: 'k' }, b: { pl: 'be' } },
  ];
  assert.equal(takoeZhe(vse, r('C', 'C₁'), r('B', 'A'))?.id, '1');
  assert.deepEqual(zhivye(vse, { tochki: [], linii, ploskosti }).map((x) => x.id), ['1']);
});
