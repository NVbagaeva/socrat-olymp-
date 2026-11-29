/**
 * Формулы приведения, второй круг: 8.T2.
 *
 * В 8.T — обороты и 180° ± α. Здесь то, на чём теряют знак и функцию:
 * 90° + α и 270° ± α (функция меняется), тангенс и котангенс,
 * отрицательные углы, два приведения в одном выражении и сумма
 * приведённых слагаемых.
 */

import type { Rng } from '../rng';
import { d, deg } from '../tex';
import type { Prototype, Shag } from '../types';
import { naydi, podtip, shag } from './common';
import { cep, toRad } from './trig-preobr';

type F = 'sin' | 'cos' | 'tg' | 'ctg';

const TEX: Record<F, string> = {
  sin: '\\sin',
  cos: '\\cos',
  tg: '\\operatorname{tg}',
  ctg: '\\operatorname{ctg}',
};

const PARA: Record<F, F> = { sin: 'cos', cos: 'sin', tg: 'ctg', ctg: 'tg' };

function val(f: F, degrees: number): number {
  const x = toRad(degrees);
  if (f === 'sin') return Math.sin(x);
  if (f === 'cos') return Math.cos(x);
  if (f === 'tg') return Math.tan(x);
  return 1 / Math.tan(x);
}

/** Приводимое слагаемое f(±(base op α)). */
interface Term {
  f: F;
  base: 90 | 180 | 270 | 360;
  op: '+' | '-';
  neg?: boolean;
}

interface Reduced {
  /** Запись в условии: \sin 250^\circ. */
  tex: string;
  /** Во что приводится: знак и функция угла α. */
  s: number;
  g: F;
  /** Подпись и выкладка шага. */
  chto: string;
  cepochka: string;
  /** Численно — для проверки. */
  num: number;
}

function privesti(t: Term, x: number): Reduced {
  const y = t.base + (t.op === '+' ? x : -x);
  const angle = t.neg ? -y : y;
  const F = TEX[t.f];
  const g = t.base === 90 || t.base === 270 ? PARA[t.f] : t.f;
  /* Знак — знак исходной функции в четверти угла base op α при остром α. */
  const sq = Math.sign(val(t.f, t.base + (t.op === '+' ? 30 : -30)));
  const chain = [`${F}${deg(angle)}`];
  const why: string[] = [];
  let s = 1;
  if (t.neg) {
    if (t.f === 'cos') {
      why.push('Косинус чётный: $\\cos(-\\alpha) = \\cos\\alpha$');
    } else {
      s = -1;
      why.push(`Функция нечётная: $${F}(-\\alpha) = -${F}\\alpha$`);
    }
    chain.push(`${s < 0 ? '-' : ''}${F}${deg(y)}`);
  }
  const formula = `${F}(${deg(t.base)} ${t.op} \\alpha) = ${sq < 0 ? '-' : ''}${TEX[g]}\\alpha`;
  const smena =
    g === t.f
      ? 'функция та же'
      : `функция меняется на ${g === 'sin' ? 'синус' : g === 'cos' ? 'косинус' : g === 'tg' ? 'тангенс' : 'котангенс'}`;
  why.push(
    `Раскладываем угол: $${deg(y)} = ${deg(t.base)} ${t.op} ${deg(x)}$, и по формуле приведения $${formula}$ — ${smena}`,
  );
  const pre = s < 0 ? '-' : '';
  chain.push(`${pre}${F}(${deg(t.base)} ${t.op} ${deg(x)})`);
  s *= sq;
  if (pre === '-' && sq < 0) chain.push(`-\\left(-${TEX[g]}${deg(x)}\\right)`);
  chain.push(`${s < 0 ? '-' : ''}${TEX[g]}${deg(x)}`);
  return {
    tex: `${F}${deg(angle)}`,
    s,
    g,
    chto: why.join('. '),
    cepochka: cep(chain),
    num: val(t.f, angle),
  };
}

function ugol(r: Rng): number | null {
  const x = r.int(11, 79);
  return [30, 45, 60].includes(x) ? null : x;
}

function koef(r: Rng): number {
  return r.int(2, 29);
}

const SMENA: Term[] = [
  { f: 'sin', base: 90, op: '+' },
  { f: 'cos', base: 90, op: '+' },
  { f: 'sin', base: 270, op: '-' },
  { f: 'sin', base: 270, op: '+' },
  { f: 'cos', base: 270, op: '-' },
  { f: 'cos', base: 270, op: '+' },
];

