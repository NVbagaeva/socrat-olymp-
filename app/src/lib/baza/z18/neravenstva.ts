/**
 * База, «Числа и неравенства», часть II — неравенства и их решения.
 *
 * Четыре неравенства (или функции — для областей определения) и четыре
 * решения; решения записаны промежутками, словами («x < 1 или x > 2»)
 * или нарисованы на прямых. Семейства — как в открытом банке:
 * произведения и дроби с (x − a)(x − b), квадратные трёхчлены,
 * показательные, логарифмические, смешанные и области определения.
 *
 * Решение каждого неравенства строится по формулам (solve), а proverka
 * не знает формул: подставляет в неравенство пробные точки — концы
 * промежутков, точки рядом с ними и середины — и сравнивает, где оно
 * верно, с каждым вариантом ответа. Перебор 24 соответствий должен дать
 * ровно одно.
 */

import { etap, otvetStroka, podobrat, vopros } from '../kirpichi';
import type { Params, Prototip, Resheno } from '../types';
import {
  BUKVY_RU,
  at,
  celye,
  chislo,
  edinstvennoe,
  sBukvoy,
  sdvigNomera,
  tablicaHtml,
  vseSootvetstviya,
} from './obshchee';
import { resheniyaNaPryamyh, type Konec, type Promezhutok } from './pryamaya';

type Rng = Parameters<Prototip['generate']>[0];

/* ── Решение: концы и промежутки ───────────────────────────────── */

interface KonecT extends Konec {
  tex: string;
}

interface PromT extends Promezhutok {
  ot: KonecT | null;
  do: KonecT | null;
}

type Reshenie = PromT[];

/** Конец-целое. */
const K = (x: number, vhodit: boolean): KonecT => ({
  x,
  vhodit,
  tex: String(x),
  podpis: String(x).replace('-', '−'),
});

/** Конец-дробь 1/d (d > 0): TeX дробью, подпись — десятичной, если она конечна. */
function Kdrob(d: number, vhodit: boolean): KonecT {
  const konechna = [2, 4, 5, 8, 10, 16, 20, 25, 100].includes(d);
  return {
    x: 1 / d,
    vhodit,
    tex: `\\dfrac{1}{${d}}`,
    podpis: konechna ? String(1 / d).replace('.', ',') : `1/${d}`,
  };
}

const prom = (ot: KonecT | null, d: KonecT | null): PromT => ({ ot, do: d });

function promTex(r: Reshenie): string {
  if (r.length === 0) return '\\varnothing';
  return r
    .map((p) => {
      const l = p.ot === null ? '(-\\infty' : `${p.ot.vhodit ? '[' : '('}${p.ot.tex}`;
      const h = p.do === null ? '+\\infty)' : `${p.do.tex}${p.do.vhodit ? ']' : ')'}`;
      return `${l};\\ ${h}`;
    })
    .join(' \\cup ');
}

function slovaTex(r: Reshenie): string {
  return r
    .map((p) => {
      if (p.ot === null && p.do === null) return 'x \\text{ — любое число}';
      if (p.ot === null && p.do !== null) return `x ${p.do.vhodit ? '\\le' : '<'} ${p.do.tex}`;
      if (p.do === null && p.ot !== null) return `x ${p.ot.vhodit ? '\\ge' : '>'} ${p.ot.tex}`;
      const ot = p.ot as KonecT;
      const d = p.do as KonecT;
      return `${ot.tex} ${ot.vhodit ? '\\le' : '<'} x ${d.vhodit ? '\\le' : '<'} ${d.tex}`;
    })
    .join(' \\text{ или } ');
}

const vResheniiTochka = (x: number, r: Reshenie): boolean =>
  r.some((p) => {
    const l = p.ot === null || (p.ot.vhodit ? x >= p.ot.x - 1e-12 : x > p.ot.x + 1e-12);
    const h = p.do === null || (p.do.vhodit ? x <= p.do.x + 1e-12 : x < p.do.x - 1e-12);
    return l && h;
  });

/* ── Неравенство ───────────────────────────────────────────────── */

interface Nerav {
  tex: string;
  /** Верно ли неравенство при данном x (вне области определения — нет). */
  verno: (x: number) => boolean;
  reshenie: Reshenie;
  /** Как решать — строка разбора. */
  kak: string;
}

