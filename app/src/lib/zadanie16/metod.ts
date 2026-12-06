/**
 * Решение методом интервалов по единой схеме — одной и той же в
 * теории, разборе и опорных задачах задания №16:
 *
 *   1. стандартный вид: справа 0, слева произведение (дробь),
 *      разложенное на множители до конца;
 *   2. нули числителя — совокупностью, нули знаменателя — отдельно;
 *   3. точки на числовой прямой;
 *   4. знак в крайнем правом промежутке — двумя способами: по знакам
 *      коэффициентов при x и пробной точкой;
 *   5. знаки справа налево с учётом кратности;
 *   6. ответ; если есть ОДЗ или сокращённые скобки — с их учётом,
 *      на общей прямой с двумя штриховками.
 *
 * Автор задаёт только переход к стандартному виду (строки TeX) и
 * множители вида (ax + b)^n. Всё остальное — нули, обе прямые, знак
 * справа, подстановка пробной точки и ответ — считается здесь, чтобы
 * чертёж, знаки и ответ не могли разойтись. Рисует
 * components/zadanie16/MetodIntervalov16.tsx.
 */

import {
  metodIntervalov16,
  otvetPryamoy16,
  type Koren16,
  type Neravenstvo16,
  type Pryamaya16,
  type Znak16,
} from './chertezh';
import { peresechenie16, razobrat16, type Mnozhestvo16 } from './otvet';

/** Множитель стандартного вида: (a·x + b)^stepen, a ≠ 0, a и b целые. */
export interface Mnozhitel16 {
  a: number;
  b: number;
  /** Степень скобки — кратность её нуля. По умолчанию 1. */
  stepen?: number;
  /** Множитель знаменателя: его нуль выколот всегда. */
  znamenatel?: true;
  /** Записывать число первым: «3-x» вместо «-x+3». */
  bSperedi?: true;
}

/** Строка перехода к стандартному виду: пояснение и/или формула. */
export interface ShagPrivedeniya16 {
  text?: string;
  /** TeX без долларов, набирается крупно. */
  tex?: string;
}

export interface MetodIntervalovReshenie16 {
  /** Как пришли к стандартному виду. Пусто — неравенство уже в нём. */
  privedenie?: ShagPrivedeniya16[];
  /** Числовой множитель перед скобками (по умолчанию 1). */
  k?: number;
  mnozhiteli: Mnozhitel16[];
  znak: Neravenstvo16;
  /** Пробная точка правее всех нулей; по умолчанию — 0 или ближайшее целое справа. */
  probnaya?: number;
  /**
   * ОДЗ исходного неравенства — TeX-запись множества. Задана — в конце
   * «С учётом ОДЗ»: ответ метода пересекается с ней.
   */
  odz?: string;
  /**
   * Одинаковые скобки числителя и знаменателя сократили. Переход —
   * к равносильной системе: (1) неравенство из mnozhiteli, (2) эти
   * скобки не равны нулю. Ответ (1) берётся с учётом (2).
   */
  sokrashcheno?: Mnozhitel16[];
  /** Буква неизвестного: «t» после замены. По умолчанию x. */
  peremennaya?: string;
  /**
   * После замены: обратная замена — шаги и ответ задачи (TeX-множество
   * значений x). Схема тогда даёт решение для новой переменной.
   */
  obratnaya?: { shagi: ShagPrivedeniya16[]; otvet: string };
}

/** Буква неизвестного решения. */
export const peremennaya16 = (r: MetodIntervalovReshenie16): string => r.peremennaya ?? 'x';

const gcd = (p: number, q: number): number => (q === 0 ? Math.abs(p) : gcd(q, p % q));

/** Рациональное число p/q в TeX: «3», «-\frac{3}{2}». */
export function drobTex16(p: number, q: number): string {
  if (q < 0) {
    return drobTex16(-p, -q);
  }
  const d = gcd(p, q) || 1;
  const [ch, zn] = [p / d, q / d];
  if (zn === 1) {
    return String(ch);
  }
  return `${ch < 0 ? '-' : ''}\\frac{${Math.abs(ch)}}{${zn}}`;
}

