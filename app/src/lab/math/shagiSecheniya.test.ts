import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cube, pyramid, type Polyhedron } from './polyhedra.ts';
import { nachaloV, type Tochka } from './tochki.ts';
import type { Ploskost } from './ploskosti.ts';
import { shagiSecheniya, type Shag } from './shagiSecheniya.ts';

const alfa: Ploskost = { id: 'al', vid: 'tri', a: { p: 'k' }, b: { p: 'l' }, c: { p: 'm' }, imya: 'α' };
function shagi(poly: Polyhedron, rebra: [string, string, number][], pl: Ploskost = alfa): Shag[] {
  const v = (n: string) => poly.labels.indexOf(n);
  const tochki: Tochka[] = rebra.map(([a, b, k], i) => ({ id: 'klm'[i]!, imya: 'KLM'[i]!, gde: { t: 'rebro', a: v(a), b: v(b), k } }));
  const r = shagiSecheniya(pl, { poly, tochki, linii: [], ploskosti: [pl] }, [...poly.labels, ...tochki.map((t) => t.imya)]);
  assert.ok('shagi' in r, JSON.stringify(r));
  return r.shagi;
}
const kub = nachaloV(cube(1));

test('куб, K и L в одной грани: соединяем, параллельные грани, след на продолжении ребра', () => {
  const s = shagi(kub, [
    ['A', 'B', 1 / 3],
    ['B', 'B₁', 0.5],
    ['D', 'D₁', 0.75],
  ]);
  assert.equal(s[0]!.text, 'Дано: K, L, M — точки плоскости α на поверхности тела');
  assert.equal(s[1]!.text, 'K и L — в одной грани (ABB₁A₁): соединяем, KL — сторона сечения');
  assert.match(s[2]!.text, /^Грани \(ABB₁A₁\) и \(CDD₁C₁\) параллельны — .*через M проводим прямую ∥ KL, MN — сторона сечения$/);
  const sled = s.find((x) => x.tochki.some((t) => t.sled));
  assert.ok(sled && /^Продолжим KL и ребро AA₁ до пересечения: P = KL ∩ AA₁/.test(sled.text), sled?.text);
  const itog = s.at(-1)!;
  assert.equal(itog.itog?.length, 6);
  assert.match(itog.text, /^Сечение \S+: шестиугольник, S = 1,267$/);
  // Каждая сторона проведена ровно один раз
  assert.equal(s.reduce((n, x) => n + x.storony.length, 0), 6);
});

test('куб, никакие две точки не в одной грани: след через проекцию на основание', () => {
  const s = shagi(kub, [
    ['A', 'B', 0.5],
    ['C', 'C₁', 0.5],
    ['A₁', 'D₁', 0.5],
  ]);
  assert.match(s[1]!.text, /^Проецируем L и M на плоскость \(ABCD\): C и M′\. Прямые LM и CM′ пересекаются в N — след плоскости α/);
  assert.ok(s[1]!.vspom.length >= 4, 'проектирующие и продолжения — пунктиром');
  assert.match(s.at(-1)!.text, /правильный шестиугольник, S = 1,299$/);
  assert.equal(s.reduce((n, x) => n + x.storony.length, 0), 6);
  assert.ok(!s.some((x) => x.text.startsWith('Достраиваем')), 'обошлось без «достраиваем»');
});

test('пирамида: два следа на продолжениях рёбер, пятиугольник', () => {
  const s = shagi(nachaloV(pyramid(4, 1, 1.3)), [
    ['S', 'A', 0.5],
    ['S', 'C', 0.3],
    ['B', 'C', 0.5],
  ]);
  assert.equal(s.filter((x) => x.text.startsWith('Продолжим')).length, 2);
  assert.match(s.at(-1)!.text, /пятиугольник/);
  assert.equal(s.reduce((n, x) => n + x.storony.length, 0), 5);
});

test('сечение через вершины — сразу стороны; плоскость мимо тела — сказано', () => {
  const v = (n: string) => ({ v: kub.labels.indexOf(n) });
  const pl: Ploskost = { id: 'x', vid: 'tri', a: v('A'), b: v('C'), c: v('B₁'), imya: 'β' };
  const s = shagiSecheniya(pl, { poly: kub, tochki: [], linii: [], ploskosti: [pl] }, kub.labels);
  assert.ok('shagi' in s);
  assert.equal(s.shagi.length, 5);
  assert.match(s.shagi.at(-1)!.text, /равносторонний треугольник/);
  const mimo: Ploskost = { id: 'y', vid: 'perp', a: { p: 'o' }, k: { os: 2 }, imya: 'γ' };
  const vyshe: Tochka[] = [{ id: 'o', imya: 'O', gde: { t: 'os', a: 2, k: 5 } }];
  assert.ok('net' in shagiSecheniya(mimo, { poly: kub, tochki: vyshe, linii: [], ploskosti: [mimo] }, []));
});