const EPS = 1e-9;
type Znak = '<' | '>' | '\\le' | '\\ge';
const sravnit = (l: number, z: Znak, r: number): boolean =>
  Number.isFinite(l) &&
  (z === '<' ? l < r - EPS : z === '>' ? l > r + EPS : z === '\\le' ? l <= r + EPS : l >= r - EPS);

const lin = (a: number): string => (a === 0 ? 'x' : a > 0 ? `x - ${a}` : `x + ${-a}`);
const skob = (a: number): string => (a === 0 ? 'x' : `(${lin(a)})`);
const kvadrat = (a: number): string => (a === 0 ? 'x^2' : `(${lin(a)})^2`);

/* ── Семейство 1: произведения и дроби, a < b ──────────────────── */

function semya1(a: number, b: number): Nerav[] {
  const A = (v: boolean) => K(a, v);
  const B = (v: boolean) => K(b, v);
  const proizv = (x: number) => (x - a) * (x - b);
  const drob = (x: number) => (x === b ? NaN : (x - a) / (x - b));
  const drob2 = (x: number) => (x === a ? NaN : (x - b) / (x - a));
  const intervaly = `Метод интервалов: нули $${a}$ и $${b}$, на промежутках знаки чередуются.`;
  const kv = (c: number) =>
    `Множитель $${kvadrat(c)}$ не бывает отрицательным и обращается в ноль при $x = ${c}$: знак задаёт второй множитель, а точку $${c}$ проверяем отдельно.`;
  return [
    {
      tex: `${skob(a)}${skob(b)} < 0`,
      verno: (x) => sravnit(proizv(x), '<', 0),
      reshenie: [prom(A(false), B(false))],
      kak: `${intervaly} Произведение отрицательно между нулями.`,
    },
    {
      tex: `${skob(a)}${skob(b)} > 0`,
      verno: (x) => sravnit(proizv(x), '>', 0),
      reshenie: [prom(null, A(false)), prom(B(false), null)],
      kak: `${intervaly} Произведение положительно снаружи от нулей.`,
    },
    {
      tex: `\\dfrac{${lin(a)}}{${lin(b)}} < 0`,
      verno: (x) => sravnit(drob(x), '<', 0),
      reshenie: [prom(A(false), B(false))],
      kak: `${intervaly} Дробь отрицательна между нулями; $x \\ne ${b}$.`,
    },
    {
      tex: `\\dfrac{${lin(a)}}{${lin(b)}} > 0`,
      verno: (x) => sravnit(drob(x), '>', 0),
      reshenie: [prom(null, A(false)), prom(B(false), null)],
      kak: `${intervaly} Дробь положительна снаружи от нулей.`,
    },
    {
      tex: `\\dfrac{${lin(b)}}{${lin(a)}} > 0`,
      verno: (x) => sravnit(drob2(x), '>', 0),
      reshenie: [prom(null, A(false)), prom(B(false), null)],
      kak: `${intervaly} Дробь положительна снаружи от нулей.`,
    },
    {
      tex: `${kvadrat(a)}${skob(b)} < 0`,
      verno: (x) => sravnit((x - a) ** 2 * (x - b), '<', 0),
      reshenie: [prom(null, A(false)), prom(A(false), B(false))],
      kak: `${kv(a)} Нужно $${lin(b)} < 0$ и $x \\ne ${a}$.`,
    },
    {
      tex: `${kvadrat(a)}${skob(b)} > 0`,
      verno: (x) => sravnit((x - a) ** 2 * (x - b), '>', 0),
      reshenie: [prom(B(false), null)],
      kak: `${kv(a)} Нужно $${lin(b)} > 0$.`,
    },
    {
      tex: `${kvadrat(b)}${skob(a)} < 0`,
      verno: (x) => sravnit((x - b) ** 2 * (x - a), '<', 0),
      reshenie: [prom(null, A(false))],
      kak: `${kv(b)} Нужно $${lin(a)} < 0$.`,
    },
    {
      tex: `${kvadrat(b)}${skob(a)} > 0`,
      verno: (x) => sravnit((x - b) ** 2 * (x - a), '>', 0),
      reshenie: [prom(A(false), B(false)), prom(B(false), null)],
      kak: `${kv(b)} Нужно $${lin(a)} > 0$ и $x \\ne ${b}$.`,
    },
    {
      tex: `\\dfrac{${kvadrat(b)}}{${lin(a)}} > 0`,
      verno: (x) => sravnit(x === a ? NaN : (x - b) ** 2 / (x - a), '>', 0),
      reshenie: [prom(A(false), B(false)), prom(B(false), null)],
      kak: `${kv(b)} Нужно $${lin(a)} > 0$ и $x \\ne ${b}$.`,
    },
    {
      tex: `\\dfrac{${kvadrat(a)}}{${lin(b)}} < 0`,
      verno: (x) => sravnit(x === b ? NaN : (x - a) ** 2 / (x - b), '<', 0),
      reshenie: [prom(null, A(false)), prom(A(false), B(false))],
      kak: `${kv(a)} Нужно $${lin(b)} < 0$ и $x \\ne ${a}$.`,
    },
  ];
}