/** «a·x + b» с подставленным x (строкой): «2x+3», «-x+5», «3-x». */
function sobrat(a: number, b: number, x: string, bSperedi: boolean): string {
  const ax = a === 1 ? x : a === -1 ? `-${x}` : `${a}${/^[a-z]$/.test(x) ? '' : '\\cdot'}${x}`;
  if (b === 0) {
    return ax;
  }
  if (bSperedi) {
    return `${b}${ax.startsWith('-') ? ax : `+${ax}`}`;
  }
  return `${ax}${b > 0 ? '+' : '-'}${Math.abs(b)}`;
}

/** «2x+3», «-x+5», «3-x», «x». */
function lineynyyTex(m: Mnozhitel16, v = 'x'): string {
  return sobrat(m.a, m.b, v, m.bSperedi === true);
}

/** Множитель в скобках со степенью: «(x-3)^{2}», «x», «(2x+3)». */
export function mnozhitelTex16(m: Mnozhitel16, v = 'x'): string {
  const n = m.stepen ?? 1;
  const vnutri = lineynyyTex(m, v);
  const goloe = m.a === 1 && m.b === 0;
  const s = goloe && n === 1 ? vnutri : goloe ? v : `(${vnutri})`;
  return n === 1 ? s : `${s}^{${n}}`;
}

const koren = (m: Mnozhitel16) => -m.b / m.a;
const korenTex = (m: Mnozhitel16) => drobTex16(-m.b, m.a);

function proizvedenie(ms: readonly Mnozhitel16[], v: string): string {
  return ms.map((m) => mnozhitelTex16(m, v)).join('');
}

const ZNAK_TEX: Record<Neravenstvo16, string> = {
  '>': '>',
  '>=': '\\ge',
  '<': '<',
  '<=': '\\le',
};

const chislitel = (r: MetodIntervalovReshenie16) => r.mnozhiteli.filter((m) => !m.znamenatel);
const znamenatel = (r: MetodIntervalovReshenie16) => r.mnozhiteli.filter((m) => m.znamenatel);

function kTex(k: number): string {
  return k === 1 ? '' : k === -1 ? '-' : String(k);
}

/** Левая часть стандартного вида: «\dfrac{(x-1)(x-4)}{x+2}». */
export function levayaTex16(r: MetodIntervalovReshenie16): string {
  const ch = chislitel(r);
  const zn = znamenatel(r);
  const verh = ch.length === 0 ? '1' : proizvedenie(ch, peremennaya16(r));
  const k = kTex(r.k ?? 1);
  if (zn.length === 0) {
    return `${k}${verh}`;
  }
  return `${k}\\dfrac{${verh}}{${proizvedenie(zn, peremennaya16(r))}}`;
}

/**
 * Подводка к прямой со знаками: знаки расставляем, глядя на итоговое
 * разложение со знаком неравенства — оно стоит прямо над прямой.
 */
export const ZNAKI_PO_RAZLOZHENIYU =
  'Знаки расставляем по итоговому разложению — смотрим на скобки, их степени и знак неравенства:';

/** Стандартный вид целиком: «… \le 0». */
export function standartTex16(r: MetodIntervalovReshenie16): string {
  return `${levayaTex16(r)}${ZNAK_TEX[r.znak]}0`;
}

/**
 * Нули: совокупность «[x-1=0, x-4=0 ⇔ [x=1, x=4». Нуль скобки в чётной
 * степени помечен «!». Без множителей — null.
 */
export function nuliTex16(ms: readonly Mnozhitel16[], v = 'x'): string | null {
  /* Одинаковые скобки (x и x в разных степенях) дают один нуль. */
  const vidno = new Map<string, Mnozhitel16>();
  for (const m of ms) {
    vidno.set(lineynyyTex(m, v), m);
  }
  const spisok = [...vidno.values()];
  if (spisok.length === 0) {
    return null;
  }
  const ur = spisok.map((m) => `${lineynyyTex(m, v)}=0`);
  /* Скобка в чётной степени — «!» у её нуля: через него знак не меняется. */
  const x = spisok.map((m) => `${v}=${korenTex(m)}${(m.stepen ?? 1) % 2 === 0 ? '\\;!' : ''}`);
  /* Уравнение уже имеет вид «x = число» (множитель x): переходить не к чему. */
  const gotovo = spisok.every((m, i) => ur[i] === `${v}=${korenTex(m)}`);
  if (spisok.length === 1) {
    return gotovo ? `${x[0]}` : `${ur[0]}\\;\\Leftrightarrow\\;${x[0]}`;
  }
  const sovokupnost = (s: string[]) =>
    `\\left[\\begin{aligned}${s.map((v, i) => `&${v}${i === s.length - 1 ? '.' : ','}`).join('\\\\')}\\end{aligned}\\right.`;
  return gotovo ? sovokupnost(x) : `${sovokupnost(ur)}\\;\\Leftrightarrow\\;${sovokupnost(x)}`;
}

