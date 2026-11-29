/**
 * Формулы сложения: 8.Q2.
 *
 * Синус и косинус суммы и разности (свернуть к табличному углу),
 * тангенс суммы, нетабличные 15°, 75°, 105°, 165° через сумму табличных,
 * сумма синусов над суммой косинусов.
 */

import { nice, round9 } from '../numbers';
import type { Rng } from '../rng';
import { coefRoot, d, deg } from '../tex';
import type { Draft, Prototype } from '../types';
import { naydi, podtip, shag } from './common';
import {
  bezEdinicy,
  cep,
  drob,
  mnozhitel,
  svodim,
  table,
  toRad,
  znachenie,
  type Tab,
} from './trig-preobr';

const S = (x: number): number => Math.sin(toRad(x));
const C = (x: number): number => Math.cos(toRad(x));
const T = (x: number): number => Math.tan(toRad(x));

const TABL = [30, 60, 120, 150, 210, 240, 300, 330, 45, 135, 225, 315];

/** Не табличный угол из отрезка. */
function ugol(r: Rng, a: number, b: number): number | null {
  const x = r.int(a, b);
  return x % 15 === 0 ? null : x;
}

/** Хвост: k·f(T) — свести к острому и подставить. */
function podstavit(f: 'sin' | 'cos' | 'tg', A: number, c: number, t: Tab, ans: number) {
  const z = znachenie(f, A, false);
  const kk = bezEdinicy(coefRoot(c, t.r));
  const F = f === 'tg' ? '\\operatorname{tg}' : `\\${f}`;
  const m = Math.round(1 / Math.abs(t.v)) * (t.r === 3 && f === 'tg' && Math.abs(t.v) < 1 ? 1 : 1);
  const tail =
    t.r === 1 || f === 'tg'
      ? [kk === '' ? mnozhitel(t) : `${kk} \\cdot ${mnozhitel(t)}`, d(ans)]
      : [`${kk} \\cdot ${mnozhitel(t)}`, drob(t.v < 0 ? -1 : 1, [c, t.r], m), d(ans)];
  return [
    ...svodim(z),
    shag(
      z.chto === ''
        ? `Подставляем табличное значение $${z.tex}$`
        : 'Подставляем найденное значение',
      cep([`${kk}${F}${deg(A)}`, ...tail]),
    ),
  ];
}

/** Свернуть sin/cos суммы или разности к табличному углу. */
function svernut(r: Rng, f: 'sin' | 'cos'): Draft | null {
  const A = r.pick(TABL.filter((x) => x < 180 || r.int(0, 1) === 0));
  const t = table(f, A);
  if (t === null || t.v === 0) return null;
  const plus = r.int(0, 1) === 0;
  const b = ugol(r, 11, plus ? A - 11 : 80);
  if (b === null) return null;
  const a = plus ? A - b : A + b;
  if (a <= 0 || a % 15 === 0) return null;
  const c = r.int(1, 12);
  const ans = round9(c * t.v * t.r);
  if (!nice(ans, 2)) return null;
  const kk = bezEdinicy(coefRoot(c, t.r));
  const X = deg(a);
  const Y = deg(b);
  const op = plus ? '+' : '-';
  const tex =
    f === 'sin'
      ? `${kk}\\sin${X}\\cos${Y} ${op} ${kk}\\cos${X}\\sin${Y}`
      : `${kk}\\cos${X}\\cos${Y} ${plus ? '-' : '+'} ${kk}\\sin${X}\\sin${Y}`;
  const formula =
    f === 'sin'
      ? `\\sin\\alpha\\cos\\beta ${op} \\cos\\alpha\\sin\\beta = \\sin(\\alpha ${op} \\beta)`
      : `\\cos\\alpha\\cos\\beta ${plus ? '-' : '+'} \\sin\\alpha\\sin\\beta = \\cos(\\alpha ${op} \\beta)`;
  const F = `\\${f}`;
  return {
    uslovie: naydi(tex),
    otvet: ans,
    razbor: [
      shag(
        `${kk === '' ? 'Это' : `Выносим $${kk}$ за скобки — в скобках`} ${f === 'sin' ? 'синус' : 'косинус'} ${plus ? 'суммы' : 'разности'}: $${formula}$. Угол: $${X} ${op} ${Y} = ${deg(A)}$`,
        cep([tex, `${kk}${F}(${X} ${op} ${Y})`, `${kk}${F}${deg(A)}`]),
      ),
      ...podstavit(f, A, c, t, ans),
    ],
    proverka:
      c *
      Math.sqrt(t.r) *
      (f === 'sin'
        ? S(a) * C(b) + (plus ? 1 : -1) * C(a) * S(b)
        : C(a) * C(b) + (plus ? -1 : 1) * S(a) * S(b)),
    signature: `${f}:${a}:${b}:${c}`,
    params: { f, a, b, c },
  };
}