/* ── Семейство 2: нестрогие с нулём, a > 0 ─────────────────────── */

function semya2(a: number): Nerav[] {
  const Z = (v: boolean) => K(0, v);
  const P = (v: boolean) => K(a, v);
  const M = (v: boolean) => K(-a, v);
  const nuli = (c: number) =>
    `Метод интервалов: нули $0$ и $${c}$. Неравенство нестрогое — нули числителя входят в ответ, нуль знаменателя — никогда.`;
  return [
    {
      tex: `x(${lin(a)}) \\le 0`,
      verno: (x) => sravnit(x * (x - a), '\\le', 0),
      reshenie: [prom(Z(true), P(true))],
      kak: `${nuli(a)} Произведение $\\le 0$ между нулями, концы входят.`,
    },
    {
      tex: `x(${lin(-a)}) \\le 0`,
      verno: (x) => sravnit(x * (x + a), '\\le', 0),
      reshenie: [prom(M(true), Z(true))],
      kak: `${nuli(-a)} Произведение $\\le 0$ между нулями, концы входят.`,
    },
    {
      tex: `\\dfrac{x}{${lin(a)}} \\le 0`,
      verno: (x) => sravnit(x === a ? NaN : x / (x - a), '\\le', 0),
      reshenie: [prom(Z(true), P(false))],
      kak: `${nuli(a)} Дробь $\\le 0$ между нулями; $x = ${a}$ не входит.`,
    },
    {
      tex: `\\dfrac{x}{${lin(-a)}} \\le 0`,
      verno: (x) => sravnit(x === -a ? NaN : x / (x + a), '\\le', 0),
      reshenie: [prom(M(false), Z(true))],
      kak: `${nuli(-a)} Дробь $\\le 0$ между нулями; $x = ${-a}$ не входит.`,
    },
    {
      tex: `x(${lin(a)}) \\ge 0`,
      verno: (x) => sravnit(x * (x - a), '\\ge', 0),
      reshenie: [prom(null, Z(true)), prom(P(true), null)],
      kak: `${nuli(a)} Произведение $\\ge 0$ снаружи от нулей, концы входят.`,
    },
    {
      tex: `\\dfrac{x}{${lin(a)}} \\ge 0`,
      verno: (x) => sravnit(x === a ? NaN : x / (x - a), '\\ge', 0),
      reshenie: [prom(null, Z(true)), prom(P(false), null)],
      kak: `${nuli(a)} Дробь $\\ge 0$ снаружи от нулей; $x = ${a}$ не входит.`,
    },
    {
      tex: `x(${lin(-a)}) \\ge 0`,
      verno: (x) => sravnit(x * (x + a), '\\ge', 0),
      reshenie: [prom(null, M(true)), prom(Z(true), null)],
      kak: `${nuli(-a)} Произведение $\\ge 0$ снаружи от нулей, концы входят.`,
    },
    {
      tex: `\\dfrac{x}{${lin(-a)}} \\ge 0`,
      verno: (x) => sravnit(x === -a ? NaN : x / (x + a), '\\ge', 0),
      reshenie: [prom(null, M(false)), prom(Z(true), null)],
      kak: `${nuli(-a)} Дробь $\\ge 0$ снаружи от нулей; $x = ${-a}$ не входит.`,
    },
  ];
}

/* ── Семейство 3: квадратные трёхчлены ─────────────────────────── */