/** Нули на прямой: одинаковые x сливаются, кратности складываются. */
export function korni16(r: MetodIntervalovReshenie16): Koren16[] {
  const po = new Map<number, Koren16>();
  for (const m of r.mnozhiteli) {
    const x = koren(m);
    const est = po.get(x);
    const kr = m.stepen ?? 1;
    if (est === undefined) {
      po.set(x, {
        x,
        tex: korenTex(m),
        kratnost: kr,
        ...(m.znamenatel ? { znamenatel: true } : {}),
      });
    } else {
      est.kratnost = (est.kratnost ?? 1) + kr;
      if (m.znamenatel) {
        est.znamenatel = true;
      }
    }
  }
  return [...po.values()].sort((p, q) => p.x - q.x);
}

/** Знак числа: «+» или «−». */
const znakChisla = (v: number): Znak16 => (v > 0 ? '+' : '-');

/** Знак в крайнем правом промежутке: произведение знаков коэффициентов при x. */
export function znakSprava16(r: MetodIntervalovReshenie16): Znak16 {
  let s = Math.sign(r.k ?? 1);
  for (const m of r.mnozhiteli) {
    s *= Math.sign(m.a) ** (m.stepen ?? 1);
  }
  return znakChisla(s);
}

const znakTex = (z: Znak16) => (z === '+' ? '+' : '-');

/**
 * Способ 1: каждая скобка заменена знаком коэффициента при x.
 * «\dfrac{(x-1)(3-x)^{2}}{x+2}:\quad\dfrac{(+)\cdot(-)^{2}}{(+)}\;\Rightarrow\;+».
 */
export function koefTex16(r: MetodIntervalovReshenie16): string {
  const skobka = (m: Mnozhitel16) => {
    const s = `(${znakTex(znakChisla(m.a))})`;
    const n = m.stepen ?? 1;
    return n === 1 ? s : `${s}^{${n}}`;
  };
  const k = r.k ?? 1;
  const ch = chislitel(r).map(skobka);
  const zn = znamenatel(r).map(skobka);
  const nachalo = k === 1 ? [] : [`(${znakTex(znakChisla(k))})`];
  const verh = [...nachalo, ...ch].join('\\cdot') || '1';
  const vyr = zn.length === 0 ? verh : `\\dfrac{${verh}}{${zn.join('\\cdot')}}`;
  return `${levayaTex16(r)}:\\quad${vyr}\\;\\Rightarrow\\;${znakTex(znakSprava16(r))}`;
}

/** Пробная точка: 0, если все нули отрицательны, иначе ближайшее целое правее нулей. */
export function probnaya16(r: MetodIntervalovReshenie16): number {
  if (r.probnaya !== undefined) {
    return r.probnaya;
  }
  const max = Math.max(...r.mnozhiteli.map(koren));
  /* Все нули отрицательны — удобнее всего подставить 0. */
  return max < 0 ? 0 : Math.floor(max) + 1;
}

/** Значение выражения стандартного вида в точке. */
export function znachenie16(r: MetodIntervalovReshenie16, x: number): number {
  let v = r.k ?? 1;
  for (const m of r.mnozhiteli) {
    const f = (m.a * x + m.b) ** (m.stepen ?? 1);
    v = m.znamenatel ? v / f : v * f;
  }
  return v;
}

/** Подстановка числа в скобку: «2\cdot5+3», «-5+5». */
function podstanovka(m: Mnozhitel16, x: number): string {
  const xs = x < 0 ? `(${x})` : String(x);
  const s = sobrat(m.a, m.b, xs, m.bSperedi === true);
  const n = m.stepen ?? 1;
  const goloe = m.a === 1 && m.b === 0;
  const sk = goloe && n === 1 ? s : `(${s})`;
  return n === 1 ? sk : `${sk}^{${n}}`;
}

