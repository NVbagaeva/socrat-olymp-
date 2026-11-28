/**
 * Формулы двойного угла, которые надо сначала увидеть: 8.R2 и 8.S2.
 *
 * В 8.R и 8.S формула стоит в условии почти готовой. Здесь до неё
 * один-два шага: вынести минус, переставить множители, привести угол,
 * раскрыть квадрат, разложить разность квадратов. Отдельные прототипы,
 * а не новые подтипы 8.R и 8.S: подтип выбирается тем же seed, и новый
 * подтип пересобрал бы задачи по уже выданным кодам вариантов.
 */

import { nice, round9 } from '../numbers';
import type { Rng } from '../rng';
import { coefRoot, d, deg } from '../tex';
import type { Draft, Prototype, Shag } from '../types';
import { naydi, podtip, shag } from './common';
import {
  bezEdinicy,
  cep,
  drob,
  mnozhitel,
  podstavlyaemZnachenie,
  svodim,
  table,
  toRad,
  znachenie,
  type Tab,
} from './trig-preobr';

/** Углы, удвоение которых — табличный угол не на оси: 30°, 150°, 210°, … */
const X_ANGLES = [15, 75, 105, 165, 195, 255, 285, 345];

const S = (x: number): number => Math.sin(toRad(x));
const C = (x: number): number => Math.cos(toRad(x));

/** Угол, табличное значение f(2x) и коэффициент c·√r, при котором ответ конечный. */
interface Vybor {
  x: number;
  t: Tab;
  c: number;
  /** c·√r без единицы. */
  kk: string;
  /** c·√r · f(2x) — значение «коэффициент на функцию двойного угла». */
  val: number;
}

function vybor(r: Rng, f: 'sin' | 'cos', maxC: number): Vybor | null {
  const x = r.pick(X_ANGLES);
  const t = table(f, 2 * x);
  if (t === null || t.v === 0) {
    return null;
  }
  const c = r.int(1, maxC);
  const val = round9(c * t.v * t.r);
  if (!nice(val, 2)) {
    return null;
  }
  return { x, t, c, kk: bezEdinicy(coefRoot(c, t.r)), val };
}

/**
 * Хвост решения: удвоенный угол к острому и подстановка.
 * expr — выражение вида «-k·sin 2x», sign — знак перед k.
 */
function itog(f: 'sin' | 'cos', v: Vybor, sign: number, expr: string, ans: number): Shag[] {
  const z = znachenie(f, 2 * v.x, false);
  const minus = sign < 0 ? '-' : '';
  const podst =
    v.kk === '' ? `${minus}${mnozhitel(v.t)}` : `${minus}${v.kk} \\cdot ${mnozhitel(v.t)}`;
  const m = Math.round(1 / Math.abs(v.t.v));
  const s = sign * (v.t.v < 0 ? -1 : 1);
  return [
    ...svodim(z),
    shag(podstavlyaemZnachenie(z), cep([expr, podst, drob(s, [v.c, v.t.r], m), d(ans)])),
  ];
}

function kf(k: string): string {
  return k === '' ? '' : k;
}

/** Коэффициент множителем: «3 \cdot », единица не пишется. */
function umn(k: string): string {
  return k === '' ? '' : `${k} \\cdot `;
}

/* ── 8.R2 ─────────────────────────────────────────────────────── */

