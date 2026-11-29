/** Блок P8-6 · Формулы сложения: синус и косинус суммы и разности, сумма и разность функций. */

import { round9 } from '../../numbers';
import { shag } from '../../prototypes/common';
import type { Rng } from '../../rng';
import { d, deg } from '../../tex';
import type { PrepGenerated, PrepMicro } from '../types';
import { micro, naydi } from './common';

const R = (x: number): number => (x * Math.PI) / 180;
const S = (x: number): number => Math.sin(R(x));
const C = (x: number): number => Math.cos(R(x));

/** Табличные значения нужных углов: запись и число. */
const SIN: Record<number, [string, number]> = {
  30: ['\\dfrac{1}{2}', 0.5],
  90: ['1', 1],
  150: ['\\dfrac{1}{2}', 0.5],
};
const COS: Record<number, [string, number]> = {
  60: ['\\dfrac{1}{2}', 0.5],
  120: ['-\\dfrac{1}{2}', -0.5],
  180: ['-1', -1],
};

/** Не табличный острый угол. */
function ugol(r: Rng, a: number, b: number): number | null {
  const x = r.int(a, b);
  return [30, 45, 60].includes(x) ? null : x;
}

/** Последнее звено: c · значение = ответ. */
function umnozhit(c: number, [tex, v]: [string, number]): { tex: string; ans: number } {
  const ans = round9(c * v);
  const z = v < 0 ? `\\left(${tex}\\right)` : tex;
  return { tex: `${c} \\cdot ${z} = ${d(ans)}`, ans };
}

/* ── Свернуть по формуле: sin(α ± β), cos(α ± β) ──────────────── */

function svernut(r: Rng, vid: 'sin+' | 'sin-' | 'cos+' | 'cos-'): PrepGenerated | null {
  const sin = vid[0] === 's';
  const plus = vid.endsWith('+');
  const T = r.pick(Object.keys(sin ? SIN : COS).map(Number));
  const b = ugol(r, 11, plus ? T - 11 : 70);
  if (b === null) return null;
  const a = plus ? T - b : T + b;
  if (a === b || [30, 45, 60, 90].includes(a) || a >= 180) return null;
  const c = r.int(2, 16);
  const A = deg(a);
  const B = deg(b);
  const zn = (s: string): string => s;
  let tex: string;
  let formula: string;
  let num: number;
  if (sin) {
    tex = `${c}\\sin${A}\\cos${B} ${plus ? '+' : '-'} ${c}\\cos${A}\\sin${B}`;
    formula = `\\sin\\alpha\\cos\\beta ${plus ? '+' : '-'} \\cos\\alpha\\sin\\beta = \\sin(\\alpha ${plus ? '+' : '-'} \\beta)`;
    num = c * (S(a) * C(b) + (plus ? 1 : -1) * C(a) * S(b));
  } else {
    tex = `${c}\\cos${A}\\cos${B} ${plus ? '-' : '+'} ${c}\\sin${A}\\sin${B}`;
    formula = `\\cos\\alpha\\cos\\beta ${plus ? '-' : '+'} \\sin\\alpha\\sin\\beta = \\cos(\\alpha ${plus ? '+' : '-'} \\beta)`;
    num = c * (C(a) * C(b) + (plus ? -1 : 1) * S(a) * S(b));
  }
  const F = sin ? '\\sin' : '\\cos';
  const val = (sin ? SIN : COS)[T] as [string, number];
  const u = umnozhit(c, val);
  return {
    uslovie: naydi(tex),
    otvet: u.ans,
    razbor: [
      shag(
        `Выносим $${c}$ за скобки — в скобках ${sin ? 'синус' : 'косинус'} ${plus ? 'суммы' : 'разности'}: $${zn(formula)}$. Угол: $${A} ${plus ? '+' : '-'} ${B} = ${deg(T)}$`,
        `${tex} = ${c}${F}(${A} ${plus ? '+' : '-'} ${B}) = ${c}${F}${deg(T)}`,
      ),
      shag(
        `Подставляем табличное значение $${F}${deg(T)} = ${val[0]}$`,
        `${c}${F}${deg(T)} = ${u.tex}`,
      ),
    ],
    proverka: num,
  };
}

/* ── Раскрыть по формуле: sin 75°, cos 15° … ───────────────────── */

interface Razlozhenie {
  ugol: number;
  f: 'sin' | 'cos';
  /** α ± β из табличных углов. */
  a: number;
  b: number;
  plus: boolean;
  /** Значение (√6 ± √2)/4: знак при √2. */
  znak: 1 | -1;
}