/** Нетабличные углы как сумма или разность табличных: (√6 ± √2)/4 со знаком. */
const NETABL: {
  A: number;
  f: 'sin' | 'cos';
  p: number;
  q: number;
  op: '+' | '-';
  sign: 1 | -1;
  znak: 1 | -1;
}[] = [
  { A: 75, f: 'sin', p: 45, q: 30, op: '+', sign: 1, znak: 1 },
  { A: 15, f: 'sin', p: 45, q: 30, op: '-', sign: 1, znak: -1 },
  { A: 15, f: 'cos', p: 45, q: 30, op: '-', sign: 1, znak: 1 },
  { A: 75, f: 'cos', p: 45, q: 30, op: '+', sign: 1, znak: -1 },
  { A: 105, f: 'sin', p: 60, q: 45, op: '+', sign: 1, znak: 1 },
  { A: 105, f: 'cos', p: 60, q: 45, op: '+', sign: -1, znak: -1 },
  { A: 165, f: 'sin', p: 120, q: 45, op: '+', sign: 1, znak: -1 },
  { A: 165, f: 'cos', p: 120, q: 45, op: '+', sign: -1, znak: 1 },
];

const TAB_TEX: Record<string, string> = {
  sin30: '\\dfrac{1}{2}',
  cos30: '\\dfrac{\\sqrt{3}}{2}',
  sin45: '\\dfrac{\\sqrt{2}}{2}',
  cos45: '\\dfrac{\\sqrt{2}}{2}',
  sin60: '\\dfrac{\\sqrt{3}}{2}',
  cos60: '\\dfrac{1}{2}',
  sin120: '\\dfrac{\\sqrt{3}}{2}',
  cos120: '-\\dfrac{1}{2}',
};