export const P8R2: Prototype = {
  id: '8.R2',
  group: 'IV',
  nazvanie: 'Синус двойного угла: увидеть формулу',
  podtipy: [
    /* Минус перед произведением или у угла: −2k·sin x·cos x, 2k·sin(−x)·cos x. */
    podtip('minus', 'base', (r) => {
      const v = vybor(r, 'sin', 15);
      if (v === null) return null;
      const k2 = coefRoot(2 * v.c, v.t.r);
      const form = r.pick(['pered', 'ugol'] as const);
      const x = deg(v.x);
      const ans = round9(-v.val);
      const tex = form === 'pered' ? `-${k2}\\sin${x}\\cos${x}` : `${k2}\\sin(-${x})\\cos${x}`;
      const first =
        form === 'pered'
          ? shag(
              `Минус оставляем впереди, а $${k2} = ${kf(v.kk) || '1'} \\cdot 2$: в произведении — синус двойного угла $2\\sin\\alpha\\cos\\alpha = \\sin 2\\alpha$. Угол удваивается: $2 \\cdot ${x} = ${deg(2 * v.x)}$`,
              cep([tex, `-${umn(v.kk)}2\\sin${x}\\cos${x}`, `-${v.kk}\\sin${deg(2 * v.x)}`]),
            )
          : shag(
              `Синус нечётный: $\\sin(-\\alpha) = -\\sin\\alpha$ — выносим минус вперёд. Дальше $${k2} = ${kf(v.kk) || '1'} \\cdot 2$, и в произведении синус двойного угла: $2\\sin\\alpha\\cos\\alpha = \\sin 2\\alpha$`,
              cep([
                tex,
                `-${k2}\\sin${x}\\cos${x}`,
                `-${umn(v.kk)}2\\sin${x}\\cos${x}`,
                `-${v.kk}\\sin${deg(2 * v.x)}`,
              ]),
            );
      return {
        uslovie: naydi(tex),
        otvet: ans,
        razbor: [first, ...itog('sin', v, -1, `-${v.kk}\\sin${deg(2 * v.x)}`, ans)],
        proverka:
          (form === 'pered' ? -1 : 1) *
          2 *
          v.c *
          Math.sqrt(v.t.r) *
          (form === 'pered' ? S(v.x) : S(-v.x)) *
          C(v.x),
        signature: `${v.x}:${form}:${v.c}`,
        params: { x: v.x, c: v.c, form },
      };
    }),
    /* Множители вразброс: cos x · 2k · sin x. */
    podtip('perest', 'base', (r) => {
      const v = vybor(r, 'sin', 15);
      if (v === null) return null;
      const k2 = coefRoot(2 * v.c, v.t.r);
      const x = deg(v.x);
      const form = r.pick(['cks', 'sck'] as const);
      const tex =
        form === 'cks'
          ? `\\cos${x} \\cdot ${k2} \\cdot \\sin${x}`
          : `\\sin${x} \\cdot \\cos${x} \\cdot ${k2}`;
      const ans = v.val;
      return {
        uslovie: naydi(tex),
        otvet: ans,
        razbor: [
          shag(
            `От перестановки множителей произведение не меняется: число — вперёд, синус перед косинусом. Выделяем двойку $${k2} = ${kf(v.kk) || '1'} \\cdot 2$ — получается синус двойного угла $2\\sin\\alpha\\cos\\alpha = \\sin 2\\alpha$`,
            cep([
              tex,
              `${k2}\\sin${x}\\cos${x}`,
              `${v.kk}${v.kk === '' ? '' : ' \\cdot '}2\\sin${x}\\cos${x}`,
              `${v.kk}\\sin${deg(2 * v.x)}`,
            ]),
          ),
          ...itog('sin', v, 1, `${v.kk}\\sin${deg(2 * v.x)}`, ans),
        ],
        proverka: 2 * v.c * Math.sqrt(v.t.r) * S(v.x) * C(v.x),
        signature: `${v.x}:${form}:${v.c}`,
        params: { x: v.x, c: v.c, form },
      };
    }),
    /* Второй множитель с другим углом: sin 15° · sin 75°, cos 15° · cos 105°. */
    podtip('privedenie', 'advanced', (r) => {
      const x = r.pick([15, 75]);
      const t = table('sin', 2 * x) as Tab;
      const c = r.int(1, 15);
      const v: Vybor = { x, t, c, kk: bezEdinicy(coefRoot(c, 1)), val: round9(c * t.v) };
      const vid = r.pick([
        { f1: 'sin', f2: 'sin', y: 90 - x, op: '-', sign: 1, base: 90 },
        { f1: 'sin', f2: 'sin', y: 90 + x, op: '+', sign: 1, base: 90 },
        { f1: 'cos', f2: 'cos', y: 90 + x, op: '+', sign: -1, base: 90 },
        { f1: 'cos', f2: 'sin', y: 180 - x, op: '-', sign: 1, base: 180 },
        { f1: 'sin', f2: 'cos', y: 180 + x, op: '+', sign: -1, base: 180 },
        { f1: 'sin', f2: 'cos', y: 180 - x, op: '-', sign: -1, base: 180 },
      ] as const);
      const k2 = coefRoot(2 * c, 1);
      const X = deg(x);
      const tex = `${k2}\\${vid.f1}${X} \\cdot \\${vid.f2}${deg(vid.y)}`;
      /* f2(base ± x) приводится к функции «в пару» к f1. */
      const para = vid.f1 === 'sin' ? 'cos' : 'sin';
      const formula = `\\${vid.f2}(${deg(vid.base)} ${vid.op} \\alpha) = ${vid.sign < 0 ? '-' : ''}\\${para}\\alpha`;
      const ans = round9(vid.sign * v.val);
      const minus = vid.sign < 0 ? '-' : '';
      const doubled = `${minus}${v.kk}\\sin${deg(2 * x)}`;
      return {
        uslovie: naydi(tex),
        otvet: ans,
        razbor: [
          shag(
            `Углы разные, но $${deg(vid.y)} = ${deg(vid.base)} ${vid.op} ${X}$. По формуле приведения $${formula}$ — второй множитель становится ${para === 'cos' ? 'косинусом' : 'синусом'} того же угла $${X}$`,
            cep([
              `\\${vid.f2}${deg(vid.y)}`,
              `\\${vid.f2}(${deg(vid.base)} ${vid.op} ${X})`,
              `${minus}\\${para}${X}`,
            ]),
          ),
          shag(
            `Подставляем и выделяем двойку: $${k2} = ${v.kk || '1'} \\cdot 2$ — это синус двойного угла $2\\sin\\alpha\\cos\\alpha = \\sin 2\\alpha$`,
            cep([
              tex,
              `${minus}${k2}\\sin${X}\\cos${X}`,
              `${minus}${v.kk}${v.kk === '' ? '' : ' \\cdot '}2\\sin${X}\\cos${X}`,
              doubled,
            ]),
          ),
          ...itog('sin', v, vid.sign, doubled, ans),
        ],
        proverka:
          2 * c * (vid.f1 === 'sin' ? S(x) : C(x)) * (vid.f2 === 'sin' ? S(vid.y) : C(vid.y)),
        signature: `${x}:${vid.f1}${vid.f2}${vid.y}:${c}`,
        params: { x, c, f: `${vid.f1}${vid.f2}`, y: vid.y },
      };
    }),
    /* Дробь: в знаменателе sin x·cos x, но один множитель — через приведение со знаком минус. */
    podtip('drob', 'advanced', (r) => {
      const x = r.int(11, 79);
      if ([30, 45, 60].includes(x)) return null;
      const c = r.int(2, 29);
      const X = deg(x);
      const vid = r.pick([
        {
          tex: `\\sin${deg(180 + x)}\\cos${X}`,
          tri: `\\sin(180^\\circ + ${X})`,
          f: 'sin',
          formula: '\\sin(180^\\circ + \\alpha) = -\\sin\\alpha',
          num: () => S(180 + x) * C(x),
        },
        {
          tex: `\\sin${deg(360 - x)}\\cos${X}`,
          tri: `\\sin(360^\\circ - ${X})`,
          f: 'sin',
          formula: '\\sin(360^\\circ - \\alpha) = -\\sin\\alpha',
          num: () => S(360 - x) * C(x),
        },
        {
          tex: `\\sin${X}\\cos${deg(180 - x)}`,
          tri: `\\cos(180^\\circ - ${X})`,
          f: 'cos',
          formula: '\\cos(180^\\circ - \\alpha) = -\\cos\\alpha',
          num: () => S(x) * C(180 - x),
        },
        {
          tex: `\\sin${X}\\cos${deg(180 + x)}`,
          tri: `\\cos(180^\\circ + ${X})`,
          f: 'cos',
          formula: '\\cos(180^\\circ + \\alpha) = -\\cos\\alpha',
          num: () => S(x) * C(180 + x),
        },
      ]);
      const tex = `\\dfrac{${c}\\sin${deg(2 * x)}}{${vid.tex}}`;
      const ans = -2 * c;
      return {
        uslovie: naydi(tex),
        otvet: ans,
        razbor: [
          shag(
            `Приводим множитель знаменателя к углу $${X}$: по формуле приведения $${vid.formula}$ — появляется минус`,
            cep([
              vid.tex,
              `${vid.f === 'sin' ? vid.tri : `\\sin${X}`}${vid.f === 'sin' ? `\\cos${X}` : vid.tri}`,
              `-\\sin${X}\\cos${X}`,
            ]),
          ),
          shag(
            `Числитель раскладываем по формуле синуса двойного угла: $\\sin 2\\alpha = 2\\sin\\alpha\\cos\\alpha$, ведь $${deg(2 * x)} = 2 \\cdot ${X}$`,
            cep([`${c}\\sin${deg(2 * x)}`, `${c} \\cdot 2\\sin${X}\\cos${X}`]),
          ),
          shag(
            `Сокращаем $\\sin${X}\\cos${X}$ — он не равен нулю, остаётся $${c} \\cdot 2$ с минусом`,
            cep([
              `\\dfrac{${c} \\cdot 2\\sin${X}\\cos${X}}{-\\sin${X}\\cos${X}}`,
              `-${c} \\cdot 2`,
              d(ans),
            ]),
          ),
        ],
        proverka: (c * S(2 * x)) / vid.num(),
        signature: `${x}:${vid.f}:${vid.tri}`,
        params: { x, c, form: vid.tri },
      };
    }),
    /* Квадрат суммы или разности: k(sin x ± cos x)² = k(1 ± sin 2x). */
    podtip('kvadrat', 'advanced', (r) => {
      const x = r.pick(X_ANGLES);
      const t = table('sin', 2 * x) as Tab;
      const c = r.int(1, 12);
      const plus = r.int(0, 1) === 0;
      const sgn = plus ? 1 : -1;
      const ans = round9(c * (1 + sgn * t.v));
      if (!nice(ans, 2)) return null;
      const X = deg(x);
      const op = plus ? '+' : '-';
      const kk = bezEdinicy(coefRoot(c, 1));
      const tex = `${kk}(\\sin${X} ${op} \\cos${X})^2`;
      const z = znachenie('sin', 2 * x, false);
      const vnutri = `1 ${op} ${mnozhitel(t)}`;
      const skob = round9(1 + sgn * t.v);
      return {
        uslovie: naydi(tex),
        otvet: ans,
        razbor: [
          shag(
            `Раскрываем квадрат ${plus ? 'суммы' : 'разности'}: $\\sin^2 + \\cos^2 = 1$, а удвоенное произведение — синус двойного угла $2\\sin\\alpha\\cos\\alpha = \\sin 2\\alpha$`,
            cep([
              tex,
              `${kk}\\left(\\sin^2${X} + \\cos^2${X} ${op} 2\\sin${X}\\cos${X}\\right)`,
              `${kk}\\left(1 ${op} \\sin${deg(2 * x)}\\right)`,
            ]),
          ),
          ...svodim(z),
          shag(
            podstavlyaemZnachenie(z),
            cep([
              `${kk}\\left(1 ${op} \\sin${deg(2 * x)}\\right)`,
              `${kk}${kk === '' ? '' : ' \\cdot '}\\left(${vnutri}\\right)`,
              ...(kk === '' ? [] : [`${kk} \\cdot ${d(skob)}`]),
              d(ans),
            ]),
          ),
        ],
        proverka: c * (S(x) + sgn * C(x)) ** 2,
        signature: `${x}:${op}:${c}`,
        params: { x, c, form: op },
      };
    }),
  ],
};

