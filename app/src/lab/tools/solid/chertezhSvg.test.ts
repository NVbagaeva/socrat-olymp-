import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cube } from '../../math/polyhedra.ts';
import { LC } from '../../core/colors.ts';
import { chertezhSvg } from './chertezhSvg.ts';
import type { SceneSpec } from './Solid3D';

const poly = cube(1);
const spec = (dop: Partial<SceneSpec> = {}): SceneSpec => ({
  poly,
  mode: 'glass',
  labels: true,
  unfold: 0,
  revolve: 1,
  section: null,
  diagonals: false,
  height: false,
  measure: '',
  yaw: -0.95,
  pitch: 0.42,
  zoom: 1,
  osi: false,
  setka: false,
  color: LC.violet,
  tochki: [],
  vydeleno: [],
  linii: [],
  vydelenaLiniya: null,
  podsvetka: [],
  ploskosti: [],
  vydelenaPl: null,
  izmereniya: [],
  vydelenoIzm: null,
  shagi: null,
  ...dop,
});
const rebra = (svg: string) => svg.split('\n').filter((s) => s.startsWith('<line') && s.includes(`stroke="${LC.ink}"`));

test('куб: три невидимых ребра — пунктиром, девять видимых — сплошными', () => {
  const svg = chertezhSvg(spec(), 360, 300)!;
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="360" height="300"/);
  const r = rebra(svg);
  assert.equal(r.filter((s) => s.includes('stroke-dasharray')).length, 3);
  assert.equal(r.filter((s) => !s.includes('stroke-dasharray')).length, 9);
  // Подписи всех восьми вершин и три видимые грани
  for (const n of poly.labels) assert.ok(svg.includes(`>${n}</text>`), n);
  assert.equal(svg.split('<polygon').length - 1, 3);
});

test('каркас — всё сплошное; точка и её имя; тела вращения — нет', () => {
  const svg = chertezhSvg(spec({ mode: 'wire', tochki: [{ id: 'k', imya: 'K', gde: { t: 'svob', u: 0, v: 0 } as never, p: [0.5, 0, 0] }] }), 360, 300)!;
  assert.equal(rebra(svg).filter((s) => s.includes('stroke-dasharray')).length, 0);
  assert.ok(svg.includes('<circle') && svg.includes('>K</text>'));
  assert.equal(chertezhSvg(spec({ poly: null, round: { kind: 'cone', r: 0.5, h: 1 } }), 360, 300), null);
  // Имена экранированы
  assert.ok(!chertezhSvg(spec({ tochki: [{ id: 'q', imya: '<b>', gde: { t: 'svob' } as never, p: [0, 0, 0] }] }), 100, 100)!.includes('<b>'));
});

test('масштаб не приближает камеру: форма та же, фигура крупнее', async () => {
  const { kameraSceny } = await import('./kadr.ts');
  const k1 = kameraSceny(spec(), 360, 300);
  const k3 = kameraSceny(spec({ zoom: 3 }), 360, 300);
  // Глаз на том же месте — перспектива не меняется (цилиндр не становится конусом)
  assert.ok(Math.abs(k1.dist - k3.dist) < 1e-9);
  // Крупнее втрое: тангенс половины угла обзора — втрое меньше
  const t = (k: { fov: number }) => Math.tan((k.fov * Math.PI) / 360);
  assert.ok(Math.abs(t(k1) / t(k3) - 3) < 1e-9);
});