export const P8Q2: Prototype = {
  id: '8.Q2',
  group: 'IV',
  nazvanie: 'Формулы сложения',
  podtipy: [
    podtip('sin', 'base', (r) => svernut(r, 'sin')),
    podtip('cos', 'base', (r) => svernut(r, 'cos')),
    /* Тангенс суммы: (tg α + tg β) / (1 − tg α tg β) = tg(α + β). */
    podtip('tg', 'advanced', (r) => {
      const A = r.pick([45, 135, 60, 120, 30, 150]);
      const plus = r.int(0, 1) === 0;
      const b = ugol(r, 7, plus ? Math.min(A - 7, 80) : 40);
      if (b === null) return null;
      const a = plus ? A - b : A + b;
      if (a % 15 === 0 || a >= 90 || a <= 0) return null;
      const t = table('tg', A) as Tab;
      const c = r.int(1, 12);
      const kk = bezEdinicy(coefRoot(c, t.r));
      const ans = round9(c * t.v * t.r);
      if (!nice(ans, 2)) return null;
      const tg = '\\operatorname{tg}';
      const X = deg(a);
      const Y = deg(b);
      const op = plus ? '+' : '-';
      const chisl = `${tg}${X} ${op} ${tg}${Y}`;
      const tex = `\\dfrac{${kk === '' ? chisl : `${kk}(${chisl})`}}{1 ${plus ? '-' : '+'} ${tg}${X}${tg}${Y}}`;
      return {
        uslovie: naydi(tex),
        otvet: ans,
        razbor: [
          shag(
            `Дробь — тангенс ${plus ? 'суммы' : 'разности'}: $\\operatorname{tg}(\\alpha ${op} \\beta) = \\dfrac{\\operatorname{tg}\\alpha ${op} \\operatorname{tg}\\beta}{1 ${plus ? '-' : '+'} \\operatorname{tg}\\alpha\\operatorname{tg}\\beta}$. Угол: $${X} ${op} ${Y} = ${deg(A)}$`,
            cep([tex, `${kk}${tg}(${X} ${op} ${Y})`, `${kk}${tg}${deg(A)}`]),
          ),
          ...podstavit('tg', A, c, t, ans),
        ],
        proverka:
          (c * Math.sqrt(t.r) * (T(a) + (plus ? 1 : -1) * T(b))) /
          (1 + (plus ? -1 : 1) * T(a) * T(b)),
        signature: `tg:${a}:${b}:${c}`,
        params: { a, b, c, form: 'tg' },
      };
    }),
    /* Нетабличный угол через сумму табличных: k(√6 ∓ √2)·f(A). */
    podtip('netabl', 'advanced', (r) => {
      const z = r.pick(NETABL);
      const c = r.int(2, 19);
      const F = `\\${z.f}`;
      const sopr = z.znak > 0 ? '\\sqrt{6} - \\sqrt{2}' : '\\sqrt{6} + \\sqrt{2}';
      const svoe = z.znak > 0 ? '\\sqrt{6} + \\sqrt{2}' : '\\sqrt{6} - \\sqrt{2}';
      const tex = `${c}(${sopr})${F}${deg(z.A)}`;
      const ans = z.sign * c;
      const P = deg(z.p);
      const Q = deg(z.q);
      const tab = (f: string, x: number): string => TAB_TEX[`${f}${x}`] as string;
      const formula =
        z.f === 'sin'
          ? `\\sin(\\alpha ${z.op} \\beta) = \\sin\\alpha\\cos\\beta ${z.op} \\cos\\alpha\\sin\\beta`
          : `\\cos(\\alpha ${z.op} \\beta) = \\cos\\alpha\\cos\\beta ${z.op === '+' ? '-' : '+'} \\sin\\alpha\\sin\\beta`;
      const raskr =
        z.f === 'sin'
          ? `${tab('sin', z.p)} \\cdot ${tab('cos', z.q)} ${z.op} ${tab('cos', z.p).replace(/^-/, '\\left(-')}${tab('cos', z.p).startsWith('-') ? '\\right)' : ''} \\cdot ${tab('sin', z.q)}`
          : `${tab('cos', z.p).replace(/^-/, '\\left(-')}${tab('cos', z.p).startsWith('-') ? '\\right)' : ''} \\cdot ${tab('cos', z.q)} ${z.op === '+' ? '-' : '+'} ${tab('sin', z.p)} \\cdot ${tab('sin', z.q)}`;
      const val = `${z.sign < 0 ? '-' : ''}\\dfrac{${svoe}}{4}`;
      return {
        uslovie: naydi(tex),
        otvet: ans,
        razbor: [
          shag(
            `Угол $${deg(z.A)}$ не табличный, но $${deg(z.A)} = ${P} ${z.op} ${Q}$. Раскрываем по формуле $${formula}$`,
            cep([`${F}${deg(z.A)}`, `${F}(${P} ${z.op} ${Q})`, raskr, val]),
          ),
          shag(
            'Подставляем. Скобки — разность и сумма одних и тех же корней, их произведение — разность квадратов: $6 - 2 = 4$',
            cep([
              `${c}(${sopr}) \\cdot \\left(${val}\\right)`,
              `${z.sign < 0 ? '-' : ''}\\dfrac{${c} \\cdot 4}{4}`,
              d(ans),
            ]),
          ),
        ],
        proverka: c * (Math.sqrt(6) - z.znak * Math.sqrt(2)) * (z.f === 'sin' ? S(z.A) : C(z.A)),
        signature: `${z.f}${z.A}:${c}`,
        params: { A: z.A, f: z.f, c },
      };
    }),
    /* (sin α + sin β) / (cos α + cos β) = tg полусуммы. */
    podtip('summa', 'advanced', (r) => {
      const s = r.pick([45, 60, 30, 135, 120, 150]);
      const dd = ugol(r, 4, 40);
      if (dd === null) return null;
      const a = s + dd;
      const b = s - dd;
      if (a % 15 === 0 || b <= 0) return null;
      const t = table('tg', s) as Tab;
      const c = r.int(1, 12);
      const kk = bezEdinicy(coefRoot(c, t.r));
      const ans = round9(c * t.v * t.r);
      if (!nice(ans, 2)) return null;
      const A = deg(a);
      const B = deg(b);
      const tex = `\\dfrac{${kk}(\\sin${A} + \\sin${B})}{\\cos${A} + \\cos${B}}`;
      const tg = '\\operatorname{tg}';
      return {
        uslovie: naydi(tex),
        otvet: ans,
        razbor: [
          shag(
            `Сумму синусов и сумму косинусов — в произведения: $\\sin\\alpha + \\sin\\beta = 2\\sin\\dfrac{\\alpha + \\beta}{2}\\cos\\dfrac{\\alpha - \\beta}{2}$, $\\cos\\alpha + \\cos\\beta = 2\\cos\\dfrac{\\alpha + \\beta}{2}\\cos\\dfrac{\\alpha - \\beta}{2}$. Полусумма $${deg(s)}$, полуразность $${deg(dd)}$`,
            cep([
              tex,
              `\\dfrac{${kk}${kk === '' ? '' : ' \\cdot '}2\\sin${deg(s)}\\cos${deg(dd)}}{2\\cos${deg(s)}\\cos${deg(dd)}}`,
              `${kk}${tg}${deg(s)}`,
            ]),
          ),
          ...podstavit('tg', s, c, t, ans),
        ],
        proverka: (c * Math.sqrt(t.r) * (S(a) + S(b))) / (C(a) + C(b)),
        signature: `summa:${s}:${dd}:${c}`,
        params: { s, d: dd, c, form: 'summa' },
      };
    }),
  ],
};