const RAZLOZHENIYA: Razlozhenie[] = [
  { ugol: 75, f: 'sin', a: 45, b: 30, plus: true, znak: 1 },
  { ugol: 15, f: 'sin', a: 45, b: 30, plus: false, znak: -1 },
  { ugol: 15, f: 'cos', a: 45, b: 30, plus: false, znak: 1 },
  { ugol: 75, f: 'cos', a: 45, b: 30, plus: true, znak: -1 },
];

function raskryt(r: Rng, f: 'sin' | 'cos'): PrepGenerated | null {
  const z = r.pick(RAZLOZHENIYA.filter((x) => x.f === f));
  const c = r.int(2, 19);
  const F = f === 'sin' ? '\\sin' : '\\cos';
  const op = z.plus ? '+' : '-';
  /* Множитель — сопряжённый: произведение (√6 + √2)(√6 − √2) = 4. */
  const sopr = z.znak > 0 ? '\\sqrt{6} - \\sqrt{2}' : '\\sqrt{6} + \\sqrt{2}';
  const svoe = z.znak > 0 ? '\\sqrt{6} + \\sqrt{2}' : '\\sqrt{6} - \\sqrt{2}';
  const tex = `${c}(${sopr})${F}${deg(z.ugol)}`;
  const formula =
    f === 'sin'
      ? `\\sin(\\alpha ${op} \\beta) = \\sin\\alpha\\cos\\beta ${op} \\cos\\alpha\\sin\\beta`
      : `\\cos(\\alpha ${op} \\beta) = \\cos\\alpha\\cos\\beta ${z.plus ? '-' : '+'} \\sin\\alpha\\sin\\beta`;
  const raskrytie =
    f === 'sin'
      ? `\\sin45^\\circ\\cos30^\\circ ${op} \\cos45^\\circ\\sin30^\\circ = \\dfrac{\\sqrt{2}}{2} \\cdot \\dfrac{\\sqrt{3}}{2} ${op} \\dfrac{\\sqrt{2}}{2} \\cdot \\dfrac{1}{2}`
      : `\\cos45^\\circ\\cos30^\\circ ${z.plus ? '-' : '+'} \\sin45^\\circ\\sin30^\\circ = \\dfrac{\\sqrt{2}}{2} \\cdot \\dfrac{\\sqrt{3}}{2} ${z.plus ? '-' : '+'} \\dfrac{\\sqrt{2}}{2} \\cdot \\dfrac{1}{2}`;
  return {
    uslovie: naydi(tex),
    otvet: c,
    razbor: [
      shag(
        `Угол $${deg(z.ugol)}$ не табличный, но $${deg(z.ugol)} = 45^\\circ ${op} 30^\\circ$. Раскрываем по формуле $${formula}$`,
        `${F}${deg(z.ugol)} = ${F}(45^\\circ ${op} 30^\\circ) = ${raskrytie} = \\dfrac{${svoe}}{4}`,
      ),
      shag(
        'Подставляем. Скобки — сумма и разность одних и тех же корней, их произведение — разность квадратов: $(\\sqrt{6})^2 - (\\sqrt{2})^2 = 6 - 2 = 4$',
        `${c}(${sopr}) \\cdot \\dfrac{${svoe}}{4} = \\dfrac{${c} \\cdot 4}{4} = ${c}`,
      ),
    ],
    proverka: c * (Math.sqrt(6) - z.znak * Math.sqrt(2)) * (f === 'sin' ? S(z.ugol) : C(z.ugol)),
  };
}

/* ── Сумма и разность синусов и косинусов ─────────────────────── */

type Vid = 'sin+' | 'sin-' | 'cos+' | 'cos-';

const SUMMY: Record<
  Vid,
  { formula: string; f1: 'sin' | 'cos'; f2: 'sin' | 'cos'; k: number; imya: string }
> = {
  'sin+': {
    formula:
      '\\sin\\alpha + \\sin\\beta = 2\\sin\\dfrac{\\alpha + \\beta}{2}\\cos\\dfrac{\\alpha - \\beta}{2}',
    f1: 'sin',
    f2: 'cos',
    k: 2,
    imya: 'Сумма синусов',
  },
  'sin-': {
    formula:
      '\\sin\\alpha - \\sin\\beta = 2\\cos\\dfrac{\\alpha + \\beta}{2}\\sin\\dfrac{\\alpha - \\beta}{2}',
    f1: 'cos',
    f2: 'sin',
    k: 2,
    imya: 'Разность синусов',
  },
  'cos+': {
    formula:
      '\\cos\\alpha + \\cos\\beta = 2\\cos\\dfrac{\\alpha + \\beta}{2}\\cos\\dfrac{\\alpha - \\beta}{2}',
    f1: 'cos',
    f2: 'cos',
    k: 2,
    imya: 'Сумма косинусов',
  },
  'cos-': {
    formula:
      '\\cos\\alpha - \\cos\\beta = -2\\sin\\dfrac{\\alpha + \\beta}{2}\\sin\\dfrac{\\alpha - \\beta}{2}',
    f1: 'sin',
    f2: 'sin',
    k: -2,
    imya: 'Разность косинусов',
  },
};