const TANG: Term[] = [
  { f: 'tg', base: 90, op: '+' },
  { f: 'tg', base: 270, op: '-' },
  { f: 'tg', base: 270, op: '+' },
  { f: 'ctg', base: 90, op: '+' },
  { f: 'ctg', base: 270, op: '-' },
  { f: 'tg', base: 180, op: '-' },
  { f: 'tg', base: 360, op: '-' },
];

const OTRIC: Term[] = [
  { f: 'sin', base: 180, op: '+', neg: true },
  { f: 'sin', base: 180, op: '-', neg: true },
  { f: 'cos', base: 180, op: '-', neg: true },
  { f: 'cos', base: 270, op: '+', neg: true },
  { f: 'sin', base: 90, op: '+', neg: true },
  { f: 'cos', base: 90, op: '+', neg: true },
  { f: 'sin', base: 270, op: '-', neg: true },
];

/** c · f(…) / g α: одно приведение и сокращение. */
function odno(r: Rng, terms: Term[], id: string) {
  const x = ugol(r);
  if (x === null) return null;
  const t = r.pick(terms);
  const c = koef(r);
  const p = privesti(t, x);
  const X = deg(x);
  const tex = `\\dfrac{${c}${p.tex}}{${TEX[p.g]}${X}}`;
  const ans = c * p.s;
  const razbor: Shag[] = [
    shag(p.chto, p.cepochka),
    shag(
      `Подставляем и сокращаем $${TEX[p.g]}${X}$ — он не равен нулю`,
      cep([
        `\\dfrac{${c} \\cdot \\left(${p.s < 0 ? '-' : ''}${TEX[p.g]}${X}\\right)}{${TEX[p.g]}${X}}`,
        d(ans),
      ]),
    ),
  ];
  return {
    uslovie: naydi(tex),
    otvet: ans,
    razbor,
    proverka: (c * p.num) / val(p.g, x),
    signature: `${x}:${t.f}${t.base}${t.op}${t.neg ? 'n' : ''}`,
    params: { x, c, form: `${id}:${t.f}${t.base}${t.op}` },
  };
}

