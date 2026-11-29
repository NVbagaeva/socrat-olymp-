import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compile, findExtrema, findRoots, intersections, parameters } from './expr.ts';

const val = (s: string, env: Record<string, number> = {}) => {
  const c = compile(s);
  assert.ok(c.ok, c.ok ? '' : c.error);
  return c.ok ? c.fn(env) : NaN;
};
const near = (a: number, b: number, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);

test('арифметика и приоритеты', () => {
  near(val('2+3*4'), 14);
  near(val('2^3^2'), 512);
  near(val('-2^2'), -4);
  near(val('(1+2)(3+4)'), 21);
  near(val('2x', { x: 5 }), 10);
  near(val('3(x+1)', { x: 1 }), 6);
  near(val('1,5+1'), 2.5);
  near(val('x^-1', { x: 4 }), 0.25);
});

test('функции', () => {
  near(val('sqrt(16)'), 4);
  near(val('abs(-3)'), 3);
  near(val('log(2, 8)'), 3);
  near(val('log(2; 8)'), 3);
  near(val('lg(1000)'), 3);
  near(val('ln(e)'), 1);
  near(val('sin(pi/2)'), 1);
  near(val('tg(pi/4)'), 1);
  near(val('sinx', { x: Math.PI / 2 }), 1);
  near(val('x^(1/3)', { x: -8 }), -2);
});

test('переменные и параметры', () => {
  const c = compile('a x^2 + bx + c');
  assert.ok(c.ok);
  if (c.ok) {
    assert.deepEqual(c.vars, ['a', 'b', 'c', 'x']);
    assert.deepEqual(parameters(c.vars), ['a', 'b', 'c']);
    near(c.fn({ a: 1, b: -3, c: 2, x: 1 }), 0);
  }
});

test('ошибки — по-русски, без исключений', () => {
  for (const [s, msg] of [
    ['2+', 'оборвалось'],
    ['(1+2', 'закрывающей'],
    ['1+2)', 'Лишняя'],
    ['х+1', 'Русская'],
    ['2$3', 'символ'],
    ['', 'Пустое'],
  ] as const) {
    const c = compile(s);
    assert.equal(c.ok, false, s);
    if (!c.ok) assert.match(c.error, new RegExp(msg), s);
  }
});

test('без eval: строка не исполняется как код', () => {
  const c = compile('constructor');
  assert.ok(c.ok);
  if (c.ok) assert.ok(Number.isNaN(c.fn({})));
});

test('корни, экстремумы, пересечения', () => {
  const f = (x: number) => (x - 1) * (x + 2) * (x - 3);
  assert.deepEqual(findRoots(f, -5, 5), [-2, 1, 3]);
  const tangent = findRoots((x) => (x - 1) ** 2, -3, 3);
  assert.deepEqual(tangent, [1]);
  assert.deepEqual(findRoots((x) => 1 / x, -3, 3), []);
  const ex = findExtrema((x) => x ** 3 - 3 * x, -3, 3);
  assert.equal(ex.length, 2);
  near(ex[0]!.x, -1, 1e-4);
  assert.equal(ex[0]!.kind, 'max');
  near(ex[1]!.x, 1, 1e-4);
  assert.equal(ex[1]!.kind, 'min');
  const pts = intersections((x) => x * x, (x) => x + 2, -5, 5);
  assert.deepEqual(pts.map((p) => p.x), [-1, 2]);
});

import { parseRow } from './rows.ts';
test('строки графика и неравенства', () => {
  const a = parseRow('y = a x^2 + b');
  assert.ok(a.ok && a.kind === 'fn');
  if (a.ok) assert.deepEqual(a.params, ['a', 'b']);
  const b = parseRow('y >= x^2 - 1');
  assert.ok(b.ok && b.kind === 'ineq' && b.op === '>=');
  const c = parseRow('x < 2');
  assert.ok(c.ok && c.kind === 'ineq' && c.axis === 'x');
  const d = parseRow('y = 2 = 3');
  assert.ok(!d.ok);
});