/** Значение скобки: «8», «(-5)», «2^{2}». */
function znachenieSkobki(m: Mnozhitel16, x: number): string {
  const v = m.a * x + m.b;
  const vs = v < 0 ? `(${v})` : String(v);
  const n = m.stepen ?? 1;
  return n === 1 ? vs : `${vs}^{${n}}`;
}

/**
 * Способ 2: подстановка пробной точки.
 * «x=5:\ \dfrac{(5-1)(5-4)}{5+2}=\dfrac{4\cdot1}{7}>0».
 */
export function probnayaTex16(r: MetodIntervalovReshenie16): string {
  const x = probnaya16(r);
  const k = r.k ?? 1;
  const kNachalo = k === 1 ? '' : k === -1 ? '-' : `${k}\\cdot`;
  const ch = chislitel(r);
  const zn = znamenatel(r);
  const drob = (f: (m: Mnozhitel16) => string, sep: string) => {
    const verh = ch.length === 0 ? '1' : ch.map(f).join(sep);
    return zn.length === 0
      ? `${kNachalo}${verh}`
      : `${kNachalo}\\dfrac{${verh}}{${zn.map(f).join(sep)}}`;
  };
  const v = znachenie16(r, x);
  return `${peremennaya16(r)}=${x}:\\quad ${drob((m) => podstanovka(m, x), '')}=${drob((m) => znachenieSkobki(m, x), '\\cdot')}${v > 0 ? '>' : '<'}0`;
}

/** Прямая шага 3: точки без знаков. */
export function pryamayaTochki16(r: MetodIntervalovReshenie16): Pryamaya16 {
  const p = metodIntervalov16({ korni: korni16(r), sprava: znakSprava16(r), znak: r.znak });
  return { vid: 'pryamaya', tochki: p.tochki, peremennaya: peremennaya16(r) };
}

/** Прямая шага 5: знаки и штриховка ответа. */
export function pryamayaZnaki16(r: MetodIntervalovReshenie16): Pryamaya16 {
  const p = metodIntervalov16({
    korni: korni16(r),
    sprava: znakSprava16(r),
    znak: r.znak,
    dugi: true,
  });
  return { ...p, peremennaya: peremennaya16(r) };
}

/** Промежутки нужного знака — ответ рационального неравенства до ОДЗ. */
export function otvetDoOdz16(r: MetodIntervalovReshenie16): Mnozhestvo16 {
  return otvetPryamoy16(pryamayaZnaki16(r));
}

/** ОДЗ решения как множество; не задана — null. */
export function odz16(r: MetodIntervalovReshenie16): Mnozhestvo16 | null {
  if (r.odz === undefined) {
    return null;
  }
  const o = razobrat16(r.odz);
  if (!o.ok) {
    throw new Error(`ОДЗ не разбирается: ${r.odz}`);
  }
  return o.mnozhestvo;
}

/** Числовая прямая без точек: x ≠ c для каждого c. */
function krome(tochki: readonly number[]): Mnozhestvo16 {
  const xs = [...new Set(tochki)].sort((a, b) => a - b);
  const granicy = [-Infinity, ...xs, Infinity];
  return granicy.slice(1).map((d, i) => ({
    ot: granicy[i] as number,
    do: d,
    otVkl: false,
    doVkl: false,
  }));
}

/**
 * Что ещё ограничивает ответ метода: ОДЗ и условие (2) «сокращённые
 * скобки не равны нулю». Ни того ни другого — null.
 */
export function ogranichenie16(r: MetodIntervalovReshenie16): Mnozhestvo16 | null {
  const o = odz16(r);
  const s = r.sokrashcheno ?? [];
  if (s.length === 0) {
    return o;
  }
  const bez = krome(s.map(koren));
  return o === null ? bez : peresechenie16(o, bez);
}

/** Ответ, который даёт решение: с учётом ОДЗ и условия (2), если они есть. */
export function otvetMetoda16(r: MetodIntervalovReshenie16): Mnozhestvo16 {
  const o = ogranichenie16(r);
  const otv = otvetDoOdz16(r);
  return o === null ? otv : peresechenie16(otv, o);
}