/** Пары (p, q), у которых оба трёхчлена x² ± px ± q имеют целые корни. */
const PARY_PQ: readonly (readonly [number, number])[] = (() => {
  const out: [number, number][] = [];
  for (let p = 2; p <= 15; p += 1)
    for (let q = 2; q <= 60; q += 1) {
      const d1 = p * p - 4 * q;
      const d2 = p * p + 4 * q;
      if (d1 > 0 && Number.isInteger(Math.sqrt(d1)) && Number.isInteger(Math.sqrt(d2)))
        out.push([p, q]);
    }
  return out;
})();

function trehchlenTex(bk: number, ck: number): string {
  const s = (k: number, chlen: string) => (k > 0 ? ` + ${k}${chlen}` : ` - ${-k}${chlen}`);
  return `x^2${s(bk, 'x')}${s(ck, '')}`;
}

function semya3(p: number, q: number, znaki: readonly Znak[]): Nerav[] {
  const koef: [number, number][] = [
    [-p, q],
    [-p, -q],
    [p, q],
    [p, -q],
  ];
  return koef.map(([bk, ck], i) => {
    const d = Math.sqrt(bk * bk - 4 * ck);
    const r1 = (-bk - d) / 2;
    const r2 = (-bk + d) / 2;
    const z = at(znaki, i);
    const vhodit = z === '\\le' || z === '\\ge';
    const vnutri = z === '<' || z === '\\le';
    return {
      tex: `${trehchlenTex(bk, ck)} ${z} 0`,
      verno: (x: number) => sravnit(x * x + bk * x + ck, z, 0),
      reshenie: vnutri
        ? [prom(K(r1, vhodit), K(r2, vhodit))]
        : [prom(null, K(r1, vhodit)), prom(K(r2, vhodit), null)],
      kak: `Корни трёхчлена: $${r1}$ и $${r2}$ (сумма $${-bk}$, произведение $${ck}$). Ветви параболы направлены вверх: ${vnutri ? 'трёхчлен отрицателен между корнями' : 'трёхчлен положителен снаружи от корней'}${vhodit ? ', корни входят' : ''}.`,
    };
  });
}

/* ── Семейство 4: показательные ────────────────────────────────── */

/** Степень b^k в TeX: целое или дробь 1/b^|k|. */
function stepenTex(b: number, k: number): string {
  if (k >= 0) return String(b ** k);
  const zn = b ** -k;
  if (b === 2 || b === 5 || b === 10) return String(1 / zn).replace('.', '{,}');
  return `\\dfrac{1}{${zn}}`;
}

function obratnoeTex(b: number): string {
  if (b === 2) return '0{,}5';
  if (b === 5) return '0{,}2';
  if (b === 10) return '0{,}1';
  return `\\left(\\dfrac{1}{${b}}\\right)`;
}

const OBRATNYY: Record<Znak, Znak> = { '<': '>', '>': '<', '\\le': '\\ge', '\\ge': '\\le' };

/** Решение «x z t» одним промежутком. */
function luch(z: Znak, t: KonecT): Reshenie {
  return z === '<' || z === '\\le' ? [prom(null, t)] : [prom(t, null)];
}

const ZNAKI: readonly Znak[] = ['<', '>', '\\le', '\\ge'];
const vhoditZ = (z: Znak): boolean => z === '\\le' || z === '\\ge';

function pokazatelnoe(b: number, obratnoe: boolean, z: Znak, k: number): Nerav {
  const osn = obratnoe ? obratnoeTex(b) : String(b);
  const zr = obratnoe ? OBRATNYY[z] : z;
  const t = obratnoe ? -k : k;
  const c = stepenTex(b, k);
  return {
    tex: `${osn}^x ${z} ${c}`,
    verno: (x) => sravnit((obratnoe ? 1 / b : b) ** x, z, b ** k),
    reshenie: luch(zr, K(t, vhoditZ(z))),
    kak: obratnoe
      ? `$${c} = ${osn}^{${t}}$. Основание меньше $1$ — функция убывает, знак неравенства меняется: $x ${zr} ${t}$.`
      : `$${c} = ${b}^{${k}}$. Основание больше $1$ — знак неравенства сохраняется: $x ${z} ${k}$.`,
  };
}

/* ── Семейство 5: логарифмические ──────────────────────────────── */

