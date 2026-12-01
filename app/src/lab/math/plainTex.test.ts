import { test } from 'node:test';
import assert from 'node:assert/strict';
import { looksLikeTex, plainToTex } from './plainTex.ts';

const cases: [string, string][] = [
  ['1/2', '\\frac{1}{2}'],
  ['1/2 + sqrt(x)', '\\frac{1}{2}+\\sqrt{x}'],
  ['(a+b)/(a-b)', '\\frac{a+b}{a-b}'],
  ['x^2 - 3x >= 0', 'x^{2}-3x\\geq 0'],
  ['2^(n+1)', '2^{n+1}'],
  ['x^-1', 'x^{-1}'],
  ['root(3, 8) = 2', '\\sqrt[3]{8}=2'],
  ['sqrt(x^2 + 1)', '\\sqrt{x^{2}+1}'],
  ['√2', '\\sqrt{2}'],
  ['log_2(x) + sin x', '\\log_{2}\\left(x\\right)+\\sin x'],
  ['sin^2 x + cos^2 x = 1', '\\sin^{2} x+\\cos^{2} x=1'],
  ['tg x', '\\operatorname{tg} x'],
  ['|x - 1| <= pi/2', '\\left|x-1\\right|\\leq \\frac{\\pi }{2}'],
  ['a != b', 'a\\neq b'],
  ['x = +-3', 'x=\\pm 3'],
  ['2*3', '2\\cdot 3'],
  ['30°', '30^{\\circ}'],
  ['угол ABC = 30°', '\\text{угол }ABC=30^{\\circ}'],
  ['3,5 + 1', '3{,}5+1'],
  ['n!', 'n!'],
  ['alpha + beta', '\\alpha +\\beta'],
  ['1/2/3', '\\frac{\\frac{1}{2}}{3}'],
  ['x -> inf', 'x\\to \\infty'],
  ['50%', '50\\%'],
];
for (const [plain, tex] of cases) {
  test(`«${plain}»`, () => assert.equal(plainToTex(plain), tex));
}

test('незакрытые и лишние скобки не ломают формулу', () => {
  assert.equal(plainToTex('(1+2'), '\\left(1+2\\right)');
  assert.equal(plainToTex('1+2)'), '1+2');
  assert.equal(plainToTex('sqrt(x'), '\\sqrt{x}');
  assert.equal(plainToTex('1/'), '1/');
  assert.equal(plainToTex(''), '');
});

test('переводы строк — новые строки формулы', () => {
  assert.equal(plainToTex('x = 1\ny = 2'), 'x=1\\\\ y=2');
});

test('LaTeX распознаётся', () => {
  assert.ok(looksLikeTex('\\frac{1}{2}'));
  assert.ok(!looksLikeTex('1/2 + sqrt(x)'));
});