/* ── 8.S2 ─────────────────────────────────────────────────────── */

type Vid = {
  tex: (k: string, k2: string, X: string) => string;
  sign: number;
  num: (x: number) => number;
  first: (tex: string, k: string, k2: string, X: string, D: string) => Shag;
};

const MINUS_COS = (
  tex: string,
  k: string,
  _X: string,
  D: string,
  chto: string,
  mid: string[],
): Shag => shag(chto, cep([tex, ...mid, `-${k}\\cos${D}`]));

export const P8S2: Prototype = {
  id: '8.S2',
  group: 'IV',
  nazvanie: 'Косинус двойного угла: увидеть формулу',
  podtipy: [
    /* Обратный порядок: k(sin² − cos²), k·sin² − k·cos², −k·sin² + k·cos². */
    podtip('minus', 'base', (r) =>
      sostav(r, [
        {
          tex: (k, _k2, X) => `${k}(\\sin^2${X} - \\cos^2${X})`,
          sign: -1,
          num: (x) => S(x) ** 2 - C(x) ** 2,
          first: (tex, k, _k2, X, D) =>
            MINUS_COS(
              tex,
              k,
              X,
              D,
              `В скобках порядок обратный формуле $\\cos^2\\alpha - \\sin^2\\alpha = \\cos 2\\alpha$ — выносим минус, и в скобках косинус двойного угла. Угол удваивается: $2 \\cdot ${X} = ${D}$`,
              [`-${k}\\left(\\cos^2${X} - \\sin^2${X}\\right)`],
            ),
        },
        {
          tex: (k, _k2, X) => `${k}\\sin^2${X} - ${k}\\cos^2${X}`,
          sign: -1,
          num: (x) => S(x) ** 2 - C(x) ** 2,
          first: (tex, k, _k2, X, D) =>
            MINUS_COS(
              tex,
              k,
              X,
              D,
              `Выносим за скобки $-${k || '1'}$ — знаки в скобках меняются, и там косинус двойного угла $\\cos^2\\alpha - \\sin^2\\alpha = \\cos 2\\alpha$. Угол удваивается: $2 \\cdot ${X} = ${D}$`,
              [`-${k}\\left(\\cos^2${X} - \\sin^2${X}\\right)`],
            ),
        },
        {
          tex: (k, _k2, X) => `-${k}\\sin^2${X} + ${k}\\cos^2${X}`,
          sign: 1,
          num: (x) => C(x) ** 2 - S(x) ** 2,
          first: (tex, k, _k2, X, D) =>
            shag(
              `Меняем слагаемые местами — минус остаётся у квадрата синуса. Выносим $${k || '1'}$, в скобках косинус двойного угла $\\cos^2\\alpha - \\sin^2\\alpha = \\cos 2\\alpha$. Угол удваивается: $2 \\cdot ${X} = ${D}$`,
              cep([
                tex,
                `${k}\\cos^2${X} - ${k}\\sin^2${X}`,
                `${k}\\left(\\cos^2${X} - \\sin^2${X}\\right)`,
                `${k}\\cos${D}`,
              ]),
            ),
        },
      ]),
    ),
    /* Формулы понижения с обратным знаком: k − 2k·cos² x, 2k·sin² x − k. */
    podtip('minus-half', 'base', (r) =>
      sostav(r, [
        {
          tex: (k, k2, X) => `${k || '1'} - ${k2}\\cos^2${X}`,
          sign: -1,
          num: (x) => 1 - 2 * C(x) ** 2,
          first: (tex, k, k2, X, D) =>
            MINUS_COS(
              tex,
              k,
              X,
              D,
              `Это $2\\cos^2\\alpha - 1 = \\cos 2\\alpha$ с обратным знаком. Выносим $-${k || '1'}$${k === '' ? '' : ` (ведь $${k2} = 2 \\cdot ${k}$)`} — в скобках косинус двойного угла. Угол удваивается: $2 \\cdot ${X} = ${D}$`,
              [`-${k}\\left(2\\cos^2${X} - 1\\right)`],
            ),
        },
        {
          tex: (k, k2, X) => `${k2}\\sin^2${X} - ${k || '1'}`,
          sign: -1,
          num: (x) => 2 * S(x) ** 2 - 1,
          first: (tex, k, k2, X, D) =>
            MINUS_COS(
              tex,
              k,
              X,
              D,
              `Это $1 - 2\\sin^2\\alpha = \\cos 2\\alpha$ с обратным знаком. Выносим $-${k || '1'}$${k === '' ? '' : ` (ведь $${k2} = 2 \\cdot ${k}$)`} — в скобках косинус двойного угла. Угол удваивается: $2 \\cdot ${X} = ${D}$`,
              [`-${k}\\left(1 - 2\\sin^2${X}\\right)`],
            ),
        },
      ]),
    ),
    /* Разность квадратов в виде произведения. */
    podtip('razlozh', 'base', (r) =>
      sostav(r, [
        {
          tex: (k, _k2, X) => `${k}(\\cos${X} - \\sin${X})(\\cos${X} + \\sin${X})`,
          sign: 1,
          num: (x) => (C(x) - S(x)) * (C(x) + S(x)),
          first: (tex, k, _k2, X, D) =>
            shag(
              `Произведение разности на сумму — разность квадратов: $(a - b)(a + b) = a^2 - b^2$. Получается косинус двойного угла $\\cos^2\\alpha - \\sin^2\\alpha = \\cos 2\\alpha$, угол $2 \\cdot ${X} = ${D}$`,
              cep([tex, `${k}\\left(\\cos^2${X} - \\sin^2${X}\\right)`, `${k}\\cos${D}`]),
            ),
        },
        {
          tex: (k, _k2, X) => `${k}(\\sin${X} - \\cos${X})(\\sin${X} + \\cos${X})`,
          sign: -1,
          num: (x) => (S(x) - C(x)) * (S(x) + C(x)),
          first: (tex, k, _k2, X, D) =>
            MINUS_COS(
              tex,
              k,
              X,
              D,
              `Разность квадратов: $(a - b)(a + b) = a^2 - b^2$. Но первым стоит синус — выносим минус, чтобы получить $\\cos^2\\alpha - \\sin^2\\alpha = \\cos 2\\alpha$. Угол $2 \\cdot ${X} = ${D}$`,
              [
                `${k}\\left(\\sin^2${X} - \\cos^2${X}\\right)`,
                `-${k}\\left(\\cos^2${X} - \\sin^2${X}\\right)`,
              ],
            ),
        },
      ]),
    ),
    /* Четвёртые степени: cos⁴ − sin⁴ = (cos² − sin²)(cos² + sin²). */
    podtip('chetvyortaya', 'advanced', (r) =>
      sostav(r, [
        {
          tex: (k, _k2, X) => `${k}(\\cos^4${X} - \\sin^4${X})`,
          sign: 1,
          num: (x) => C(x) ** 4 - S(x) ** 4,
          first: (tex, k, _k2, X, D) =>
            shag(
              `Разность четвёртых степеней — разность квадратов: $a^4 - b^4 = (a^2 - b^2)(a^2 + b^2)$. Вторая скобка $\\cos^2 + \\sin^2 = 1$, первая — косинус двойного угла, угол $2 \\cdot ${X} = ${D}$`,
              cep([
                tex,
                `${k}\\left(\\cos^2${X} - \\sin^2${X}\\right)\\left(\\cos^2${X} + \\sin^2${X}\\right)`,
                `${k}\\left(\\cos^2${X} - \\sin^2${X}\\right) \\cdot 1`,
                `${k}\\cos${D}`,
              ]),
            ),
        },
        {
          tex: (k, _k2, X) => `${k}(\\sin^4${X} - \\cos^4${X})`,
          sign: -1,
          num: (x) => S(x) ** 4 - C(x) ** 4,
          first: (tex, k, _k2, X, D) =>
            MINUS_COS(
              tex,
              k,
              X,
              D,
              `Разность квадратов: $a^4 - b^4 = (a^2 - b^2)(a^2 + b^2)$, вторая скобка $\\sin^2 + \\cos^2 = 1$. В первой порядок обратный — выносим минус и получаем косинус двойного угла, угол $2 \\cdot ${X} = ${D}$`,
              [
                `${k}\\left(\\sin^2${X} - \\cos^2${X}\\right)\\left(\\sin^2${X} + \\cos^2${X}\\right)`,
                `${k}\\left(\\sin^2${X} - \\cos^2${X}\\right)`,
                `-${k}\\left(\\cos^2${X} - \\sin^2${X}\\right)`,
              ],
            ),
        },
      ]),
    ),
    /* Квадраты косинусов разных углов: cos² 75° − cos² 15°, cos 75° = sin 15°. */
    podtip('privedenie', 'advanced', (r) => {
      const v = vybor(r, 'cos', 12);
      if (v === null) return null;
      const x = v.x;
      const ys = [90 - x, 90 + x, 270 - x, 270 + x].filter((y) => y > 0 && y < 360 && y !== x);
      if (ys.length === 0) return null;
      const y = r.pick(ys);
      const order = r.pick(['xy', 'yx'] as const);
      const X = deg(x);
      const Y = deg(y);
      const D = deg(2 * x);
      const k = v.kk;
      const tex =
        order === 'xy' ? `${k}(\\cos^2${X} - \\cos^2${Y})` : `${k}(\\cos^2${Y} - \\cos^2${X})`;
      const sign = order === 'xy' ? 1 : -1;
      const ans = round9(sign * v.val);
      const base = y < 180 ? 90 : 270;
      const op = y > base ? '+' : '-';
      const svod =
        order === 'xy'
          ? [`${k}\\left(\\cos^2${X} - \\sin^2${X}\\right)`, `${k}\\cos${D}`]
          : [
              `${k}\\left(\\sin^2${X} - \\cos^2${X}\\right)`,
              `-${k}\\left(\\cos^2${X} - \\sin^2${X}\\right)`,
              `-${k}\\cos${D}`,
            ];
      return {
        uslovie: naydi(tex),
        otvet: ans,
        razbor: [
          shag(
            `Углы разные, но $${Y} = ${deg(base)} ${op} ${X}$. По формуле приведения $\\cos(${deg(base)} ${op} \\alpha) = \\pm\\sin\\alpha$, а в квадрате знак пропадает: $\\cos^2${Y} = \\sin^2${X}$`,
            cep([`\\cos^2${Y}`, `\\cos^2(${deg(base)} ${op} ${X})`, `\\sin^2${X}`]),
          ),
          shag(
            order === 'xy'
              ? `Получилась формула $\\cos^2\\alpha - \\sin^2\\alpha = \\cos 2\\alpha$, угол $2 \\cdot ${X} = ${D}$`
              : `Порядок обратный формуле $\\cos^2\\alpha - \\sin^2\\alpha = \\cos 2\\alpha$ — выносим минус. Угол $2 \\cdot ${X} = ${D}$`,
            cep([tex, ...svod]),
          ),
          ...itog('cos', v, sign, svod[svod.length - 1] as string, ans),
        ],
        proverka: c2(v) * sign * (C(x) ** 2 - C(y) ** 2),
        signature: `${x}:${y}:${order}:${v.c}`,
        params: { x, y, c: v.c, form: order },
      };
    }),
    /* Дробь: в знаменателе cos(180° ± 2x) или cos(360° − 2x). */
    podtip('drob', 'advanced', (r) => {
      const x = r.int(11, 79);
      if ([30, 45, 60].includes(x)) return null;
      const c = r.int(2, 29);
      const X = deg(x);
      const D = deg(2 * x);
      const obr = r.int(0, 1) === 1;
      const vid = r.pick([
        {
          y: 180 - 2 * x,
          sign: -1,
          tri: `180^\\circ - ${D}`,
          formula: '\\cos(180^\\circ - \\alpha) = -\\cos\\alpha',
        },
        {
          y: 180 + 2 * x,
          sign: -1,
          tri: `180^\\circ + ${D}`,
          formula: '\\cos(180^\\circ + \\alpha) = -\\cos\\alpha',
        },
        {
          y: 360 - 2 * x,
          sign: 1,
          tri: `360^\\circ - ${D}`,
          formula: '\\cos(360^\\circ - \\alpha) = \\cos\\alpha',
        },
      ]);
      if (!obr && vid.sign > 0) return null;
      const chisl = obr ? `\\sin^2${X} - \\cos^2${X}` : `\\cos^2${X} - \\sin^2${X}`;
      const tex = `\\dfrac{${c}(${chisl})}{\\cos${deg(vid.y)}}`;
      const top = obr ? -1 : 1;
      const ans = top * vid.sign * c;
      const zn = vid.sign < 0 ? `-\\cos${D}` : `\\cos${D}`;
      const ch = obr ? `-\\cos${D}` : `\\cos${D}`;
      return {
        uslovie: naydi(tex),
        otvet: ans,
        razbor: [
          shag(
            obr
              ? `В числителе порядок обратный формуле $\\cos^2\\alpha - \\sin^2\\alpha = \\cos 2\\alpha$ — выносим минус. Угол $2 \\cdot ${X} = ${D}$`
              : `В числителе косинус двойного угла: $\\cos^2\\alpha - \\sin^2\\alpha = \\cos 2\\alpha$, угол $2 \\cdot ${X} = ${D}$`,
            cep([chisl, ...(obr ? [`-\\left(\\cos^2${X} - \\sin^2${X}\\right)`] : []), ch]),
          ),
          shag(
            `Знаменатель приводим к углу $${D}$: $${vid.formula}$`,
            cep([`\\cos${deg(vid.y)}`, `\\cos(${vid.tri})`, zn]),
          ),
          shag(
            `Сокращаем $\\cos${D}$ — он не равен нулю`,
            cep([`\\dfrac{${c} \\cdot \\left(${ch}\\right)}{${zn}}`, d(ans)]),
          ),
        ],
        proverka: (c * (obr ? S(x) ** 2 - C(x) ** 2 : C(x) ** 2 - S(x) ** 2)) / C(vid.y),
        signature: `${x}:${vid.y}:${obr ? 'obr' : 'pr'}`,
        params: { x, c, y: vid.y, form: obr ? 'obr' : 'pr' },
      };
    }),
  ],
};

function c2(v: Vybor): number {
  return v.c * Math.sqrt(v.t.r);
}

/** Задача 8.S2 из набора видов: угол, коэффициент, первый шаг и подстановка. */
function sostav(r: Rng, vidy: Vid[]): Draft | null {
  const v = vybor(r, 'cos', 12);
  if (v === null) return null;
  const i = r.int(0, vidy.length - 1);
  const vid = vidy[i] as Vid;
  const X = deg(v.x);
  const D = deg(2 * v.x);
  const k2 = coefRoot(2 * v.c, v.t.r);
  const tex = vid.tex(v.kk, k2, X);
  const ans = round9(vid.sign * v.val);
  const expr = `${vid.sign < 0 ? '-' : ''}${v.kk}\\cos${D}`;
  return {
    uslovie: naydi(tex),
    otvet: ans,
    razbor: [vid.first(tex, v.kk, k2, X, D), ...itog('cos', v, vid.sign, expr, ans)],
    proverka: c2(v) * vid.num(v.x),
    signature: `${v.x}:${i}:${v.c}`,
    params: { x: v.x, c: v.c, form: i },
  };
}