function logarifmicheskoe(b: number, z: Znak, k: number): Nerav {
  const vh = vhoditZ(z);
  const t = k >= 0 ? K(b ** k, vh) : Kdrob(b ** -k, vh);
  const reshenie: Reshenie = z === '<' || z === '\\le' ? [prom(K(0, false), t)] : [prom(t, null)];
  return {
    tex: `\\log_{${b}} x ${z} ${k}`,
    verno: (x) => x > 0 && sravnit(Math.log(x) / Math.log(b), z, k),
    reshenie,
    kak: `$${k} = \\log_{${b}} ${t.tex}$. Основание больше $1$ — знак сохраняется: $x ${z} ${t.tex}$${z === '<' || z === '\\le' ? ', и ещё $x > 0$' : ''}.`,
  };
}

/* ── Семейство 6: смешанные ────────────────────────────────────── */

function smeshannye(a: number, b: number, c: number, nabor: number): Nerav[] {
  const sdv = a - 1;
  const logTex = sdv === 0 ? `\\log_{${c}} x` : `\\log_{${c}} (${lin(sdv)})`;
  const logV = (x: number) => (x - sdv > 0 ? Math.log(x - sdv) / Math.log(c) : NaN);
  const drobProizv = (x: number) => ((x - a) * (x - b) === 0 ? NaN : 1 / ((x - a) * (x - b)));
  const drob = (x: number) => (x === b ? NaN : (x - a) / (x - b));
  if (nabor === 0)
    return [
      {
        tex: `\\dfrac{1}{${skob(a)}${skob(b)}} > 0`,
        verno: (x) => sravnit(drobProizv(x), '>', 0),
        reshenie: [prom(null, K(a, false)), prom(K(b, false), null)],
        kak: `Числитель положителен — нужно $${skob(a)}${skob(b)} > 0$: снаружи от нулей $${a}$ и $${b}$.`,
      },
      {
        tex: `\\dfrac{${lin(a)}}{${lin(b)}} < 0`,
        verno: (x) => sravnit(drob(x), '<', 0),
        reshenie: [prom(K(a, false), K(b, false))],
        kak: `Метод интервалов: дробь отрицательна между нулями $${a}$ и $${b}$.`,
      },
      {
        tex: `${c}^{${b + 1} - x} > ${c}`,
        verno: (x) => sravnit(c ** (b + 1 - x), '>', c),
        reshenie: [prom(null, K(b, false))],
        kak: `$${c} = ${c}^1$, основание больше $1$: $${b + 1} - x > 1$, то есть $x < ${b}$.`,
      },
      {
        tex: `${logTex} > 0`,
        verno: (x) => sravnit(logV(x), '>', 0),
        reshenie: [prom(K(a, false), null)],
        kak: `$0 = \\log_{${c}} 1$: $${lin(sdv)} > 1$, то есть $x > ${a}$.`,
      },
    ];
  return [
    {
      tex: `\\dfrac{1}{${skob(a)}${skob(b)}} < 0`,
      verno: (x) => sravnit(drobProizv(x), '<', 0),
      reshenie: [prom(K(a, false), K(b, false))],
      kak: `Числитель положителен — нужно $${skob(a)}${skob(b)} < 0$: между нулями $${a}$ и $${b}$.`,
    },
    {
      tex: `\\dfrac{${lin(a)}}{${lin(b)}} > 0`,
      verno: (x) => sravnit(drob(x), '>', 0),
      reshenie: [prom(null, K(a, false)), prom(K(b, false), null)],
      kak: `Метод интервалов: дробь положительна снаружи от нулей $${a}$ и $${b}$.`,
    },
    {
      tex: `${c}^{${lin(b)}} \\ge 1`,
      verno: (x) => sravnit(c ** (x - b), '\\ge', 1),
      reshenie: [prom(K(b, true), null)],
      kak: `$1 = ${c}^0$, основание больше $1$: $${lin(b)} \\ge 0$, то есть $x \\ge ${b}$.`,
    },
    {
      tex: `${logTex} \\le 0`,
      verno: (x) => sravnit(logV(x), '\\le', 0),
      reshenie: [prom(K(sdv, false), K(a, true))],
      kak: `$0 = \\log_{${c}} 1$: $0 < ${lin(sdv)} \\le 1$, то есть $${sdv} < x \\le ${a}$.`,
    },
  ];
}