/** Условие (2) системы: «x-1\ne0». */
export function usloviyeSokrashcheniyaTex16(r: MetodIntervalovReshenie16): string {
  const vidno = [...new Set((r.sokrashcheno ?? []).map((m) => lineynyyTex(m, peremennaya16(r))))];
  return vidno.map((t) => `${t}\\ne0`).join(',\\;');
}

/** Переход к системе после сокращения: (1) — стандартный вид, (2) — скобки ≠ 0. */
export function sistemaTex16(r: MetodIntervalovReshenie16): string {
  return `\\begin{cases}${standartTex16(r)}&(1)\\\\${usloviyeSokrashcheniyaTex16(r)}&(2)\\end{cases}`;
}

/**
 * Общая прямая для ответа с учётом ОДЗ или (2): верхняя штриховка —
 * решение рационального неравенства, нижняя — ограничение; в ответ
 * идёт пересечение, его точки закрашены.
 */
export function obshchayaPryamaya16(r: MetodIntervalovReshenie16): Pryamaya16 | null {
  const o = ogranichenie16(r);
  if (o === null) {
    return null;
  }
  const a = otvetDoOdz16(r);
  const itog = peresechenie16(a, o);
  const korni = korni16(r);
  const xs = [...new Set([...a, ...o].flatMap((p) => [p.ot, p.do]).filter(Number.isFinite))].sort(
    (p, q) => p - q,
  );
  const vOtvete = (x: number) =>
    itog.some(
      (p) =>
        (x > p.ot && x < p.do) ||
        (Math.abs(x - p.ot) < 1e-9 && p.otVkl) ||
        (Math.abs(x - p.do) < 1e-9 && p.doVkl),
    );
  const nomer = (x: number) =>
    x === -Infinity ? -1 : x === Infinity ? xs.length : xs.findIndex((v) => Math.abs(v - x) < 1e-9);
  const uchastki = (mn: Mnozhestvo16, sloy: 0 | 1) =>
    mn.filter((p) => p.ot !== p.do).map((p) => ({ ot: nomer(p.ot), do: nomer(p.do), sloy }));
  return {
    vid: 'pryamaya',
    tochki: xs.map((x) => ({
      x,
      tex: korni.find((k) => Math.abs(k.x - x) < 1e-9)?.tex ?? chisloTex16(x),
      zakrashena: vOtvete(x),
    })),
    shtrikh: [...uchastki(a, 0), ...uchastki(o, 1)],
    peremennaya: peremennaya16(r),
  };
}

/** Нули чётной кратности, через которые знак не меняется: «3», «-1». */
export function chetnye16(r: MetodIntervalovReshenie16): string[] {
  return korni16(r)
    .filter((k) => (k.kratnost ?? 1) % 2 === 0)
    .map((k) => k.tex);
}

/** Какой знак нужен по неравенству. */
export function nuzhnyyZnak16(r: MetodIntervalovReshenie16): Znak16 {
  return r.znak === '>' || r.znak === '>=' ? '+' : '-';
}

/** Число в TeX: целое или дробь с небольшим знаменателем (концы ОДЗ). */
export function chisloTex16(x: number): string {
  for (let q = 1; q <= 12; q += 1) {
    const p = Math.round(x * q);
    if (Math.abs(p / q - x) < 1e-9) {
      return drobTex16(p, q);
    }
  }
  return String(x);
}

/** Ответ в TeX по множеству и подписям точек. */
export function mnozhestvoTex16(mn: Mnozhestvo16, korni: readonly Koren16[]): string {
  if (mn.length === 0) {
    return '\\varnothing';
  }
  const t = (x: number) => {
    if (x === Infinity) return '+\\infty';
    if (x === -Infinity) return '-\\infty';
    return korni.find((k) => Math.abs(k.x - x) < 1e-9)?.tex ?? chisloTex16(x);
  };
  return mn
    .map((p) =>
      p.ot === p.do
        ? `\\{${t(p.ot)}\\}`
        : `${p.otVkl ? '[' : '('}${t(p.ot)};\\,${t(p.do)}${p.doVkl ? ']' : ')'}`,
    )
    .join('\\cup');
}