export const P8T2: Prototype = {
  id: '8.T2',
  group: 'IV',
  nazvanie: 'Формулы приведения: знак и смена функции',
  podtipy: [
    /* 90° + α и 270° ± α: функция меняется, знак — по четверти. */
    podtip('smena', 'base', (r) => odno(r, SMENA, 'smena')),
    /* Тангенс и котангенс: tg(90° + α) · tg α, tg(180° − α) / tg α. */
    podtip('tg', 'advanced', (r) => {
      const x = ugol(r);
      if (x === null) return null;
      const t = r.pick(TANG);
      const c = koef(r);
      const p = privesti(t, x);
      const X = deg(x);
      if (p.g === t.f) {
        return odno(r, [t], 'tg');
      }
      /* Функция сменилась: умножаем на исходную функцию α, tg α · ctg α = 1. */
      const tex = `${c}${p.tex} \\cdot ${TEX[t.f]}${X}`;
      const ans = c * p.s;
      return {
        uslovie: naydi(tex),
        otvet: ans,
        razbor: [
          shag(p.chto, p.cepochka),
          shag(
            `Подставляем: $\\operatorname{tg}\\alpha \\cdot \\operatorname{ctg}\\alpha = 1$`,
            cep([
              `${c} \\cdot \\left(${p.s < 0 ? '-' : ''}${TEX[p.g]}${X}\\right) \\cdot ${TEX[t.f]}${X}`,
              `${p.s < 0 ? '-' : ''}${c} \\cdot 1`,
              d(ans),
            ]),
          ),
        ],
        proverka: c * p.num * val(t.f, x),
        signature: `${x}:${t.f}${t.base}${t.op}:pr`,
        params: { x, c, form: `tg:${t.f}${t.base}${t.op}` },
      };
    }),
    /* Отрицательный угол: сначала чётность, потом приведение. */
    podtip('otric', 'advanced', (r) => odno(r, OTRIC, 'otric')),
    /* Два приведения в числителе, в знаменателе — произведение. */
    podtip('dva', 'advanced', (r) => {
      const x = ugol(r);
      if (x === null) return null;
      const t1 = r.pick(SMENA);
      const t2 = r.pick([
        { f: 'sin', base: 180, op: '-' },
        { f: 'sin', base: 180, op: '+' },
        { f: 'cos', base: 180, op: '-' },
        { f: 'cos', base: 180, op: '+' },
        { f: 'sin', base: 360, op: '-' },
        ...SMENA,
      ] as Term[]);
      const c = koef(r);
      const p1 = privesti(t1, x);
      const p2 = privesti(t2, x);
      const X = deg(x);
      const den = p1.g === p2.g ? `${TEX[p1.g]}^2${X}` : `${TEX.sin}${X}${TEX.cos}${X}`;
      if (p1.tex === p2.tex) return null;
      const tex = `\\dfrac{${c}${p1.tex}${p2.tex}}{${den}}`;
      const s = p1.s * p2.s;
      const ans = c * s;
      const prod = p1.g === p2.g ? `${TEX[p1.g]}^2${X}` : `${TEX.sin}${X}${TEX.cos}${X}`;
      return {
        uslovie: naydi(tex),
        otvet: ans,
        razbor: [
          shag(`Первый множитель. ${p1.chto}`, p1.cepochka),
          shag(`Второй множитель. ${p2.chto}`, p2.cepochka),
          shag(
            `Подставляем: знаки перемножаются, получается ${s < 0 ? 'минус' : 'плюс'}. Сокращаем $${prod}$ — он не равен нулю`,
            cep([`\\dfrac{${s < 0 ? '-' : ''}${c}${prod}}{${den}}`, d(ans)]),
          ),
        ],
        proverka:
          (c * p1.num * p2.num) /
          (val('sin', x) ** (p1.g === 'sin' && p2.g === 'sin' ? 2 : p1.g === p2.g ? 0 : 1) *
            val('cos', x) ** (p1.g === 'cos' && p2.g === 'cos' ? 2 : p1.g === p2.g ? 0 : 1)),
        signature: `${x}:${p1.tex}:${p2.tex}`,
        params: { x, c, form: `dva:${t1.f}${t1.base}${t1.op}:${t2.f}${t2.base}${t2.op}` },
      };
    }),
    /* Сумма двух приведённых слагаемых над функцией α: (a·f₁ + b·f₂) / g α. */
    podtip('summa', 'base', (r) => {
      const x = ugol(r);
      if (x === null) return null;
      const g = r.pick(['sin', 'cos'] as const);
      const vse: Term[] = [
        ...SMENA,
        { f: 'sin', base: 180, op: '-' },
        { f: 'sin', base: 180, op: '+' },
        { f: 'cos', base: 180, op: '-' },
        { f: 'cos', base: 180, op: '+' },
        { f: 'sin', base: 360, op: '-' },
        { f: 'cos', base: 360, op: '-' },
      ];
      const k = vse.filter((t) => privesti(t, x).g === g);
      const t1 = r.pick(k);
      const t2 = r.pick(k);
      if (t1 === t2) return null;
      const a = r.int(2, 19);
      const b = r.int(2, 19);
      const p1 = privesti(t1, x);
      const p2 = privesti(t2, x);
      const X = deg(x);
      const G = `${TEX[g]}${X}`;
      const tex = `\\dfrac{${a}${p1.tex} + ${b}${p2.tex}}{${G}}`;
      const ans = a * p1.s + b * p2.s;
      if (ans === 0) return null;
      const sl = (k2: number, s: number): string => `${s < 0 ? '-' : '+'} ${k2}${G}`;
      const chisl = `${p1.s < 0 ? '-' : ''}${a}${G} ${sl(b, p2.s)}`;
      return {
        uslovie: naydi(tex),
        otvet: ans,
        razbor: [
          shag(`Первое слагаемое. ${p1.chto}`, p1.cepochka),
          shag(`Второе слагаемое. ${p2.chto}`, p2.cepochka),
          shag(
            `Подставляем, приводим подобные и сокращаем $${G}$ — он не равен нулю`,
            cep([`\\dfrac{${chisl}}{${G}}`, `\\dfrac{${d(ans)}${G}}{${G}}`, d(ans)]),
          ),
        ],
        proverka: (a * p1.num + b * p2.num) / val(g, x),
        signature: `${x}:${p1.tex}:${p2.tex}`,
        params: { x, a, b, form: `summa:${t1.f}${t1.base}${t1.op}:${t2.f}${t2.base}${t2.op}` },
      };
    }),
  ],
};