/* ── Семейство 7: области определения ──────────────────────────── */

function oblasti(a: number, c: number): Nerav[] {
  const plus = c === 0 ? '' : ` + ${c}`;
  const kor = (v: number) => (v >= -EPS ? 0 : NaN);
  return [
    {
      tex: `f(x) = \\sqrt{${lin(a)}}${plus}`,
      verno: (x) => Number.isFinite(kor(x - a)),
      reshenie: [prom(K(a, true), null)],
      kak: `Под корнем неотрицательное число: $${lin(a)} \\ge 0$, $x \\ge ${a}$.`,
    },
    {
      tex: `f(x) = \\sqrt{${a} - x}${plus}`,
      verno: (x) => Number.isFinite(kor(a - x)),
      reshenie: [prom(null, K(a, true))],
      kak: `Под корнем неотрицательное число: $${a} - x \\ge 0$, $x \\le ${a}$.`,
    },
    {
      tex: `f(x) = \\sqrt{${lin(-a)}}${plus}`,
      verno: (x) => Number.isFinite(kor(x + a)),
      reshenie: [prom(K(-a, true), null)],
      kak: `Под корнем неотрицательное число: $${lin(-a)} \\ge 0$, $x \\ge ${-a}$.`,
    },
    {
      tex: `f(x) = \\sqrt{x}${plus === '' ? ` + ${a}` : plus}`,
      verno: (x) => Number.isFinite(kor(x)),
      reshenie: [prom(K(0, true), null)],
      kak: 'Под корнем неотрицательное число: $x \\ge 0$; слагаемое вне корня на область определения не влияет.',
    },
    {
      tex: `f(x) = \\dfrac{1}{\\sqrt{${lin(a)}}}`,
      verno: (x) => x - a > EPS,
      reshenie: [prom(K(a, false), null)],
      kak: `Корень в знаменателе: $${lin(a)} > 0$, $x > ${a}$ — строго, на ноль делить нельзя.`,
    },
    {
      tex: `f(x) = \\sqrt{-x}${plus}`,
      verno: (x) => Number.isFinite(kor(-x)),
      reshenie: [prom(null, K(0, true))],
      kak: 'Под корнем неотрицательное число: $-x \\ge 0$, $x \\le 0$.',
    },
  ];
}

/* ── Сборка набора по параметрам ───────────────────────────────── */

type Semya = 'drobi' | 'nul' | 'kvadrat' | 'pokaz' | 'log' | 'smesh' | 'oblasti';

function nabor(p: Params, semya: Semya): Nerav[] {
  const vybor = (vse: Nerav[]) => celye(p, 'f').map((i) => at(vse, i));
  switch (semya) {
    case 'drobi':
      return vybor(semya1(chislo(p, 'a'), chislo(p, 'b')));
    case 'nul':
      return vybor(semya2(chislo(p, 'a')));
    case 'kvadrat': {
      const [pp, qq] = at(PARY_PQ, chislo(p, 'pq'));
      const znaki = celye(p, 'z').map((i) => at(ZNAKI, i));
      return vybor(semya3(pp, qq, znaki));
    }
    case 'pokaz': {
      const b = chislo(p, 'b');
      const f = celye(p, 'f');
      return [0, 1, 2, 3].map((i) =>
        pokazatelnoe(b, at(f, 3 * i) === 1, at(ZNAKI, at(f, 3 * i + 1)), at(f, 3 * i + 2)),
      );
    }
    case 'log': {
      const b = chislo(p, 'b');
      const f = celye(p, 'f');
      return [0, 1, 2, 3].map((i) =>
        logarifmicheskoe(b, at(ZNAKI, at(f, 2 * i)), at(f, 2 * i + 1)),
      );
    }
    case 'smesh':
      return vybor(smeshannye(chislo(p, 'a'), chislo(p, 'b'), chislo(p, 'c'), chislo(p, 'n')));
    case 'oblasti':
      return vybor(oblasti(chislo(p, 'a'), chislo(p, 'c')));
  }
}

/** Решения в столбце ответов: перестановка r решений неравенств А–Г. */
function stolbec(p: Params, semya: Semya): Reshenie[] {
  const n = nabor(p, semya);
  return celye(p, 'r').map((i) => at(n, i).reshenie);
}

/* ── Генерация ─────────────────────────────────────────────────── */