function summa(r: Rng, vid: Vid): PrepGenerated | null {
  const s = ugol(r, 20, 80);
  const dd = ugol(r, 4, 40);
  if (s === null || dd === null || s === dd || s - dd < 4) return null;
  const a = s + dd;
  const b = s - dd;
  if ([30, 45, 60, 90].includes(a) || [30, 45, 60].includes(b)) return null;
  const c = r.int(2, 15);
  const v = SUMMY[vid];
  const F = vid[0] === 's' ? '\\sin' : '\\cos';
  const op = vid.endsWith('+') ? '+' : '-';
  const f1 = `\\${v.f1}${deg(s)}`;
  const f2 = `\\${v.f2}${deg(dd)}`;
  const den = r.int(0, 1) === 0 ? `${f1}${f2}` : `${f2}${f1}`;
  const tex = `\\dfrac{${c}(${F}${deg(a)} ${op} ${F}${deg(b)})}{${den}}`;
  const ans = c * v.k;
  const fx = (f: 'sin' | 'cos', x: number): number => (f === 'sin' ? S(x) : C(x));
  const chisl =
    vid[0] === 's' ? S(a) + (op === '+' ? 1 : -1) * S(b) : C(a) + (op === '+' ? 1 : -1) * C(b);
  return {
    uslovie: naydi(tex),
    otvet: ans,
    razbor: [
      shag(
        `${v.imya} — в произведение: $${v.formula}$. Полусумма углов $\\dfrac{${deg(a)} + ${deg(b)}}{2} = ${deg(s)}$, полуразность $\\dfrac{${deg(a)} - ${deg(b)}}{2} = ${deg(dd)}$`,
        `${F}${deg(a)} ${op} ${F}${deg(b)} = ${v.k < 0 ? '-' : ''}2${f1}${f2}`,
      ),
      shag(
        `Подставляем в числитель и сокращаем $${f1}${f2}$ — это не ноль`,
        `\\dfrac{${c} \\cdot ${v.k < 0 ? '(-2)' : '2'}${f1}${f2}}{${den}} = ${c} \\cdot ${v.k < 0 ? '(-2)' : '2'} = ${d(ans)}`,
      ),
    ],
    proverka: (c * chisl) / (fx(v.f1, s) * fx(v.f2, dd)),
  };
}

export const SLOZHENIE: PrepMicro[] = [
  micro(
    'P8-6-01',
    'Синус суммы',
    '\\sin(\\alpha + \\beta) = \\sin\\alpha\\cos\\beta + \\cos\\alpha\\sin\\beta',
    (r) => svernut(r, 'sin+'),
  ),
  micro(
    'P8-6-02',
    'Синус разности',
    '\\sin(\\alpha - \\beta) = \\sin\\alpha\\cos\\beta - \\cos\\alpha\\sin\\beta',
    (r) => svernut(r, 'sin-'),
  ),
  micro(
    'P8-6-03',
    'Косинус суммы',
    '\\cos(\\alpha + \\beta) = \\cos\\alpha\\cos\\beta - \\sin\\alpha\\sin\\beta',
    (r) => svernut(r, 'cos+'),
  ),
  micro(
    'P8-6-04',
    'Косинус разности',
    '\\cos(\\alpha - \\beta) = \\cos\\alpha\\cos\\beta + \\sin\\alpha\\sin\\beta',
    (r) => svernut(r, 'cos-'),
  ),
  micro(
    'P8-6-05',
    'Синус нетабличного угла через сумму',
    '\\sin 75^\\circ = \\sin(45^\\circ + 30^\\circ) = \\dfrac{\\sqrt{6} + \\sqrt{2}}{4}',
    (r) => raskryt(r, 'sin'),
  ),
  micro(
    'P8-6-06',
    'Косинус нетабличного угла через разность',
    '\\cos 15^\\circ = \\cos(45^\\circ - 30^\\circ) = \\dfrac{\\sqrt{6} + \\sqrt{2}}{4}',
    (r) => raskryt(r, 'cos'),
  ),
  micro('P8-6-07', 'Сумма синусов', SUMMY['sin+'].formula, (r) => summa(r, 'sin+')),
  micro('P8-6-08', 'Разность синусов', SUMMY['sin-'].formula, (r) => summa(r, 'sin-')),
  micro('P8-6-09', 'Сумма косинусов', SUMMY['cos+'].formula, (r) => summa(r, 'cos+')),
  micro('P8-6-10', 'Разность косинусов', SUMMY['cos-'].formula, (r) => summa(r, 'cos-')),
];