function sgenerirovat(rng: Rng, semya: Semya): Params {
  return podobrat(
    () => {
      const p: Params = {
        r: rng.sample([0, 1, 2, 3], 4),
        v: rng.int(0, semya === 'oblasti' ? 1 : 2),
      };
      switch (semya) {
        case 'drobi': {
          const a = rng.int(-6, 6);
          p.a = a;
          p.b = a + rng.int(1, 6);
          p.f = rng.sample(
            Array.from({ length: 11 }, (_, i) => i),
            4,
          );
          break;
        }
        case 'nul':
          p.a = rng.int(1, 9);
          p.f = rng.pick([[0, 1, 2, 3], rng.sample([0, 1, 2, 3, 4, 5, 6, 7], 4)]);
          break;
        case 'kvadrat':
          p.pq = rng.int(0, PARY_PQ.length - 1);
          p.z = [0, 1, 2, 3].map(() => rng.pick([2, 3, 2, 3, 0, 1]));
          p.f = rng.sample([0, 1, 2, 3], 4);
          break;
        case 'pokaz': {
          const b = rng.pick([2, 3, 5]);
          p.b = b;
          p.f = [0, 1, 2, 3].flatMap(() => [rng.int(0, 1), rng.int(0, 3), rng.int(-2, 2)]);
          break;
        }
        case 'log': {
          const b = rng.pick([2, 3, 4, 5, 10]);
          p.b = b;
          const kk = b <= 3 ? [-2, -1, 1, 2] : [-1, 1];
          p.f = [0, 1, 2, 3].flatMap(() => [rng.int(0, 3), rng.pick(kk)]);
          break;
        }
        case 'smesh': {
          const a = rng.int(1, 4);
          p.a = a;
          p.b = a + rng.int(2, 5);
          p.c = rng.pick([2, 3, 4, 5]);
          p.n = rng.int(0, 1);
          p.f = rng.sample([0, 1, 2, 3], 4);
          break;
        }
        case 'oblasti':
          p.a = rng.int(1, 9);
          p.c = rng.pick([0, 1, 2, 3, p.a]);
          p.f = rng.sample([0, 1, 2, 3, 4, 5], 4);
          break;
      }
      return p;
    },
    (p) => {
      const n = nabor(p, semya);
      const klyuchi = n.map((x) => promTex(x.reshenie));
      if (new Set(klyuchi).size !== 4) return false;
      if (new Set(n.map((x) => x.tex)).size !== 4) return false;
      /* В показательных числа справа — не все одинаковые. */
      if (semya === 'pokaz' && new Set(celye(p, 'f').filter((_, i) => i % 3 === 2)).size < 2)
        return false;
      return proverit(p, semya).length === 1;
    },
  );
}

/* ── Проверка перебором точек ──────────────────────────────────── */

function probnyeTochki(resheniya: readonly Reshenie[]): number[] {
  const koncy = resheniya.flatMap((r) =>
    r.flatMap((pr) => [pr.ot, pr.do].filter((k): k is KonecT => k !== null).map((k) => k.x)),
  );
  const t = [...new Set(koncy)].sort((a, b) => a - b);
  const out = [-1000, 1000, ...t];
  for (const x of t) out.push(x - 1e-4, x + 1e-4);
  for (let i = 1; i < t.length; i += 1) out.push((at(t, i) + at(t, i - 1)) / 2);
  return out;
}

function proverit(p: Params, semya: Semya): string[] {
  const n = nabor(p, semya);
  const s = stolbec(p, semya);
  const tochki = probnyeTochki(s);
  return vseSootvetstviya((k, j) =>
    tochki.every((x) => at(n, k).verno(x) === vResheniiTochka(x, at(s, j))),
  );
}

/* ── Условие ───────────────────────────────────────────────────── */

function zapisReshenia(r: Reshenie, v: number): string {
  return v === 1 ? slovaTex(r) : promTex(r);
}

const oblastiLi = (semya: Semya): boolean => semya === 'oblasti';

function tekst(p: Params, semya: Semya): string {
  const oblast = oblastiLi(semya);
  const vstup = oblast
    ? 'Каждой из четырёх функций в левом столбце соответствует область её определения в правом столбце. Установите соответствие между функциями и их областями определения.'
    : 'Каждому из четырёх неравенств в левом столбце соответствует одно из решений в правом столбце. Установите соответствие между неравенствами и их решениями.';
  const naRisunke =
    chislo(p, 'v') === 2 ? ' Решения изображены на рисунке под номерами $1$–$4$.' : '';
  return `${vstup}${naRisunke} В ответе запишите номера ${oblast ? 'областей определения' : 'решений'} для букв А, Б, В, Г подряд, без пробелов.`;
}

/** Таблица условия, а у задач с нарисованными решениями — и рисунок. */
function risunok(p: Params, semya: Semya): string {
  const n = nabor(p, semya);
  const v = chislo(p, 'v');
  const levye = n.map((x, k) => sBukvoy(k, x.tex));
  const zagolovki: [string, string] = oblastiLi(semya)
    ? ['Функции', 'Области определения']
    : ['Неравенства', 'Решения'];
  const s = stolbec(p, semya);
  if (v !== 2)
    return tablicaHtml(
      zagolovki,
      levye,
      s.map((r) => zapisReshenia(r, v)),
    );
  return (
    tablicaHtml(zagolovki, levye, null) +
    resheniyaNaPryamyh(s, 'Решения неравенств на координатных прямых, номера 1–4')
  );
}

/* ── Решение ───────────────────────────────────────────────────── */

function otvetIz(p: Params): string {
  const r = celye(p, 'r');
  /* Неравенство k — решение номер (позиция k в перестановке r) + 1. */
  return [0, 1, 2, 3].map((k) => String(r.indexOf(k) + 1)).join('');
}

function reshit(p: Params, semya: Semya): Resheno {
  const n = nabor(p, semya);
  const otvet = otvetIz(p);
  const r = celye(p, 'r');
  const sdvig = sdvigNomera(p);
  const nomer = (k: number) => r.indexOf(k) + 1;
  const stroki = n.map(
    (x, k) =>
      `${at(BUKVY_RU, k)}) $${x.tex}$. ${x.kak} Решение: $${promTex(x.reshenie)}$ — вариант ${nomer(k)}.`,
  );
  const k1 = sdvig % 4;
  const k2 = (k1 + 1) % 4;
  const varianty = (k: number) =>
    n.filter((_, i) => i !== k).map((x) => `$${promTex(x.reshenie)}$`);
  return {
    otvet,
    etapy: [
      etap(
        semya === 'oblasti' ? 'Находим области определения' : 'Решаем каждое неравенство',
        ...stroki,
      ),
      etap(
        'Сопоставляем',
        `${n.map((_, k) => `${at(BUKVY_RU, k)} — ${nomer(k)}`).join(', ')}.`,
        otvetStroka(otvet),
      ),
    ],
    hints: [
      vopros(
        `Какое решение у ${semya === 'oblasti' ? 'функции' : 'неравенства'} ${at(BUKVY_RU, k1)}) $${at(n, k1).tex}$?`,
        `$${promTex(at(n, k1).reshenie)}$`,
        varianty(k1),
        sdvig,
        at(n, k1).kak,
      ),
      vopros(
        `Какое решение у ${semya === 'oblasti' ? 'функции' : 'неравенства'} ${at(BUKVY_RU, k2)}) $${at(n, k2).tex}$?`,
        `$${promTex(at(n, k2).reshenie)}$`,
        varianty(k2),
        sdvig + 1,
        at(n, k2).kak,
      ),
    ],
  };
}

/* ── Прототип ──────────────────────────────────────────────────── */

export function prototipNeravenstv(o: {
  id: string;
  gruppa: string;
  title: string;
  zadach: number;
  semya: Semya;
}): Prototip {
  const { semya } = o;
  return {
    id: o.id,
    gruppa: o.gruppa,
    title: o.title,
    tip: 'cifry',
    zadach: o.zadach,
    generate: (rng) => sgenerirovat(rng, semya),
    text: (p) => tekst(p, semya),
    risunok: (p) => risunok(p, semya),
    solve: (p) => reshit(p, semya),
    proverka: (p) => edinstvennoe(proverit(p, semya)),
  };
}

export {
  promTex,
  slovaTex,
  semya1,
  semya2,
  semya3,
  pokazatelnoe,
  logarifmicheskoe,
  oblasti,
  PARY_PQ,
};
export type { Nerav, Reshenie };
